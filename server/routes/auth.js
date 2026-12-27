import { register, login, me } from "../controllers/authController.js";
import { requireAuth } from "../middleware/requireAuth.js";

export function registerAuthRoutes(app) {
  app.post("/api/auth/register", register);
  app.post("/api/auth/login", login);
  app.get("/api/auth/me", requireAuth, me);
}