# NutzyCraft

Sri Lanka's freelance marketplace & managed agency platform connecting clients with verified freelancers.

- **Production Frontend:** https://nutzycraft.com (Vercel)
- **Production Backend:** `nutzycraft-backend` (Heroku)

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** (`Frontend/`) | React 18, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, TanStack Query v5, `@clerk/clerk-react`, `@stomp/stompjs` + `sockjs-client`, Lucide Icons |
| **Backend** (`backend/`) | Spring Boot 3.4.5, Java 17, Spring Security (OAuth2 JWT Resource Server), Spring Data JPA (Hibernate `ddl-auto=update`), Spring Data MongoDB, Spring WebSocket/STOMP, Actuator |
| **Databases** | PostgreSQL (Neon) for core relational data; MongoDB for real-time chat messages (UTC `Instant` timestamps) |
| **Storage & Services** | Neon S3-compatible object storage (public `media` + private `sensitive-docs` buckets), Clerk Auth, Resend email API, Contentful CMS |
| **CI/CD** | Vercel (auto-deploy frontend), GitHub Actions → Heroku (auto-deploy backend) |

---

## Key Features

### Roles & Workflows
- **Clients:** Post jobs, review proposals, hire freelancers, track project timelines & milestones, share private files (presigned S3 URLs), message freelancers in real time, mark final delivery/projects completed, and leave reviews.
- **Freelancers:** Complete KYC identity verification (admin approval required before browsing/applying to jobs or appearing publicly), manage profile & portfolio showcase, submit proposals, manage active contracts, save payout bank details, and request manual bank-transfer payouts.
- **Admins:** View platform telemetry, manage users (ban/unban enforced on every request via `ActiveUserFilter`, soft-delete restore/purge), approve/reject KYC submissions, track jobs, manage finances (confirm inbound bank transfers, settle outbound payouts, export CSV), resolve disputes & support tickets, and configure system settings (including platform fee %).

### Payment Flow (Manual Bank Transfers)
1. Client completes a project → creates a `PENDING` `INBOUND_BANK_TRANSFER` record (no payout queued yet).
2. Admin verifies receipt of the client's bank transfer in the Admin Finance dashboard → transitions it to `RECEIVED` and automatically queues an `OUTBOUND_MANUAL` subcontractor payout (minus platform fee %).
3. Freelancer can request payout (`PENDING` → `PROCESSING`), and admin marks the transfer `SETTLED` once paid.

---

## Project Structure

```text
.
├── .github/workflows/
│   └── deploy-backend.yml     # Runs tests & deploys backend/ subtree to Heroku
├── Frontend/                  # React + Vite + TypeScript SPA
│   ├── src/
│   │   ├── components/        # Layout, auth guards, shared widgets (JobTracker, MessagesView, etc.)
│   │   ├── context/           # Auth, Notify, Presence, Theme contexts
│   │   ├── lib/               # API helper, config (auto-detects localhost vs prod), image compression
│   │   ├── pages/             # Public, auth, client, freelancer, and admin pages
│   │   └── types/             # Shared TypeScript API types
│   ├── tsconfig.json
│   └── vercel.json            # SPA rewrites + security & CSP headers
├── backend/                   # Spring Boot 3.4.5 REST + WebSocket API
│   ├── src/main/java/com/nutzycraft/backend/
│   │   ├── config/            # Security, CORS, WebSocket, S3, Resend configs
│   │   ├── controller/        # REST controllers
│   │   ├── dto/               # Request/response DTOs
│   │   ├── entity/            # JPA entities & MongoDB documents
│   │   ├── exception/         # GlobalExceptionHandler
│   │   ├── repository/        # Spring Data repositories
│   │   ├── security/          # CurrentUser & ActiveUserFilter
│   │   └── service/           # Business logic (Admin, Auth, Chat, Payment, S3, Email, etc.)
│   ├── src/main/resources/
│   │   └── application.properties
│   ├── src/test/java/         # Unit tests (41 tests)
│   ├── Dockerfile
│   └── pom.xml
└── ISSUES_AND_WORKFLOW_AUDIT.md
```

---

## Local Development Setup

### Prerequisites
- Java 17+ & Maven 3.9+
- Node.js 18+ & npm
- Access to the `dotenvx` key for decrypting `backend/.env`

### 1. Backend Environment Setup (`dotenvx`)
`backend/.env` is encrypted with `dotenvx`. Whenever `backend/.env` is updated (or pulled from git), re-run the decrypt command from `backend/`:

- **Windows (PowerShell 5.1):** use `cmd /c` so `.env.local` is written as UTF-8 (bare `>` in PowerShell 5.1 writes UTF-16 LE, which Spring Boot cannot parse):
  ```powershell
  cd backend
  cmd /c "npx dotenvx decrypt --stdout > .env.local"
  ```
- **macOS / Linux / Git Bash:**
  ```bash
  cd backend
  npx dotenvx decrypt --stdout > .env.local
  ```

> **Note:** Spring Boot (`application.properties`) and VS Code's Spring Boot Dashboard load only `backend/.env.local`, not the encrypted `backend/.env`. Keep `backend/.env.local` untracked (in `.gitignore`).

### 2. Run the Backend
```bash
cd backend
mvn spring-boot:run
```
Runs on `http://localhost:8080` by default.

### 3. Run the Frontend
```bash
cd Frontend
npm install
npm run dev
```
Runs on `http://localhost:5173`. `Frontend/src/lib/config.ts` automatically targets `http://localhost:8080` when accessed from `localhost` or `127.0.0.1`, and the Heroku backend in production.

---

## Backend Environment Variables

Configured via `backend/.env.local` locally and Heroku Config Vars in production (see `backend/src/main/resources/application.properties`):

- **Database:** `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `MONGODB_URI`
- **Auth & Admin:** `CLERK_JWKS_URL`, `CLERK_ISSUER_URL`, `CLERK_WEBHOOK_SECRET`, `ADMIN_EMAIL`
- **Object Storage (Neon S3):** `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_PUBLIC_BUCKET`, `S3_PRIVATE_BUCKET`
- **Email & CMS:** `RESEND_API_KEY`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `CONTENTFUL_SPACE_ID`, `CONTENTFUL_ACCESS_TOKEN`
- **App URLs:** `PORT`, `APP_URL`, `FRONTEND_URL`

---

## Testing & Verification

### Backend
```bash
cd backend
mvn test
```
Runs all **41 unit tests** covering KYC, portfolio, job completion/views, bank-transfer confirmation, role-based milestone rules, `ActiveUserFilter`, admin pagination, chat MongoDB aggregation, auth, and exception handling.

### Frontend
```bash
cd Frontend
npm run typecheck
npm run build
```

---

## Deployment

### Frontend (Vercel)
- Auto-deploys on push to `main` from `Frontend/`.
- Security headers (including `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`) are configured in `Frontend/vercel.json`.

### Backend (Heroku via GitHub Actions)
- Pushing changes under `backend/**` to `main` triggers `.github/workflows/deploy-backend.yml`, which:
  1. Sets up Java 17 (Temurin) and runs `mvn -B test`.
  2. Splits and pushes the `backend/` subtree to `nutzycraft-backend` on Heroku using the `HEROKU_API_KEY` GitHub Actions repository secret.
- Also supports manual runs via **workflow_dispatch** in GitHub Actions.
- **Manual fallback (from repo root):**
  ```powershell
  heroku login
  git -c credential.helper= subtree push --prefix backend heroku main
  ```
- Health check endpoint: `/actuator/health` (returns `{"status":"UP"}`; `MailHealthIndicator` is disabled so transient SMTP issues do not mark the app down).
