const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema(
    {
        mentorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        skillName: { type: String, required: true, trim: true },
        location: { type: String, enum: ["Online", "In-Person", "Room"], required: true },
        date: { type: String, required: true }, // YYYY-MM-DD
        startTime: { type: String, required: true }, // HH:mm
        endTime: { type: String, required: true }, // HH:mm
        duration: { type: Number, enum: [30, 45, 60], required: true },
        isBooked: { type: Boolean, default: false },
    },
    { timestamps: true }
);

// One mentor can't have two slots that start at the same time
availabilitySchema.index({ mentorId: 1, date: 1, startTime: 1 }, { unique: true });

module.exports = mongoose.model("Availability", availabilitySchema);
