function isUniversityEmail(email) {
    if (typeof email !== "string") return false;
    const trimmed = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.edu$/;
    return emailRegex.test(trimmed);
}

module.exports = { isUniversityEmail };
