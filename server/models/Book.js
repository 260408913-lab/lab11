import mongoose from "mongoose";
import { applySharedToJSON } from "./Author.js";

export const VALID_GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];

function validateTags(tags) {
  if (!Array.isArray(tags) || tags.length > 5) return false;
  return tags.every((t) => typeof t === "string" && t.length >= 1 && t.length <= 20);
}

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "title is required"],
      trim: true,
      minLength: [1, "title must be at least 1 character"],
      maxLength: [100, "title must be at most 100 characters"],
    },
    titleNormalized: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      select: false,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: [true, "author is required"],
    },
    year: {
      type: Number,
      required: [true, "year is required"],
      min: [1000, "year must be at least 1000"],
      validate: {
        validator(value) {
          return Number.isInteger(value) && value <= new Date().getFullYear();
        },
        message: "year must be an integer up to the current year",
      },
    },
    genre: {
      type: String,
      enum: { values: VALID_GENRES, message: "invalid genre" },
      default: "other",
    },
    read: { type: Boolean, default: false },
    rating: {
      type: Number,
      default: null,
      validate: [
        {
          validator(value) {
            if (value === null || value === undefined) return true;
            return Number.isInteger(value) && value >= 1 && value <= 5;
          },
          message: "rating must be an integer from 1 to 5 or null",
        },
        {
          validator(value) {
            if (value === null || value === undefined) return true;
            return this.read === true;
          },
          message: "rating is allowed only when read is true",
        },
      ],
    },
    tags: {
      type: [String],
      default: [],
      set(values) {
        if (!Array.isArray(values)) return values;
        return values.map((t) => String(t).trim().toLowerCase());
      },
      validate: {
        validator: validateTags,
        message: "tags must have at most 5 items, each 1 to 20 chars",
      },
    },
  },
  { timestamps: true, strict: "throw" }
);

bookSchema.pre("validate", function syncNormalizedTitle() {
  if (typeof this.title === "string") {
    this.titleNormalized = this.title.trim().toLowerCase();
  }
});

bookSchema.index({ author: 1, titleNormalized: 1 }, { unique: true });
applySharedToJSON(bookSchema);

export const Book = mongoose.model("Book", bookSchema);