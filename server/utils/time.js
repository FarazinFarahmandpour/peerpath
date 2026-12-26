const DURATIONS = [30, 45, 60];

const toMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
};

const toTime = (total) =>
    `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

const isValidTime = (time) => typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

// The second check rejects dates that don't exist, like 2027-02-31
const isValidDate = (date) => {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const parsed = new Date(`${date}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
};

// Returns null when the class would run past midnight
const getEndTime = (startTime, duration) => {
    const end = toMinutes(startTime) + duration;
    return end < 24 * 60 ? toTime(end) : null;
};

const getNow = (now = new Date()) => {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-US", {
            timeZone: process.env.APP_TIMEZONE || "Asia/Tehran",
            calendar: "gregory",
            numberingSystem: "latn",
            hourCycle: "h23",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        })
            .formatToParts(now)
            .map(({ type, value }) => [type, value])
    );
    return {
        date: `${parts.year}-${parts.month}-${parts.day}`,
        time: `${parts.hour}:${parts.minute}`,
    };
};

const isPast = (date, startTime, now = getNow()) =>
    date < now.date || (date === now.date && startTime <= now.time);

module.exports = { DURATIONS, isValidTime, isValidDate, getEndTime, getNow, isPast };
