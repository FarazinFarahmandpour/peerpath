const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");

const router = express.Router();

function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET /api/mentors?q=python&minRating=4&sort=rating
router.get("/", async (req, res) => {
    try {
        const { q, skill, minRating, sort } = req.query;

        const filter = {
            role: "student",
            "mySkills.0": { $exists: true },
        };

        if (q && q.trim()) {
            const regex = new RegExp(escapeRegex(q.trim()), "i");
            filter.$or = [
                { fullName: regex },
                { username: regex },
                { majorRole: regex },
                { "mySkills.name": regex },
            ];
        }

        if (skill && skill.trim()) {
            filter["mySkills.name"] = new RegExp(escapeRegex(skill.trim()), "i");
        }

        if (minRating) {
            const parsed = Number(minRating);
            if (!Number.isNaN(parsed)) {
                filter.ratingAvg = { $gte: parsed };
            }
        }

        let sortOption = { ratingAvg: -1, ratingCount: -1 };
        if (sort === "newest") sortOption = { createdAt: -1 };
        if (sort === "credits") sortOption = { timeCredits: -1 };

        const mentors = await User.find(filter)
            .select("fullName username majorRole bio avatar mySkills ratingAvg ratingCount isVerified isAdminApproved")
            .sort(sortOption)
            .limit(50);

        return res.json(mentors);
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to fetch mentors." });
    }
});

// GET /api/mentors/:id
router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid mentor ID." });
        }

        const mentor = await User.findById(id).select(
            "fullName username majorRole bio avatar mySkills neededSkills ratingAvg ratingCount isVerified isAdminApproved createdAt"
        );

        if (!mentor) {
            return res.status(404).json({ message: "Mentor not found." });
        }

        return res.json(mentor);
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to load mentor profile." });
    }
});

module.exports = router;
