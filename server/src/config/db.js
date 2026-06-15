import mongoose from "mongoose";

export async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("MONGO_URI is missing. Create server/.env from server/.env.example.");
  }

  mongoose.set("strictQuery", true);
  const databaseTarget = uri.includes("@") ? uri.split("@").at(-1) : uri.replace(/^mongodb(\+srv)?:\/\//, "");
  console.log(`Connecting to MongoDB at ${databaseTarget}`);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log("MongoDB connected");
}
