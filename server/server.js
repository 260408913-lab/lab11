import express from "express";
import mongoose from "mongoose";
import { registerAuthRoutes } from "./routes/auth.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { requireRole } from "./middleware/requireRole.js";
import { Book } from "./models/Book.js";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || Buffer.byteLength(jwtSecret, "utf8") < 32) {
  console.error("Startup failed: JWT_SECRET must be set and at least 32 characters.");
  process.exit(1);
}

const app = express();
app.use(express.json());

app.use((req, _res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));
registerAuthRoutes(app);

app.get("/api/books", requireAuth, async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { owner: req.user.id };
    const books = await Book.find(filter).sort({ createdAt: -1 });
    res.json(books);
  } catch (err) {
    next(err);
  }
});

app.post("/api/books", requireAuth, async (req, res, next) => {
  try {
    const title = String(req.body?.title || "").trim();
    const author = String(req.body?.author || "").trim();
    if (!title || !author) return res.status(400).json({ error: "Title and author required" });
    const book = await Book.create({
      title,
      author,
      status: req.body?.status || "want",
      owner: req.user.id,
    });
    res.status(201).json(book);
  } catch (err) {
    next(err);
  }
});

app.delete("/api/books/:id", requireAuth, async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });
    if (book.owner.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    await book.deleteOne();
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

app.get("/api/admin/books", requireAuth, requireRole("admin"), async (_req, res, next) => {
  try {
    const books = await Book.find().populate("owner", "email role");
    res.json(books);
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const port = Number(process.env.PORT || 3000);
await mongoose.connect(process.env.MONGODB_URI);
app.listen(port, () => console.log(`Server listening on :${port}`));