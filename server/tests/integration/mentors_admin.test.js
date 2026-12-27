const request = require("supertest");
const app = require("../../app");
const { startDB, stopDB, clearDB, createUser } = require("../setup");

beforeAll(startDB);
afterAll(stopDB);
beforeEach(clearDB);

describe("Mentors & Admin API", () => {
    test("lists and searches mentors by skill or name", async () => {
        const sina = await createUser("sina", {
            fullName: "Sina Karimi",
            mySkills: [{ name: "Data Structures", level: 19 }],
            ratingAvg: 4.8,
        });
        await createUser("ali", {
            fullName: "Ali Rezaei",
            mySkills: [{ name: "Calculus II", level: 17 }],
            ratingAvg: 3.5,
        });

        const allRes = await request(app).get("/api/mentors");
        expect(allRes.status).toBe(200);
        expect(allRes.body).toHaveLength(2);

        const searchRes = await request(app).get("/api/mentors?q=Data&minRating=4");
        expect(searchRes.status).toBe(200);
        expect(searchRes.body).toHaveLength(1);
        expect(searchRes.body[0]._id).toBe(sina.id);

        const profileRes = await request(app).get(`/api/mentors/${sina.id}`);
        expect(profileRes.status).toBe(200);
        expect(profileRes.body.fullName).toBe("Sina Karimi");
    });

    test("blocks non-admin users from admin routes with 403", async () => {
        const student = await createUser("student1", { role: "student" });
        const res = await request(app)
            .get("/api/admin/stats")
            .set("Authorization", student.header);

        expect(res.status).toBe(403);
    });

    test("allows admin to view stats, approve, and delete a pending user", async () => {
        const admin = await createUser("admin1", { role: "admin" });
        const pending = await createUser("negar", { isAdminApproved: false });

        const statsRes = await request(app)
            .get("/api/admin/stats")
            .set("Authorization", admin.header);
        expect(statsRes.status).toBe(200);
        expect(statsRes.body.pendingApproval).toBe(1);

        const approveRes = await request(app)
            .patch(`/api/admin/users/${pending.id}/approve`)
            .set("Authorization", admin.header);
        expect(approveRes.status).toBe(200);
        expect(approveRes.body.user.isAdminApproved).toBe(true);

        const delRes = await request(app)
            .delete(`/api/admin/users/${pending.id}`)
            .set("Authorization", admin.header);
        expect(delRes.status).toBe(200);
    });

    test("handles regex special characters in mentor search without 500", async () => {
        const res = await request(app).get("/api/mentors?q=(python");
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    test("returns completedClasses, movedCredits and danger-chats for admin", async () => {
        const admin = await createUser("admin2", { role: "admin" });

        const statsRes = await request(app)
            .get("/api/admin/stats")
            .set("Authorization", admin.header);
        expect(statsRes.status).toBe(200);
        expect(statsRes.body.completedClasses).toBe(0);
        expect(statsRes.body.movedCredits).toBe(0);

        const dangerRes = await request(app)
            .get("/api/admin/danger-chats")
            .set("Authorization", admin.header);
        expect(dangerRes.status).toBe(200);
        expect(Array.isArray(dangerRes.body)).toBe(true);
    });

});



