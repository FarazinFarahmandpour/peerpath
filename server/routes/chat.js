const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middlewares/auth");
const { upload, getAttachmentType } = require("../middlewares/upload");
const Message = require("../models/Message");
const User = require("../models/User");
const httpError = require("../utils/httpError");

const router = express.Router();
const PUBLIC_FIELDS = "fullName username avatar majorRole";

// Everyone the user has talked to, newest chat first.
// Blocked messages were never delivered, so they don't show up here.
router.get("/conversations", auth, async (req, res) => {
    const me = req.user._id;
    const chats = await Message.aggregate([
        { $match: { isFlagged: false, $or: [{ senderId: me }, { receiverId: me }] } },
        { $sort: { createdAt: -1, _id: -1 } },
        {
            $group: {
                _id: { $cond: [{ $eq: ["$senderId", me] }, "$receiverId", "$senderId"] },
                lastMessage: { $first: "$$ROOT" },
            },
        },
        { $sort: { "lastMessage.createdAt": -1 } },
    ]);

    const peers = await User.find({ _id: { $in: chats.map((chat) => chat._id) } }).select(PUBLIC_FIELDS);
    const peerById = new Map(peers.map((peer) => [peer.id, peer]));
    res.json(
        chats
            .filter((chat) => peerById.has(String(chat._id))) // skip deleted accounts
            .map((chat) => ({ peer: peerById.get(String(chat._id)), lastMessage: chat.lastMessage }))
    );
});

// Send the returned attachmentUrl with "message_send" afterwards
router.post("/upload", auth, upload, (req, res) => {
    res.status(201).json({
        attachmentUrl: req.fileUrl,
        attachmentType: getAttachmentType(req.fileUrl),
    });
});

// The last 100 messages with one person, oldest first
router.get("/:peerId", auth, async (req, res) => {
    const { peerId } = req.params;
    if (!mongoose.isValidObjectId(peerId)) throw httpError(400, "Invalid user id.");
    const peer = await User.findById(peerId).select(PUBLIC_FIELDS);
    if (!peer) throw httpError(404, "User not found.");

    const messages = await Message.find({
        isFlagged: false,
        $or: [
            { senderId: req.user._id, receiverId: peerId },
            { senderId: peerId, receiverId: req.user._id },
        ],
    })
        .sort({ createdAt: -1, _id: -1 })
        .limit(100);

    res.json({ peer, messages: messages.reverse() });
});

module.exports = router;
