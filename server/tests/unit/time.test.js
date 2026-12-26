const { isValidDate, isValidTime, getEndTime, getNow, isPast } = require("../../utils/time");

test("calculates the end time", () => {
    expect(getEndTime("07:00", 30)).toBe("07:30");
    expect(getEndTime("09:45", 45)).toBe("10:30");
});

test("a class can't run past midnight", () => {
    expect(getEndTime("23:30", 30)).toBeNull();
});

test("rejects dates and times that don't exist", () => {
    expect(isValidDate("2027-02-28")).toBe(true);
    expect(isValidDate("2027-02-31")).toBe(false);
    expect(isValidDate("tomorrow")).toBe(false);
    expect(isValidTime("23:59")).toBe(true);
    expect(isValidTime("24:00")).toBe(false);
});

test("knows which times have passed", () => {
    const now = { date: "2026-12-26", time: "12:00" };
    expect(isPast("2026-12-25", "18:00", now)).toBe(true);
    expect(isPast("2026-12-26", "11:59", now)).toBe(true);
    expect(isPast("2026-12-26", "12:01", now)).toBe(false);
    expect(isPast("2026-12-27", "08:00", now)).toBe(false);
});

test("uses the campus time zone, not the server's", () => {
    process.env.APP_TIMEZONE = "Asia/Tehran";
    expect(getNow(new Date("2026-12-26T21:00:00Z"))).toEqual({ date: "2026-12-27", time: "00:30" });
});
