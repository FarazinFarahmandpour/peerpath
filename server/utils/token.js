const jwt = require("jsonwebtoken");

// Use this in /auth/login so the token matches what middlewares/auth.js reads
exports.signToken = (userId) =>
    jwt.sign({ id: String(userId) }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || "14d",
    });

exports.verifyToken = (token) =>
    jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
