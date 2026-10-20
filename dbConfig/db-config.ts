import mongoose from "mongoose";

const MONGO_URL = process.env.MONGO_URL;

if (!MONGO_URL) {
  throw new Error("Please define MONGO_URL in your environment variables");
}

export async function connect() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const mongoUrl = MONGO_URL;

  if (!mongoUrl) {
    throw new Error("Please define MONGO_URL in your environment variables");
  }

  await mongoose.connect(mongoUrl);

  console.log("MongoDB connected successfully");
}