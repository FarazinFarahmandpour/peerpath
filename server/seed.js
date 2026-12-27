require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Availability = require("./models/Availability");
const Message = require("./models/Message");

async function seed() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing in .env");
        }

        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to MongoDB for seeding...");

        const passwordHash = await bcrypt.hash("password123", 10);
        const adminHash = await bcrypt.hash("admin123", 10);

        // 1. Admin account
        await User.findOneAndUpdate(
            { email: "admin@peerpath.edu" },
            {
                email: "admin@peerpath.edu",
                username: "admin",
                fullName: "PeerPath Admin",
                majorRole: "Platform Administrator",
                passwordHash: adminHash,
                role: "admin",
                isVerified: true,
                isAdminApproved: true,
                timeCredits: 10,
            },
            { upsert: true, returnDocument: "after" }
        );

        // 2. Mentor 1: Sina
        const sina = await User.findOneAndUpdate(
            { email: "sina@sharif.edu" },
            {
                email: "sina@sharif.edu",
                username: "sina_cs",
                fullName: "Sina Karimi",
                majorRole: "Computer Engineering",
                bio: "TA for Data Structures and Python. Happy to help with algorithms and exam prep.",
                passwordHash,
                role: "student",
                isVerified: true,
                isAdminApproved: true,
                timeCredits: 5,
                ratingAvg: 4.9,
                ratingCount: 12,
                mySkills: [
                    { name: "Data Structures", level: 19, info: "Trees, Graphs, and Dynamic Programming" },
                    { name: "Python", level: 18, info: "Scripting, OOP, and FastAPI basics" },
                ],
                neededSkills: [{ name: "UI/UX Design", level: 12, info: "Figma basics" }],
            },
            { upsert: true, returnDocument: "after" }
        );

        // 3. Mentor 2: Negar
        const negar = await User.findOneAndUpdate(
            { email: "negar@aut.edu" },
            {
                email: "negar@aut.edu",
                username: "negar_ux",
                fullName: "Negar Ahmadi",
                majorRole: "Industrial Design",
                bio: "Frontend developer & Figma enthusiast. Let's build clean interfaces together.",
                passwordHash,
                role: "student",
                isVerified: true,
                isAdminApproved: true,
                timeCredits: 4,
                ratingAvg: 4.7,
                ratingCount: 8,
                mySkills: [
                    { name: "UI/UX Design", level: 19, info: "Wireframing, Figma components & design systems" },
                    { name: "React", level: 17, info: "Hooks, Tailwind CSS, and routing" },
                ],
                neededSkills: [{ name: "Python", level: 10, info: "Data analysis" }],
            },
            { upsert: true, returnDocument: "after" }
        );

        // 4. Learner: Elnaz (Pending admin approval for demo)
        const elnaz = await User.findOneAndUpdate(
            { email: "elnaz@ut.edu" },
            {
                email: "elnaz@ut.edu",
                username: "elnaz_math",
                fullName: "Elnaz Moradi",
                majorRole: "Applied Mathematics",
                bio: "Looking for help with Python and Data Structures.",
                passwordHash,
                role: "student",
                isVerified: true,
                isAdminApproved: false,
                timeCredits: 3,
                mySkills: [{ name: "Calculus II", level: 18, info: "Integrals and series" }],
                neededSkills: [{ name: "Data Structures", level: 10, info: "Midterm prep" }],
            },
            { upsert: true, returnDocument: "after" }
        );

        // 5. Future availability slots for Sina & Negar
        const demoSlots = [
            {
                mentorId: sina._id,
                skillName: "Data Structures",
                location: "Online",
                date: "2027-05-10",
                startTime: "10:00",
                endTime: "10:45",
                duration: 45,
                isBooked: false,
            },
            {
                mentorId: sina._id,
                skillName: "Python",
                location: "Room",
                date: "2027-05-11",
                startTime: "14:00",
                endTime: "15:00",
                duration: 60,
                isBooked: false,
            },
            {
                mentorId: negar._id,
                skillName: "UI/UX Design",
                location: "Online",
                date: "2027-05-12",
                startTime: "16:00",
                endTime: "16:30",
                duration: 30,
                isBooked: false,
            },
        ];

        for (const slot of demoSlots) {
            await Availability.findOneAndUpdate(
                { mentorId: slot.mentorId, date: slot.date, startTime: slot.startTime },
                slot,
                { upsert: true }
            );
        }

        // 6. Flagged Danger Chat for Admin Dashboard demo
        const existingFlag = await Message.findOne({ isFlagged: true });
        if (!existingFlag) {
            await Message.create({
                senderId: elnaz._id,
                receiverId: sina._id,
                text: "Call me on 09123456789 to pay cash outside the app",
                isFlagged: true,
                flagReason: "Off-platform contact / payment attempt",
            });
        }

        console.log("Seed completed successfully!");
        console.log("-----------------------------------");
        console.log("Admin:  admin@peerpath.edu / admin123");
        console.log("Mentor: sina@sharif.edu    / password123");
        console.log("Mentor: negar@aut.edu      / password123");
        console.log("Student: elnaz@ut.edu      / password123");
        console.log("-----------------------------------");
        process.exit(0);
    } catch (err) {
        console.error("Seed failed:", err.message);
        process.exit(1);
    }
}

seed();
