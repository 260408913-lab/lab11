import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { Author } from "./models/Author.js";
import { Book, VALID_GENRES } from "./models/Book.js";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const ALLOWED_SORTS = new Set(["title", "year", "rating", "createdAt"]);

app.use(cors({ origin: CLIENT_ORIGIN, exposedHeaders: ["X-Total-Count", "Location"] }));
app.use(express.json());

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function singleQuery(query, key) {
  if (!Object.prototype.hasOwnProperty.call(query, key)) return { present: false };
  const val = query[key];
  if (Array.isArray(val)) return { error: `Repeated query parameter: ${key}` };
  return { present: true, value: val };
}

function stripIds(body) {
  if (!body || typeof body !== "object") return {};
  const copy = { ...body };
  delete copy.id;
  delete copy._id;
  return copy;
}

function handleDbError(res, next, err) {
  if (err?.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: "Validation failed", details });
  }
  if (err?.name === "CastError") {
    return res.status(400).json({ error: `Invalid ${err.path}: ${err.value}` });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: "Duplicate record" });
  }
  return next(err);
}

// Authors
app.get("/api/authors", async (_req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.status(200).json(authors);
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.get("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });
    return res.status(200).json(author);
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.post("/api/authors", async (req, res, next) => {
  try {
    const author = await Author.create(stripIds(req.body));
    return res.status(201).location(`/api/authors/${author.id}`).json(author);
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.patch("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });
    Object.assign(author, stripIds(req.body));
    await author.save();
    return res.status(200).json(author);
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.delete("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });

    const count = await Book.countDocuments({ author: author._id });
    if (count > 0) {
      return res.status(409).json({ error: "Cannot delete an author who still has books" });
    }
    await author.deleteOne();
    return res.status(204).send();
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

// Books
app.get("/api/books", async (req, res, next) => {
  try {
    const filter = {};
    const genre = singleQuery(req.query, "genre");
    if (genre.error) return res.status(400).json({ error: genre.error });
    if (genre.present) {
      if (!VALID_GENRES.includes(genre.value)) return res.status(400).json({ error: "Invalid genre" });
      filter.genre = genre.value;
    }

    const read = singleQuery(req.query, "read");
    if (read.error) return res.status(400).json({ error: read.error });
    if (read.present) {
      if (read.value !== "true" && read.value !== "false") return res.status(400).json({ error: "Invalid read" });
      filter.read = read.value === "true";
    }

    const author = singleQuery(req.query, "author");
    if (author.error) return res.status(400).json({ error: author.error });
    if (author.present) {
      if (!mongoose.isValidObjectId(author.value)) return res.status(400).json({ error: "Invalid author id" });
      filter.author = author.value;
    }

    const tag = singleQuery(req.query, "tag");
    if (tag.error) return res.status(400).json({ error: tag.error });
    if (tag.present && String(tag.value).trim()) {
      filter.tags = String(tag.value).trim().toLowerCase();
    }

    const q = singleQuery(req.query, "q");
    if (q.error) return res.status(400).json({ error: q.error });
    if (q.present && String(q.value).trim()) {
      filter.title = new RegExp(escapeRegex(String(q.value).trim()), "i");
    }

    const sortParam = singleQuery(req.query, "sort");
    if (sortParam.error) return res.status(400).json({ error: sortParam.error });
    const sortField = sortParam.present ? sortParam.value : "createdAt";
    if (!ALLOWED_SORTS.has(sortField)) return res.status(400).json({ error: "Invalid sort field" });

    const orderParam = singleQuery(req.query, "order");
    if (orderParam.error) return res.status(400).json({ error: orderParam.error });
    const orderVal = orderParam.present ? orderParam.value : "asc";
    if (orderVal !== "asc" && orderVal !== "desc") return res.status(400).json({ error: "Invalid order" });
    const dir = orderVal === "desc" ? -1 : 1;

    const limitParam = singleQuery(req.query, "limit");
    if (limitParam.error) return res.status(400).json({ error: limitParam.error });
    const limit = limitParam.present ? Number(limitParam.value) : 10;
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) return res.status(400).json({ error: "Invalid limit" });

    const pageParam = singleQuery(req.query, "page");
    if (pageParam.error) return res.status(400).json({ error: pageParam.error });
    const page = pageParam.present ? Number(pageParam.value) : 1;
    if (!Number.isInteger(page) || page < 1) return res.status(400).json({ error: "Invalid page" });

    const sortSpec = sortField === "rating" ? { rating: dir, createdAt: -1 } : { [sortField]: dir, _id: 1 };

    const [books, total] = await Promise.all([
      Book.find(filter)
        .sort(sortSpec)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("author", "name"),
      Book.countDocuments(filter),
    ]);

    res.set("X-Total-Count", String(total));
    return res.status(200).json(books);
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.get("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid book id" });
    const book = await Book.findById(req.params.id).populate("author", "name");
    if (!book) return res.status(404).json({ error: "Book not found" });
    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.post("/api/books", async (req, res, next) => {
  try {
    const payload = stripIds(req.body);
    if (!payload.author || !mongoose.isValidObjectId(payload.author)) {
      return res.status(400).json({ error: "author must be a valid author id" });
    }
    const exists = await Author.exists({ _id: payload.author });
    if (!exists) return res.status(400).json({ error: "Author does not exist" });

    const created = await Book.create(payload);
    const populated = await Book.findById(created._id).populate("author", "name");
    return res.status(201).location(`/api/books/${created.id}`).json(populated);
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.put("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid book id" });
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });

    const payload = stripIds(req.body);
    if (!payload.author || !mongoose.isValidObjectId(payload.author)) {
      return res.status(400).json({ error: "author must be a valid author id" });
    }
    const exists = await Author.exists({ _id: payload.author });
    if (!exists) return res.status(400).json({ error: "Author does not exist" });

    book.title = payload.title;
    book.author = payload.author;
    book.year = payload.year;
    book.genre = payload.genre ?? "other";
    book.read = payload.read ?? false;
    book.rating = payload.rating ?? null;
    book.tags = payload.tags ?? [];

    await book.save();
    const populated = await Book.findById(book._id).populate("author", "name");
    return res.status(200).json(populated);
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.patch("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid book id" });
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });

    const payload = stripIds(req.body);
    if (Object.prototype.hasOwnProperty.call(payload, "author")) {
      if (!mongoose.isValidObjectId(payload.author)) return res.status(400).json({ error: "author must be a valid author id" });
      const exists = await Author.exists({ _id: payload.author });
      if (!exists) return res.status(400).json({ error: "Author does not exist" });
    }

    Object.assign(book, payload);
    await book.save();
    const populated = await Book.findById(book._id).populate("author", "name");
    return res.status(200).json(populated);
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.delete("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid book id" });
    const deleted = await Book.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Book not found" });
    return res.status(204).send();
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.get("/api/stats", async (_req, res, next) => {
  try {
    const books = await Book.find().select("read rating genre");
    const total = books.length;
    const read = books.filter((b) => b.read).length;
    const unread = total - read;
    const rated = books.filter((b) => typeof b.rating === "number");
    const averageRating =
      rated.length === 0
        ? null
        : Number((rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(2));
    const byGenre = {};
    for (const b of books) byGenre[b.genre] = (byGenre[b.genre] || 0) + 1;
    return res.status(200).json({ total, read, unread, averageRating, byGenre });
  } catch (err) {
    return handleDbError(res, next, err);
  }
});

app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }
  console.error(err);
  return res.status(500).json({ error: "Something went wrong" });
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([Author.init(), Book.init()]);
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  } catch (err) {
    console.error("Startup failed:", err.message);
    process.exit(1);
  }
}

start();