const nodemailer = require("nodemailer");

// Sends a real email if SMTP is set in .env, otherwise prints it in the console
module.exports = async function sendMail({ to, subject, text }) {
    if (!process.env.SMTP_HOST) {
        if (process.env.NODE_ENV !== "test") {
            console.log(`\n--- EMAIL ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n-------------\n`);
        }
        return;
    }
    const port = Number(process.env.SMTP_PORT) || 587;
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: process.env.SMTP_USER
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
            : undefined,
    });
    await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, text });
};
