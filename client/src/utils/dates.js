export const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

// Date -> "YYYY-MM-DD" (toISOString would use UTC and can give the wrong day)
export const toDateKey = (date) =>
    [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
    ].join("-");

// "YYYY-MM-DD" -> Date
export const fromDateKey = (key) => {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day);
};

export const addDays = (date, days) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export const formatDate = (key) =>
    fromDateKey(key).toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
    });

// Returns "" when the class would run past midnight
export const getEndTime = (startTime, duration) => {
    const [hours, minutes] = startTime.split(":").map(Number);
    const total = hours * 60 + minutes + duration;
    if (total >= 24 * 60) return "";
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};
