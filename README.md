# Reading List — Assignment 11 (Auth, Ownership & RBAC)

Migrated from the Assignment 10 baseline in `lab11` using ES modules, Node `--env-file=.env`, MongoDB Atlas, and no `dotenv`, `express.Router`, `nodemon`, or schema-validation libraries.

## Middleware Order

| Order | Layer / Middleware | Purpose |
| --- | --- | --- |
| 1 | `express.json()` | Parses incoming JSON request bodies |
| 2 | Request logger | Logs HTTP method and path |
| 3 | `/api/health` & auth routes | Public register/login and health check |
| 4 | `requireAuth` | Validates Bearer JWT (`401` if missing/invalid/expired) and loads `req.user` |
| 5 | `requireRole("admin")` | Enforces RBAC (`403` if non-admin) on admin routes |
| 6 | Ownership check | Verifies `book.owner === req.user.id` or `role === "admin"` (`403` otherwise) |
| 7 | Error handler | Catches unhandled errors and returns `500` JSON |

## Environment & MongoDB Atlas Setup

1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` (Atlas connection string, no `< >` brackets), `JWT_SECRET` (32+ chars), `JWT_EXPIRES_IN`, `SEED_PASSWORD`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
2. Copy `client/.env.example` to `client/.env` and set `VITE_API_URL=http://localhost:3000`.
3. Run `npm run seed` in `server/` (with `--env-file=.env`) before starting the API.

## Verification Notes (`curl` & Auth Checks)

- **Unauthenticated access (`401`):** `curl -i http://localhost:3000/api/books`
- **Register / Login:** `curl -i -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"reader@example.com\",\"password\":\"ChangeMe123!\"}"`
- **Authenticated read:** `curl -i http://localhost:3000/api/books -H "Authorization: Bearer <TOKEN>"`
- **RBAC check (`403` for standard user):** `curl -i http://localhost:3000/api/admin/books -H "Authorization: Bearer <USER_TOKEN>"`
- **Ownership check (`403` on another user's book):** `curl -i -X DELETE http://localhost:3000/api/books/<OTHER_BOOK_ID> -H "Authorization: Bearer <USER_TOKEN>"`