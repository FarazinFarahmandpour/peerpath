const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        learnerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        mentorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        availabilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Availability", required: true },
        skillName: { type: String, required: true },
        note: { type: String, default: "", trim: true, maxlength: 500 },
        creditsCost: { type: Number, default: 1, min: 1 },
        status: {
            type: String,
            enum: ["pending", "accepted", "rejected", "completed"],
            default: "pending",
        },
        refNumber: { type: String, required: true, unique: true },
        completedAt: { type: Date, default: null },
        ratingGiven: { type: Number, min: 1, max: 5, default: null },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Booking", bookingSchema);
