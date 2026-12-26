const User = require("../models/User");
const { verifyToken } = require("../utils/token");
const httpError = require("../utils/httpError");

// Protects a route. After this, req.user is the logged in user.
module.exports = async function auth(req, res, next) {
    const [type, token] = (req.headers.authorization || "").split(" ");
    if (type !== "Bearer" || !token) throw httpError(401, "Please log in first.");

    let payload;
    try {
        payload = verifyToken(token);
    } catch {
        throw httpError(401, "Your session is invalid or expired. Please log in again.");
    }

    const user = await User.findById(payload.id);
    if (!user) throw httpError(401, "This account no longer exists.");
    req.user = user;
    next();
};
