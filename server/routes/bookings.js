const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middlewares/auth");
const Availability = require("../models/Availability");
const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const httpError = require("../utils/httpError");
const sendMail = require("../utils/mailer");
const { isPast } = require("../utils/time");

const router = express.Router();
const CREDITS_COST = 1;

const PUBLIC_FIELDS = "fullName username avatar majorRole";

// Loads the slot and both people, and gives them clear names for the frontend
const populateBooking = (query) =>
    query
        .populate("availabilityId")
        .populate("learnerId", PUBLIC_FIELDS)
        .populate("mentorId", PUBLIC_FIELDS);

// A request that nobody answered before the class started
const isExpired = (booking, slot) =>
    booking.status === "pending" && (!slot || isPast(slot.date, slot.startTime));

const formatBooking = (booking) => {
    const { availabilityId: slot, learnerId: learner, mentorId: mentor, ...rest } = booking.toJSON();
    return { ...rest, slot, learner, mentor, isExpired: isExpired(rest, slot) };
};

const checkId = (id) => {
    if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid booking id.");
};

const createRefNumber = () => String(crypto.randomInt(0, 1_000_000_000_000)).padStart(12, "0");

// Learner books a slot. Credits only move when the class is completed,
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
        })
            .populate("availabilityId")
            .session(session);
        const reserved = openBookings
            .filter((item) => !isExpired(item, item.availabilityId))
            .reduce((sum, item) => sum + item.creditsCost, 0);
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

// All classes of the logged in user, as a mentor and as a learner
router.get("/my-schedule", auth, async (req, res) => {
    const bookings = await populateBooking(
        Booking.find({ $or: [{ learnerId: req.user._id }, { mentorId: req.user._id }] })
    );
    const sortKey = ({ slot }) => (slot ? `${slot.date} ${slot.startTime}` : "");
    res.json(bookings.map(formatBooking).sort((a, b) => sortKey(a).localeCompare(sortKey(b))));
});

// One booking (receipt pages). Only the two people in it can see it.
router.get("/:id", auth, async (req, res) => {
    checkId(req.params.id);
    const booking = await populateBooking(
        Booking.findOne({
            _id: req.params.id,
            $or: [{ learnerId: req.user._id }, { mentorId: req.user._id }],
        })
    );
    if (!booking) throw httpError(404, "Booking not found.");
    res.json(formatBooking(booking));
});

// Mentor accepts or rejects a request
router.patch("/:id/status", auth, async (req, res) => {
    checkId(req.params.id);
    const { status } = req.body || {};
    if (!["accepted", "rejected"].includes(status)) {
        throw httpError(400, "Status must be accepted or rejected.");
    }

    await mongoose.connection.transaction(async (session) => {
        const booking = await Booking.findOneAndUpdate(
            { _id: req.params.id, mentorId: req.user._id, status: "pending" },
            { status },
            { returnDocument: "after", session }
        );
        if (!booking) throw httpError(404, "No pending request found.");

        if (status === "rejected") {
            // Free the slot, so somebody else can book it
            await Availability.updateOne({ _id: booking.availabilityId }, { isBooked: false }, { session });
            return;
        }
        const slot = await Availability.findById(booking.availabilityId).session(session);
        if (!slot || isPast(slot.date, slot.startTime)) {
            throw httpError(400, "This request has expired.");
        }
    });

    res.json(formatBooking(await populateBooking(Booking.findById(req.params.id))));
});

// Mentor finishes the class and gets the credit.
// If any step fails, MongoDB undoes all of them (ACID).
router.post("/:id/complete", auth, async (req, res) => {
    checkId(req.params.id);

    await mongoose.connection.transaction(async (session) => {
        // "status: accepted" in the filter means a class can't be paid for twice
        const booking = await Booking.findOneAndUpdate(
            { _id: req.params.id, mentorId: req.user._id, status: "accepted" },
            { status: "completed", completedAt: new Date() },
            { returnDocument: "after", session }
        );
        if (!booking) throw httpError(404, "No accepted class found.");

        const { learnerId, mentorId, creditsCost } = booking;
        const paid = await User.updateOne(
            { _id: learnerId, timeCredits: { $gte: creditsCost } },
            { $inc: { timeCredits: -creditsCost } },
            { session }
        );
        if (paid.modifiedCount !== 1) throw httpError(400, "The learner doesn't have enough credits.");

        await User.updateOne({ _id: mentorId }, { $inc: { timeCredits: creditsCost } }, { session });
        await Transaction.create(
            [{ fromUserId: learnerId, toUserId: mentorId, bookingId: booking._id, amount: creditsCost }],
            { session }
        );
    });

    res.json(formatBooking(await populateBooking(Booking.findById(req.params.id))));
});

// Learner rates a completed class once, from 1 to 5
router.post("/:id/rate", auth, async (req, res) => {
    checkId(req.params.id);
    const { rating } = req.body || {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw httpError(400, "Rating must be a whole number from 1 to 5.");
    }

    await mongoose.connection.transaction(async (session) => {
        const booking = await Booking.findOneAndUpdate(
            { _id: req.params.id, learnerId: req.user._id, status: "completed", ratingGiven: null },
            { ratingGiven: rating },
            { returnDocument: "after", session }
        );
        if (!booking) throw httpError(404, "No completed class to rate.");

        const mentor = await User.findById(booking.mentorId).session(session);
        if (!mentor) return; // the mentor deleted their account
        const total = mentor.ratingAvg * mentor.ratingCount + rating;
        mentor.ratingCount += 1;
        mentor.ratingAvg = total / mentor.ratingCount;
        await mentor.save({ session });
    });

    res.json(formatBooking(await populateBooking(Booking.findById(req.params.id))));
});

module.exports = router;
