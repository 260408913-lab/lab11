// server/scripts/seed.js
import crypto from "node:crypto";
import mongoose from "mongoose";
import { User } from "../models/User.js";

const salt = crypto.randomBytes(16).toString("hex");
const password = process.env.SEED_PASSWORD || "ChangeMe123!";
const passwordHash = `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;

await mongoose.connect(process.env.MONGODB_URI);
await User.updateOne(
  { email: "reader@example.com" },
  { $setOnInsert: { email: "reader@example.com", passwordHash, role: "user" } },
  { upsert: true }
);
await mongoose.disconnect();
console.log("Seeded standard user.");