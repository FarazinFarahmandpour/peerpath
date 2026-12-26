const request = require("supertest");
const app = require("../../app");
const { startDB, stopDB, clearDB, createUser, createSlot } = require("../setup");

const validSlot = {
    skillName: "Python",
    location: "Online",
    date: "2099-05-10",
    startTime: "10:00",
    duration: 45,
};
let mentor;

beforeAll(startDB);
afterAll(stopDB);
beforeEach(async () => {
    await clearDB();
    mentor = await createUser("sina", { mySkills: [{ name: "Python", level: 19 }] });
});

const addSlot = (changes = {}, header = mentor.header) =>
    request(app)
        .post("/api/availability")
        .set("Authorization", header)
        .send({ ...validSlot, ...changes });

test("returns 401 without a valid token", async () => {
    const noToken = await request(app).post("/api/availability").send(validSlot);
    expect(noToken.status).toBe(401);
    const badToken = await addSlot({}, "Bearer fake.token.here");
    expect(badToken.status).toBe(401);
});

test("mentor can add a free time", async () => {
    const res = await addSlot();
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ endTime: "10:45", isBooked: false, mentorId: mentor.id });
});

test.each([
    ["a skill the mentor doesn't have", { skillName: "Physics" }],
    ["a date in the past", { date: "2020-01-01" }],
    ["a date that doesn't exist", { date: "2099-02-31" }],
    ["a wrong time", { startTime: "25:00" }],
    ["a wrong duration", { duration: 20 }],
    ["a wrong location", { location: "Moon" }],
    ["a class that passes midnight", { startTime: "23:45" }],
])("rejects %s", async (name, changes) => {
    const res = await addSlot(changes);
    expect(res.status).toBe(400);
    expect(res.body.message).toBeTruthy();
});

test("rejects overlapping times but allows back to back classes", async () => {
    await addSlot(); // 10:00 - 10:45
    expect((await addSlot({ startTime: "10:30" })).status).toBe(409);
    expect((await addSlot({ startTime: "10:45" })).status).toBe(201);
});

test("only shows free future slots, in order", async () => {
    await createSlot(mentor.id, { startTime: "15:00", endTime: "15:30" });
    await createSlot(mentor.id, { startTime: "09:00", endTime: "09:30" });
    await createSlot(mentor.id, { startTime: "12:00", endTime: "12:30", isBooked: true });
    await createSlot(mentor.id, { date: "2020-01-01" });

    const res = await request(app)
        .get(`/api/availability/${mentor.id}`)
        .set("Authorization", mentor.header);

    expect(res.status).toBe(200);
    expect(res.body.slots.map((slot) => slot.startTime)).toEqual(["09:00", "15:00"]);
    expect(res.body.mentor.fullName).toBe("sina");
    expect(res.body.mentor.passwordHash).toBeUndefined();
    expect(res.body.mentor.email).toBeUndefined();
});

test("handles wrong mentor ids", async () => {
    const get = (id) =>
        request(app).get(`/api/availability/${id}`).set("Authorization", mentor.header);
    expect((await get("abc")).status).toBe(400);
    expect((await get("64b000000000000000000000")).status).toBe(404);
});
