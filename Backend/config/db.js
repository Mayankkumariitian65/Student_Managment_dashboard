
const mongoose = require("mongoose");

const connectDB = async () => {
  if (!process.env.MONGO_URI?.trim()) {
    throw new Error("MONGO_URI is required");
  }

  await mongoose.connect(process.env.MONGO_URI.trim());
  console.log("MongoDB connected successfully");
};

module.exports = connectDB;
