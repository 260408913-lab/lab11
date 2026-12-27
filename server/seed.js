import mongoose from "mongoose";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

async function seed() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.init(), Book.init()]);
  await Promise.all([Book.deleteMany({}), Author.deleteMany({})]);

  const [herbert, tolkien, harari, rovelli] = await Author.insertMany([
    { name: "Frank Herbert", born: 1920 },
    { name: "J.R.R. Tolkien", born: 1892 },
    { name: "Yuval Noah Harari", born: 1976 },
    { name: "Carlo Rovelli", born: 1956 },
  ]);

  await Book.insertMany([
    { title: "Dune", author: herbert._id, year: 1965, genre: "fiction", read: true, rating: 5, tags: ["sci-fi", "classics"] },
    { title: "Dune Messiah", author: herbert._id, year: 1969, genre: "fiction", read: false, rating: null, tags: ["sci-fi"] },
    { title: "The Hobbit", author: tolkien._id, year: 1937, genre: "fantasy", read: true, rating: 5, tags: ["quests", "dragons"] },
    { title: "The Silmarillion", author: tolkien._id, year: 1977, genre: "fantasy", read: false, rating: null, tags: ["lore"] },
    { title: "Sapiens", author: harari._id, year: 2011, genre: "history", read: true, rating: 4, tags: [] },
    { title: "Homo Deus", author: harari._id, year: 2015, genre: "non-fiction", read: false, rating: null, tags: [] },
    { title: "Seven Brief Lessons on Physics", author: rovelli._id, year: 2014, genre: "science", read: true, rating: 4, tags: ["physics"] },
    { title: "Helgoland", author: rovelli._id, year: 2020, genre: "science", read: false, rating: null, tags: [] },
  ]);

  console.log("Database seeded.");
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("Seed error:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});