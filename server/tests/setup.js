const fs = require("fs");
const os = require("os");
const path = require("path");

// Must be set before the app is loaded, so tests don't fill the real uploads folder
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "peerpath-"));

const mongoose = require("mongoose");
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const connectDB = require("../config/db");
const User = require("../models/User");
const Availability = require("../models/Availability");
const { signToken } = require("../utils/token");

require("dotenv").config({ quiet: true });
process.env.JWT_SECRET = "secret-only-for-tests";
process.env.SMTP_HOST = ""; // never send real emails from tests

let replSet;

exports.startDB = async () => {
    let uri = process.env.MONGO_URI_TEST;
    if (!uri) {
        // Transactions only work on a replica set
        replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
        uri = replSet.getUri("peerpath_test");
    }
    await connectDB(uri);
    // Tests delete all data, so refuse to run on the real database
    if (!mongoose.connection.name.includes("test")) {
        await mongoose.disconnect();
        throw new Error('The database name in MONGO_URI_TEST must contain "test".');
    }
};

exports.clearDB = () =>
    Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));

exports.stopDB = async () => {
    fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
    await mongoose.disconnect();
    if (replSet) await replSet.stop();
};

exports.createUser = async (username, extra = {}) => {
    const user = await User.create({
        username,
        fullName: username,
        email: `${username}@test.edu`,
        passwordHash: "not-a-real-hash",
        isVerified: true,
        ...extra,
    });
    return { user, id: user.id, header: `Bearer ${signToken(user.id)}` };
};

exports.createSlot = (mentorId, extra = {}) =>
    Availability.create({
        mentorId,
        skillName: "Python",
        location: "Online",
        date: "2099-05-10",
        startTime: "10:00",
        endTime: "10:30",
        duration: 30,
        ...extra,
    });
