require("dotenv").config();
const http = require("http");
const app = require("./app");
const connectDB = require("./config/db");
const startChat = require("./sockets/chat");

const PORT = process.env.PORT || 5000;

async function start() {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is missing in .env");
    await connectDB();
    console.log("MongoDB connected");
    const server = http.createServer(app);
    startChat(server);
    server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

start().catch((error) => {
    console.error("Server could not start:", error.message);
    process.exit(1);
});
