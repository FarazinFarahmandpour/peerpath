const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
    {
        senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        text: { type: String, default: "", maxlength: 2000 },
        attachmentUrl: { type: String, default: "" },
        attachmentType: { type: String, enum: ["", "image", "pdf"], default: "" },
        isFlagged: { type: Boolean, default: false, index: true },
        flagReason: { type: String, default: "" },
    },
    { timestamps: true }
);

messageSchema.index({ senderId: 1, receiverId: 1, createdAt: 1 });

module.exports = mongoose.model("Message", messageSchema);
