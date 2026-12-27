const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { signToken } = require("../utils/token");
const { isUniversityEmail } = require("../utils/validators");

const router = express.Router();

// POST /api/auth/register
router.post("/register", async (req, res) => {
    try {
        const { email, username, password } = req.body;

        if (!email || !username || !password) {
            return res.status(400).json({ message: "Email, username, and password are required." });
        }

        if (!isUniversityEmail(email)) {
            return res.status(400).json({ message: "Please use a valid university (.edu) email address." });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters." });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedUsername = username.trim();

        const existingUser = await User.findOne({
            $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
        });

        if (existingUser) {
            return res.status(409).json({ message: "Email or username is already taken." });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const user = await User.create({
            email: normalizedEmail,
            username: normalizedUsername,
            passwordHash,
            timeCredits: 3,
            isVerified: false,
        });

        const verifyToken = jwt.sign(
            { userId: user._id.toString(), purpose: "verify-email" },
            process.env.JWT_SECRET,
            { expiresIn: "24h" }
        );

        const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
        const magicLink = `${clientUrl}/verify-email/${verifyToken}`;

        if (process.env.NODE_ENV !== "test") {
            console.log(`\n[PeerPath Verify Email] Magic Link for ${user.email}:\n${magicLink}\n`);
        }

        return res.status(201).json({
            message: "Registration successful. Please verify your university email.",
            user,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || "Registration failed." });
    }
});

// GET /api/auth/verify/:token
router.get("/verify/:token", async (req, res) => {
    try {
        const { token } = req.params;
        const payload = jwt.verify(token, process.env.JWT_SECRET);

        if (payload.purpose !== "verify-email") {
            return res.status(400).json({ message: "Invalid verification token." });
        }

        const user = await User.findByIdAndUpdate(
            payload.userId,
            { isVerified: true },
            { returnDocument: "after" }
        );

        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        return res.json({ message: "Email verified successfully.", user });
    } catch {
        return res.status(400).json({ message: "Verification link is invalid or expired." });
    }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
    try {
        const { identifier, password } = req.body;

        if (!identifier || !password) {
            return res.status(400).json({ message: "Username/email and password are required." });
        }

        const trimmed = identifier.trim();
        const user = await User.findOne({
            $or: [{ email: trimmed.toLowerCase() }, { username: trimmed }],
        });

        if (!user) {
            return res.status(401).json({ message: "Invalid credentials." });
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials." });
        }

        if (!user.isVerified) {
            return res.status(403).json({ message: "Please verify your university email before logging in." });
        }

        const token = signToken(user._id);
        return res.json({ token, user });
    } catch (error) {
        return res.status(500).json({ message: error.message || "Login failed." });
    }
});

module.exports = router;
