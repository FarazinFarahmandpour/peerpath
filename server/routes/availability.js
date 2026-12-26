const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middlewares/auth");
const Availability = require("../models/Availability");
const User = require("../models/User");
const httpError = require("../utils/httpError");
const { DURATIONS, isValidDate, isValidTime, getEndTime, getNow, isPast } = require("../utils/time");

const router = express.Router();

// Mentor adds a free time slot
router.post("/", auth, async (req, res) => {
    const { skillName, location, date, startTime, duration } = req.body || {};

    if (!req.user.mySkills.some((skill) => skill.name === skillName)) {
        throw httpError(400, "Add this skill to your profile before teaching it.");
    }
    if (!isValidDate(date)) throw httpError(400, "Please choose a valid date.");
    if (!isValidTime(startTime)) throw httpError(400, "Please choose a valid start time.");
    if (!DURATIONS.includes(duration)) throw httpError(400, "Duration must be 30, 45 or 60 minutes.");
    if (isPast(date, startTime)) throw httpError(400, "This time has already passed.");

    const endTime = getEndTime(startTime, duration);
    if (!endTime) throw httpError(400, "The class must end before midnight.");

    // Two slots overlap when each one starts before the other one ends
    const overlap = await Availability.exists({
        mentorId: req.user._id,
        date,
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
    });
    if (overlap) throw httpError(409, "You already have a slot at this time.");

    try {
        const slot = await Availability.create({
            mentorId: req.user._id,
            skillName,
            location,
            date,
            startTime,
            endTime,
            duration,
        });
        res.status(201).json(slot);
    } catch (error) {
        if (error.code === 11000) throw httpError(409, "You already have a slot at this time.");
        throw error;
    }
});

// Free future slots of one mentor (Get Time page)
router.get("/:mentorId", auth, async (req, res) => {
    const { mentorId } = req.params;
    if (!mongoose.isValidObjectId(mentorId)) throw httpError(400, "Invalid mentor id.");

    const mentor = await User.findById(mentorId).select(
        "fullName username avatar majorRole ratingAvg ratingCount"
    );
    if (!mentor) throw httpError(404, "Mentor not found.");

    const now = getNow();
    const slots = await Availability.find({
        mentorId,
        isBooked: false,
        $or: [{ date: { $gt: now.date } }, { date: now.date, startTime: { $gt: now.time } }],
    }).sort({ date: 1, startTime: 1 });

    res.json({ mentor, slots });
});

module.exports = router;
