const mongoose = require("mongoose");

module.exports = async function connectDB(uri = process.env.MONGO_URI) {
    if (!uri) throw new Error("MONGO_URI is missing. Copy .env.example to .env first.");
    await mongoose.connect(uri);
    // Build indexes now, because transactions and unique rules depend on them
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
};
