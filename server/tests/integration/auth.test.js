const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../../app");
const { startDB, stopDB, clearDB } = require("../setup");

beforeAll(startDB);
afterAll(stopDB);
beforeEach(clearDB);

describe("Auth & Profile API", () => {
    test("registers a .edu user, blocks unverified login, verifies email, logs in, and updates profile", async () => {
        const regRes = await request(app)
            .post("/api/auth/register")
            .send({
                email: "negar@art.edu",
                username: "negar_art",
                password: "password123",
            });

        expect(regRes.statusCode).toBe(201);
        expect(regRes.body.user.timeCredits).toBe(3);
        expect(regRes.body.user.passwordHash).toBeUndefined();
        expect(regRes.body.verifyToken).toBeUndefined();

        // Unverified login must be rejected
        const unverifiedLogin = await request(app)
            .post("/api/auth/login")
            .send({ identifier: "negar@art.edu", password: "password123" });
        expect(unverifiedLogin.statusCode).toBe(403);

        // Verify email using signed token
        const verifyToken = jwt.sign(
            { userId: regRes.body.user._id, purpose: "verify-email" },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
        const verifyRes = await request(app).get(`/api/auth/verify/${verifyToken}`);
        expect(verifyRes.statusCode).toBe(200);
        expect(verifyRes.body.user.isVerified).toBe(true);

        // Login after verification
        const loginRes = await request(app)
            .post("/api/auth/login")
            .send({ identifier: "negar@art.edu", password: "password123" });

        expect(loginRes.statusCode).toBe(200);
        expect(loginRes.body.token).toBeDefined();

        // Update profile (ensure timeCredits/role cannot be tampered with)
        const updateRes = await request(app)
            .put("/api/users/me")
            .set("Authorization", `Bearer ${loginRes.body.token}`)
            .send({
                fullName: "Negar Ahmadi",
                majorRole: "Graphic Design",
                timeCredits: 999,
                role: "admin",
            });

        expect(updateRes.statusCode).toBe(200);
        expect(updateRes.body.fullName).toBe("Negar Ahmadi");
        expect(updateRes.body.timeCredits).toBe(3);
        expect(updateRes.body.role).toBe("student");
    });

    test("rejects non-.edu registration with 400", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({
                email: "negar@gmail.com",
                username: "negar_gmail",
                password: "password123",
            });

        expect(res.statusCode).toBe(400);
    });

    test("returns 401 for GET /api/users/me without token", async () => {
        const res = await request(app).get("/api/users/me");
        expect(res.statusCode).toBe(401);
    });
});
