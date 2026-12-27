// Checks chat messages for real money offers and bad words.

// Different keyboards write the same Persian word in different ways
const normalize = (text) =>
    text
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // vowel marks and stretched letters
        .replace(/\u064A/g, "\u06CC") // Arabic ye -> Persian ye
        .replace(/\u0643/g, "\u06A9") // Arabic kaf -> Persian kaf
        .replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
        .replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit))
        .replace(/[\u200c\u200f\s]+/g, " "); // half spaces and normal spaces

// \b only works for English letters, so we check for "no letter before and after" instead
const words = (list) => new RegExp(`(?<!\\p{L})(?:${list.join("|")})(?!\\p{L})`, "u");

const MONEY = [
    words([
        "cash", "money", "dollars?", "usd", "euros?", "tomans?", "rials?", "paypal",
        "pay (?:me|you)", "bank transfer",
    ]),
    words([
        "(?:تومان|تومن|ریال|دلار|یورو)(?:ی|ه|ها)?",
        "پول(?:ی|ش|م|ت|و|شو|مو|تو|ه|ها)?",
        "کارت به کارت", "شماره کارت", "شماره حساب", "پرداخت نقدی", "نقدی پرداخت",
    ]),
    /\$ ?\d{2,}|\d ?\$/, // $20 or 20$, but not $1 because it is common in code
    /(?<!\d)(?:\d[ -]?){15}\d(?!\d)/, // bank card number
];

const BAD_WORDS = [
    words(["fuck(?:ing|er)?", "shit", "bitch", "asshole", "stupid", "idiot"]),
    words(["(?:احمق|بی ?شعور|بی ?شرف|کثافت)(?:ی|ها|ا)?", "گم ?شو"]),
];

// Returns the reason why a message is not allowed, or "" if it is fine
module.exports = function getFlagReason(text) {
    const clean = normalize(text);
    if (MONEY.some((pattern) => pattern.test(clean))) return "Real money offer";
    if (BAD_WORDS.some((pattern) => pattern.test(clean))) return "Inappropriate language";
    return "";
};
