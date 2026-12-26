const request = require("supertest");
const app = require("../../app");
const Availability = require("../../models/Availability");
const Booking = require("../../models/Booking");
const User = require("../../models/User");
const { startDB, stopDB, clearDB, createUser, createSlot } = require("../setup");

let mentor;
let learner;

beforeAll(startDB);
afterAll(stopDB);
beforeEach(async () => {
    await clearDB();
    mentor = await createUser("sina", { timeCredits: 5 });
    learner = await createUser("negar");
});

const book = (slot, who = learner, extra = {}) =>
    request(app)
        .post("/api/bookings")
        .set("Authorization", who.header)
        .send({ availabilityId: String(slot._id), ...extra });

test("returns 401 without a token", async () => {
    const res = await request(app).post("/api/bookings").send({});
    expect(res.status).toBe(401);
});

test("learner can book a class with a note", async () => {
    const slot = await createSlot(mentor.id);
    const res = await book(slot, learner, { note: "I want to learn loops" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
        learnerId: learner.id,
        mentorId: mentor.id,
        skillName: "Python",
        note: "I want to learn loops",
        status: "pending",
        creditsCost: 1,
    });
    expect(res.body.refNumber).toMatch(/^\d{12}$/);
    expect((await Availability.findById(slot._id)).isBooked).toBe(true);
    // Credits only move when the class is completed
    expect((await User.findById(learner.id)).timeCredits).toBe(3);
});

test("the same slot can't be booked twice, even at the same moment", async () => {
    const other = await createUser("ali");
    const slot = await createSlot(mentor.id);
    const results = await Promise.all([book(slot), book(slot, other)]);

    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await Booking.countDocuments()).toBe(1);
});

test("a failed booking leaves the slot free (rollback)", async () => {
    const broke = await createUser("reza", { timeCredits: 0 });
    const slot = await createSlot(mentor.id);

    expect((await book(slot, broke)).status).toBe(400);
    expect((await Availability.findById(slot._id)).isBooked).toBe(false);
    expect(await Booking.countDocuments()).toBe(0);
});

test("can't use one credit for two bookings at the same moment", async () => {
    const poor = await createUser("sara", { timeCredits: 1 });
    const first = await createSlot(mentor.id);
    const second = await createSlot(mentor.id, { startTime: "11:00", endTime: "11:30" });
    const results = await Promise.all([book(first, poor), book(second, poor)]);

    expect(results.map((res) => res.status).sort()).toEqual([201, 400]);
    expect(await Booking.countDocuments()).toBe(1);
});

test("rejected and completed bookings don't hold credits", async () => {
    const poor = await createUser("sara", { timeCredits: 1 });
    const first = await createSlot(mentor.id);
    const second = await createSlot(mentor.id, { startTime: "11:00", endTime: "11:30" });

    await book(first, poor);
    await Booking.updateMany({}, { status: "rejected" });
    expect((await book(second, poor)).status).toBe(201);
});

test("mentor can't book their own class", async () => {
    const slot = await createSlot(mentor.id);
    expect((await book(slot, mentor)).status).toBe(400);
});

test("rejects past slots, bad ids and long notes", async () => {
    const past = await createSlot(mentor.id, { date: "2020-01-01" });
    const slot = await createSlot(mentor.id);

    expect((await book(past)).status).toBe(400);
    expect((await book({ _id: "abc" })).status).toBe(400);
    expect((await book(slot, learner, { note: "a".repeat(501) })).status).toBe(400);
    expect((await book({ _id: "64b000000000000000000000" })).status).toBe(409);
});
