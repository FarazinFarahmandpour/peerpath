const mongoose = require("mongoose");
const { Server } = require("socket.io");
const getFlagReason = require("../middlewares/safetyFilter");
const { getAttachmentType } = require("../middlewares/upload");
const Message = require("../models/Message");
const User = require("../models/User");
const { verifyToken } = require("../utils/token");

const MAX_LENGTH = 2000;

// Both people get the same room name, no matter who opens the chat first
const getRoom = (a, b) => `chat:${[String(a), String(b)].sort().join(":")}`;

const isId = (id) => typeof id === "string" && mongoose.isValidObjectId(id);

module.exports = function startChat(httpServer) {
    const io = new Server(httpServer, {
        cors: { origin: process.env.CLIENT_URL || "http://localhost:5173" },
    });

    // Only logged in users can connect: io(url, { auth: { token } })
    io.use(async (socket, next) => {
        try {
            const { id } = verifyToken(socket.handshake.auth.token);
            const user = await User.findById(id);
            if (!user) throw new Error("No user");
            socket.data.userId = user.id;
            next();
        } catch {
            next(new Error("Please log in first."));
        }
    });

    io.on("connection", (socket) => {
        const me = socket.data.userId;
        socket.join(`user:${me}`); // new messages reach the user even if this chat isn't open

        socket.on("room_join", (data, reply) => {
            const done = typeof reply === "function" ? reply : () => {};
            if (!isId(data?.peerId)) return done({ ok: false, message: "Invalid user id." });
            socket.join(getRoom(me, data.peerId));
            done({ ok: true });
        });

        // The sender is always the logged in user, never something from "data"
        socket.on("message_send", async (data, reply) => {
            const done = typeof reply === "function" ? reply : () => {};
            try {
                const { receiverId, attachmentUrl = "" } = data || {};
                const text = typeof data?.text === "string" ? data.text.trim() : "";
                const attachmentType = getAttachmentType(attachmentUrl);

                if (!isId(receiverId) || receiverId === me || !(await User.exists({ _id: receiverId }))) {
                    return done({ ok: false, message: "This user was not found." });
                }
                if (attachmentUrl && !attachmentType) {
                    return done({ ok: false, message: "This file is not allowed." });
                }
                if (!text && !attachmentUrl) return done({ ok: false, message: "The message is empty." });
                if (text.length > MAX_LENGTH) {
                    return done({ ok: false, message: `Messages can be up to ${MAX_LENGTH} characters.` });
                }

                const flagReason = getFlagReason(text);
                const message = await Message.create({
                    senderId: me,
                    receiverId,
                    text,
                    attachmentUrl,
                    attachmentType,
                    isFlagged: Boolean(flagReason),
                    flagReason,
                });

                if (flagReason) {
                    // Saved for the admin (Danger Chats), but the other person never gets it
                    const warning = `Message blocked: ${flagReason}.`;
                    socket.emit("message_blocked", { text, reason: flagReason, message: warning });
                    return done({ ok: false, blocked: true, message: warning });
                }

                io.to(getRoom(me, receiverId)).to(`user:${receiverId}`).emit("receive_message", message);
                done({ ok: true, message });
            } catch (error) {
                console.error("Chat error:", error);
                done({ ok: false, message: "The message could not be sent." });
            }
        });
    });

    return io;
};
