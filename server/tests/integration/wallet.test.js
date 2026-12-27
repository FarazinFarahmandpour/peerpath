const request = require("supertest");
const app = require("../../app");
const Availability = require("../../models/Availability");
const Booking = require("../../models/Booking");
const Transaction = require("../../models/Transaction");
const User = require("../../models/User");
const { startDB, stopDB, clearDB, createUser, createSlot } = require("../setup");

let mentor;
let learner;
let refNumber = 0;

beforeAll(startDB);
afterAll(stopDB);
beforeEach(async () => {
    await clearDB();
    mentor = await createUser("sina", { timeCredits: 5 });
    learner = await createUser("negar", { timeCredits: 3 });
});

const createBooking = async (status = "pending", slotChanges = {}) => {
    const slot = await createSlot(mentor.id, { isBooked: true, ...slotChanges });
    return Booking.create({
        learnerId: learner.id,
        mentorId: mentor.id,
        availabilityId: slot._id,
        skillName: slot.skillName,
        status,
        refNumber: String(++refNumber),
    });
};

const send = (method, booking, path, who, body = {}) =>
    request(app)[method](`/api/bookings/${booking._id}${path}`).set("Authorization", who.header).send(body);

const credits = async (who) => (await User.findById(who.id)).timeCredits;

describe("schedule", () => {
    test("shows the classes of both people, in order, without private data", async () => {
        await createBooking("accepted", { date: "2099-06-01" });
        await createBooking("pending");
        const outsider = await createUser("ali");
        const get = (who) =>
            request(app).get("/api/bookings/my-schedule").set("Authorization", who.header);

        for (const who of [mentor, learner]) {
            const { body } = await get(who);
            expect(body.map((item) => item.slot.date)).toEqual(["2099-05-10", "2099-06-01"]);
            expect(body[0].mentor.fullName).toBe("sina");
            expect(body[0].learner.email).toBeUndefined();
        }
        expect((await get(outsider)).body).toEqual([]);
    });

    test("other people can't open a booking", async () => {
        const booking = await createBooking();
        const outsider = await createUser("ali");
        expect((await send("get", booking, "", learner)).status).toBe(200);
        expect((await send("get", booking, "", outsider)).status).toBe(404);
    });
});

describe("accept and reject", () => {
    test("only the mentor can answer, and only once", async () => {
        const booking = await createBooking();
        expect((await send("patch", booking, "/status", learner, { status: "accepted" })).status).toBe(404);

        const res = await send("patch", booking, "/status", mentor, { status: "accepted" });
        expect(res.status).toBe(200);
        expect(res.body.status).toBe("accepted");
        expect((await send("patch", booking, "/status", mentor, { status: "rejected" })).status).toBe(404);
    });

    test("rejecting frees the slot", async () => {
        const booking = await createBooking();
        await send("patch", booking, "/status", mentor, { status: "rejected" });
        expect((await Availability.findById(booking.availabilityId)).isBooked).toBe(false);
    });

    test("can't skip straight to completed", async () => {
        const booking = await createBooking();
        expect((await send("patch", booking, "/status", mentor, { status: "completed" })).status).toBe(400);
        expect((await send("post", booking, "/complete", mentor)).status).toBe(404);
    });

    test("an expired request can't be accepted and doesn't hold a credit", async () => {
        await User.updateOne({ _id: learner.id }, { timeCredits: 1 });
        const old = await createBooking("pending", { date: "2020-01-01" });
        expect((await send("patch", old, "/status", mentor, { status: "accepted" })).status).toBe(400);
        expect((await Booking.findById(old._id)).status).toBe("pending");

        const slot = await createSlot(mentor.id);
        const res = await request(app)
            .post("/api/bookings")
            .set("Authorization", learner.header)
            .send({ availabilityId: slot.id });
        expect(res.status).toBe(201);
    });
});

describe("credit transfer (ACID)", () => {
    test("moves the credit from learner to mentor and saves the transaction", async () => {
        const booking = await createBooking("accepted");
        const res = await send("post", booking, "/complete", mentor);

        expect(res.status).toBe(200);
        expect(res.body.status).toBe("completed");
        expect(await credits(learner)).toBe(2);
        expect(await credits(mentor)).toBe(6);
        expect(await Transaction.findOne({ bookingId: booking._id })).toMatchObject({ amount: 1 });
    });

    test("rolls everything back when the learner has no credit", async () => {
        const booking = await createBooking("accepted");
        await User.updateOne({ _id: learner.id }, { timeCredits: 0 });

        expect((await send("post", booking, "/complete", mentor)).status).toBe(400);
        expect((await Booking.findById(booking._id)).status).toBe("accepted");
        expect(await credits(learner)).toBe(0);
        expect(await credits(mentor)).toBe(5);
        expect(await Transaction.countDocuments()).toBe(0);
    });

    test("rolls everything back when the last step fails", async () => {
        const booking = await createBooking("accepted");
        jest.spyOn(console, "error").mockImplementationOnce(() => {});
        jest.spyOn(Transaction, "create").mockRejectedValueOnce(new Error("database problem"));

        expect((await send("post", booking, "/complete", mentor)).status).toBe(500);
        expect((await Booking.findById(booking._id)).status).toBe("accepted");
        expect(await credits(learner)).toBe(3);
        expect(await credits(mentor)).toBe(5);
    });

    test("a double click only pays once", async () => {
        const booking = await createBooking("accepted");
        const results = await Promise.all([
            send("post", booking, "/complete", mentor),
            send("post", booking, "/complete", mentor),
        ]);
        expect(results.map((res) => res.status).sort()).toEqual([200, 404]);
        expect(await credits(mentor)).toBe(6);
    });

    test("the learner can't complete the class", async () => {
        const booking = await createBooking("accepted");
        expect((await send("post", booking, "/complete", learner)).status).toBe(404);
    });
});

describe("rating", () => {
    test("updates the mentor's average", async () => {
        await User.updateOne({ _id: mentor.id }, { ratingAvg: 4, ratingCount: 3 });
        const booking = await createBooking("completed");
        const res = await send("post", booking, "/rate", learner, { rating: 5 });

        expect(res.status).toBe(200);
        expect(res.body.ratingGiven).toBe(5);
        expect(await User.findById(mentor.id)).toMatchObject({ ratingAvg: 4.25, ratingCount: 4 });
    });

    test("only once, only the learner, and only after the class", async () => {
        const open = await createBooking("accepted");
        expect((await send("post", open, "/rate", learner, { rating: 5 })).status).toBe(404);

        const done = await createBooking("completed", { date: "2099-06-01" });
        expect((await send("post", done, "/rate", mentor, { rating: 5 })).status).toBe(404);
        expect((await send("post", done, "/rate", learner, { rating: 5 })).status).toBe(200);
        expect((await send("post", done, "/rate", learner, { rating: 1 })).status).toBe(404);
    });

    test.each([0, 6, 4.5, "5", null])("rejects the rating %p", async (rating) => {
        const booking = await createBooking("completed");
        expect((await send("post", booking, "/rate", learner, { rating })).status).toBe(400);
    });
});
