const getFlagReason = require("../../middlewares/safetyFilter");

test.each([
    "I can pay you 20$",
    "do you take CASH?",
    "send me $50",
    "۲۰۰ هزار تومان می‌دم",
    "پرداخت نقدی هم قبوله؟",
    "پولشو کارت‌به‌کارت می‌کنم",
    "تـومان", // stretched letters
    "چند ريال ميشه؟", // Arabic keyboard
    "6037 9912 3456 7890",
])("blocks money offers: %s", (text) => {
    expect(getFlagReason(text)).toBe("Real money offer");
});

test.each(["you are an idiot", "خیلی بی‌شعوری", "برو گمشو"])("blocks bad words: %s", (text) => {
    expect(getFlagReason(text)).toBe("Inappropriate language");
});

test.each([
    "Can you help me with loops tomorrow?",
    "The cache is full",
    "In regex, $1 is the first group",
    "long polling یا پولینگ یعنی چی؟",
    "یه نقدی بر این مقاله نوشتم",
    "فردا ساعت ۱۰ خوبه؟",
    "It costs 1 time credit",
])("allows normal messages: %s", (text) => {
    expect(getFlagReason(text)).toBe("");
});
