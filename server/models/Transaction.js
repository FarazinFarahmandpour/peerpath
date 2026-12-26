const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
    {
        fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        toUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        // Unique, so one class can never be paid for twice
        bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, unique: true },
        amount: { type: Number, required: true, min: 1 },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);
