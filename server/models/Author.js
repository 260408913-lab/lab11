import mongoose from "mongoose";

export function applySharedToJSON(schema) {
  schema.set("toJSON", {
    virtuals: true,
    versionKey: false,
    transform(_doc, ret) {
      ret.id = ret._id.toString();
      delete ret._id;
      return ret;
    },
  });
}

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "name is required"],
      trim: true,
      minLength: [1, "name must be at least 1 character"],
      maxLength: [100, "name must be at most 100 characters"],
      unique: true,
    },
    born: {
      type: Number,
      min: [1000, "born must be at least 1000"],
      validate: {
        validator(value) {
          if (value === undefined || value === null) return true;
          return Number.isInteger(value) && value <= new Date().getFullYear();
        },
        message: "born must be an integer up to the current year",
      },
    },
  },
  { timestamps: true, strict: "throw" }
);

applySharedToJSON(authorSchema);

export const Author = mongoose.model("Author", authorSchema);