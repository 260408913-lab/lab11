import mongoose from "mongoose";

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    status: { type: String, enum: ["want", "reading", "done"], default: "want" },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);

bookSchema.index({ owner: 1, createdAt: -1 });

export const Book = mongoose.model("Book", bookSchema);