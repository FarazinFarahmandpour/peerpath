const mongoose = require("mongoose");

const mySkillSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        level: { type: Number, required: true, min: 1, max: 20 },
        info: { type: String, default: "", maxlength: 500 },
    },
    { _id: false }
);

const neededSkillSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        info: { type: String, default: "", maxlength: 500 },
    },
    { _id: false }
);

const userSchema = new mongoose.Schema(
    {
        // Empty until the user finishes "Profile Set Up"
        fullName: { type: String, default: "", trim: true },
        username: { type: String, required: true, unique: true, trim: true },
        email: { type: String, required: true, unique: true, trim: true, lowercase: true },
        passwordHash: { type: String, required: true },
        role: { type: String, enum: ["student", "admin"], default: "student" },
        isVerified: { type: Boolean, default: false },
        isAdminApproved: { type: Boolean, default: false },
        majorRole: { type: String, default: "", trim: true },
        bio: { type: String, default: "", maxlength: 1000 },
        avatar: { type: String, default: "" },
        timeCredits: { type: Number, default: 3, min: 0 },
        mySkills: { type: [mySkillSchema], default: [] },
        neededSkills: { type: [neededSkillSchema], default: [] },
        ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
        ratingCount: { type: Number, default: 0, min: 0 },
        // Goes up on every booking, so two bookings at the same moment can't use the same credit
        bookingSeq: { type: Number, default: 0, select: false },
    },
    {
        timestamps: true,
        toJSON: {
            // Never send the password hash to the client
            transform: (doc, ret) => {
                delete ret.passwordHash;
                delete ret.bookingSeq;
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Text index for the mentor search (under 1 second)
userSchema.index({ "mySkills.name": "text", fullName: "text" });

module.exports = mongoose.model("User", userSchema);
