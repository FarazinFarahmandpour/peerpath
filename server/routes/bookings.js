const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middlewares/auth");
const Availability = require("../models/Availability");
const Booking = require("../models/Booking");
const User = require("../models/User");
const httpError = require("../utils/httpError");
const sendMail = require("../utils/mailer");
const { isPast } = require("../utils/time");

const router = express.Router();
const CREDITS_COST = 1;

const createRefNumber = () => String(crypto.randomInt(0, 1_000_000_000_000)).padStart(12, "0");

// Learner books a slot. Credits only move when the class is completed (day 2),
// but credits of open bookings count as reserved here.
router.post("/", auth, async (req, res) => {
    const { availabilityId, note = "" } = req.body || {};
    if (typeof availabilityId !== "string" || !mongoose.isValidObjectId(availabilityId)) {
        throw httpError(400, "Please choose a time slot.");
    }
    if (typeof note !== "string" || note.length > 500) {
        throw httpError(400, "The note can be up to 500 characters.");
    }

    // Everything in here is saved together, or not at all
    const { booking, slot } = await mongoose.connection.transaction(async (session) => {
        // "isBooked: false" in the filter means only one learner can win this slot
        const slot = await Availability.findOneAndUpdate(
            { _id: availabilityId, isBooked: false },
            { isBooked: true },
            { returnDocument: "after", session }
        );
        if (!slot) throw httpError(409, "This time slot is not available anymore.");
        if (slot.mentorId.equals(req.user._id)) throw httpError(400, "You can't book your own class.");
        if (isPast(slot.date, slot.startTime)) throw httpError(400, "This time has already passed.");

        const learner = await User.findOneAndUpdate(
            { _id: req.user._id },
            { $inc: { bookingSeq: 1 } },
            { returnDocument: "after", session }
        );
        const openBookings = await Booking.find({
            learnerId: learner._id,
            status: { $in: ["pending", "accepted"] },
        }).session(session);
        const reserved = openBookings.reduce((sum, item) => sum + item.creditsCost, 0);
        if (learner.timeCredits - reserved < CREDITS_COST) {
            throw httpError(400, "You don't have enough free credits for this class.");
        }

        const [booking] = await Booking.create(
            [
                {
                    learnerId: learner._id,
                    mentorId: slot.mentorId,
                    availabilityId: slot._id,
                    skillName: slot.skillName,
                    note,
                    creditsCost: CREDITS_COST,
                    refNumber: createRefNumber(),
                },
            ],
            { session }
        );
        return { booking, slot };
    });

    res.status(201).json({ ...booking.toJSON(), slot });

    // The booking is already saved, so an email problem must not break it
    try {
        const mentor = await User.findById(slot.mentorId);
        await sendMail({
            to: mentor.email,
            subject: `New booking request: ${slot.skillName}`,
            text: [
                `${req.user.fullName || req.user.username} wants to learn ${slot.skillName}.`,
                `Time: ${slot.date}, ${slot.startTime} - ${slot.endTime} (${slot.location})`,
                `Note: ${booking.note || "-"}`,
                `Ref number: ${booking.refNumber}`,
            ].join("\n"),
        });
    } catch (error) {
        console.error("Booking email failed:", error.message);
    }
});

module.exports = router;
