# NutzyCraft Website — Codebase & Workflow Audit

**Audit Date:** 2026-12-09  
**Scope:** `backend/` (Spring Boot 3.1.5 / Java 17 / PostgreSQL + MongoDB) and `Frontend/` (Static HTML/CSS/JS + Clerk JS SDK)

---

## Executive Summary

The application has a working core shell (Clerk authentication, job/proposal creation, file sharing, messaging, and admin tables), but several **critical security gaps**, **broken end-to-end workflows** (notably the PayHere payment & subcontractor payout pipeline), and **data/configuration inconsistencies** prevent it from being production-ready. There is also no automated test suite (`backend/src/test` does not exist).

### Priority Snapshot

| Severity | Count | Highlights |
| --- | --- | --- |
| **Critical** | 5 | PayHere notify endpoint blocked (`401`) & amount tampering; freelancer can self-complete jobs & queue payouts; bank details leaked on freelancer endpoints; stored XSS in chat & job views; broken PayHere checkout form (`"false"` truthy bug + missing `clerk-auth.js`) |
| **High** | 9 | IDOR on proposals, milestones & shared files; mass assignment on `Job`; `GlobalExceptionHandler` turning `401`/`403` into `400`; `payment.html` orphaned from UI; missing bank-details UI/API; broken admin CSV export; unauthenticated upload gaps |
| **Medium** | 12 | `WebSocketConfig` missing local origins; `SecurityConfig` non-existent `/search/**` routes; broken `/admin-login` link & dead `PageController` routes; mock dashboard metrics; broken email templates; `UserDeletionService` FK risks; Flyway/SchemaFixer drift |
| **Low** | 7 | EOL Spring Boot `3.1.5` & unused `stripe-java`; `Dockerfile` running as root; `MailHealthIndicator` causing `503` on `/actuator/health`; `@clerk/clerk-js@latest` without SRI; missing CSP headers; malformed HTML & currency label mismatches |

---

## 1. Critical & High Security Issues

### 1.1 PayHere Webhook Blocked (`401`) & Payment Tampering
- **Severity:** Critical
- **Files:**
  - `backend/src/main/java/com/nutzycraft/backend/config/SecurityConfig.java` (lines 58–82)
  - `backend/src/main/java/com/nutzycraft/backend/controller/PaymentController.java` (lines 48–124)
  - `backend/src/main/java/com/nutzycraft/backend/service/PayHereService.java` (lines 31–97)
  - `backend/src/main/resources/application.properties` (lines 93–94)
- **Issues:**
  1. `/api/payment/payhere/notify` is not in `SecurityConfig`'s `permitAll()` rules, so `/api/**` requires a Clerk JWT. PayHere's server-to-server webhook has no Clerk token and is rejected with `401 Unauthorized`.
  2. `POST /api/payment/payhere/initiate` trusts client-supplied `amount` and `milestoneId` directly without verifying job/milestone ownership or reading the true milestone amount from the database.
  3. `PayHereService.verifyNotification()` hashes the incoming `merchantIdReceived` parameter instead of asserting `merchantIdReceived.equals(merchantId)`, and never verifies `payhere_amount` or `payhere_currency` against the expected order/milestone amount.
  4. `payhere.merchant.id` and `payhere.merchant.secret` default to `"TEST_MERCHANT_ID"` and `"TEST_MERCHANT_SECRET"`, allowing forged `md5sig` notifications if production env vars are unset.
- **Fix:**
  - Permit `POST /api/payment/payhere/notify` in `SecurityConfig`.
  - Look up `Milestone` server-side in `initiatePayment()`, verify the caller is the job's `CLIENT`, and derive `amount` from the DB record.
  - In `verifyNotification()`, validate `merchant_id` matches the configured merchant ID, require non-default secrets in production, and verify `payhere_amount`/`payhere_currency` match the milestone before recording payment.

### 1.2 Freelancer Can Self-Complete a Job & Queue a Payout
- **Severity:** Critical
- **Files:**
  - `backend/src/main/java/com/nutzycraft/backend/controller/JobController.java` (lines 99–114)
  - `backend/src/main/java/com/nutzycraft/backend/service/PaymentService.java` (lines 45–105)
- **Issue:** `POST /api/jobs/{id}/complete` uses `requireJobParticipant(job)`, allowing **either** the client or the assigned freelancer to invoke `paymentService.completeJob(id)`. `completeJob()` records an `INBOUND_PAYHERE` (`RECEIVED`) transaction and queues an `OUTBOUND_MANUAL` (`PENDING`) payout to the freelancer without checking caller role or verifying that PayHere payment was actually received.
- **Fix:** Restrict `POST /api/jobs/{id}/complete` to the job's `CLIENT` (or `ADMIN`), and only queue `OUTBOUND_MANUAL` payouts after verified payment/milestone approval.

### 1.3 Freelancer Bank Details & User PII Exposed on API Responses
- **Severity:** Critical
- **Files:**
  - `backend/src/main/java/com/nutzycraft/backend/entity/Freelancer.java` (lines 16–56)
  - `backend/src/main/java/com/nutzycraft/backend/controller/FreelancerController.java` (lines 20–44)
  - `backend/src/main/java/com/nutzycraft/backend/controller/ClientController.java` (lines 47–57)
  - `backend/src/main/java/com/nutzycraft/backend/entity/User.java` (lines 19–25)
- **Issue:** `FreelancerController` (`GET /api/freelancers`, `/{id}`, `/user/{userId}`) returns raw `Freelancer` JPA entities, exposing `bankName`, `bankBranchCode`, `bankAccountName`, `bankAccountNumber`, and nested `User` fields (`email`, `providerId`) to any authenticated user—contradicting the comment in `Freelancer.java` (`"Never exposed to clients"`). `ClientController` similarly exposes raw `Client` entities (`billingAddress`, `contactPerson`, `User.email`, `User.providerId`).
- **Fix:** Return dedicated public DTOs (e.g., `FreelancerDTO`, `ClientPublicDTO`) that omit bank details, billing addresses, emails, and `providerId`. Mark `User.providerId` and bank fields with `@JsonIgnore` on entity classes.

### 1.4 Stored XSS Across Chat, Proposals, Milestones & Profiles
- **Severity:** Critical
- **Files:**
  - `Frontend/messages.html` (lines 211–243, 324–347)
  - `Frontend/client-messages.html` (lines 207–236, 315–328)
  - `Frontend/client-job-proposals.html` (lines 125–170, 190)
  - `Frontend/client-track-job.html` (lines 543–566, 897–920)
  - `Frontend/freelancer-track-job.html` (lines 542–566, 896–919)
  - `Frontend/find-jobs.html` (lines 169–200)
  - `Frontend/find-freelancer.html` (lines 154–197)
  - `Frontend/freelancer-profile.html` (lines 159–178)
  - `Frontend/freelancer-my-profile.html` (lines 274–341)
  - `Frontend/client-my-profile.html` (lines 258–281)
- **Issue:** User-controlled strings (`msg.content`, `c.lastMessage`, `c.name`, `job.title`, `job.description`, `m.title`, `m.description`, `p.coverLetter`, `freelancer.bio`, `skills`, etc.) are interpolated directly into `innerHTML` without HTML escaping. Any user can execute arbitrary JS in another user's session (including reading `NeonAuth.getStoredToken()`). `client-job-proposals.html` line 157 and `client-my-profile.html` line 281 also render unvalidated `href` URLs (`javascript:` URI risk).
- **Fix:** Escape all dynamic text before `innerHTML` (or build DOM nodes using `textContent`), and validate external `href` URLs begin with `https://` or `http://`.

### 1.5 IDOR on Proposals, Milestones & Shared Files + CORS Wildcard
- **Severity:** High
- **Files:**
  - `backend/src/main/java/com/nutzycraft/backend/controller/ProposalController.java` (lines 43–52)
  - `backend/src/main/java/com/nutzycraft/backend/controller/MilestoneController.java` (lines 29–32, 71–78)
  - `backend/src/main/java/com/nutzycraft/backend/controller/SharedFileController.java` (lines 25, 53–70)
- **Issues:**
  1. `GET /api/proposals/job/{jobId}` and `GET /api/proposals/{id}` perform no ownership check—any authenticated user can read competitors' bids and cover letters.
  2. `GET /api/milestones/job/{jobId}` performs no `requireJobParticipant` check. `PUT /api/milestones/{id}/status` accepts any arbitrary `status` string from either participant without role or state-transition validation.
  3. `GET /api/shared-files/job/{jobId}` performs no `requireJobParticipant(job)` check, exposing private job file download URLs; `SharedFileController` also has `@CrossOrigin(origins = "*")`, bypassing the strict origin list in `CorsConfig`.
- **Fix:** Enforce job client/participant checks on all three `GET` endpoints, validate allowed milestone status transitions by role, and remove `@CrossOrigin(origins = "*")` from `SharedFileController`.

### 1.6 Mass Assignment on Job Creation & Unvalidated File Upload
- **Severity:** High
- **Files:**
  - `backend/src/main/java/com/nutzycraft/backend/controller/JobController.java` (lines 80–94)
  - `backend/src/main/java/com/nutzycraft/backend/controller/FileUploadController.java` (lines 18–26)
  - `backend/src/main/java/com/nutzycraft/backend/service/FileUploadService.java` (lines 18–29)
- **Issues:**
  1. `POST /api/jobs` binds the raw `Job` JPA entity directly from `@RequestBody`, letting clients pre-set `status = "COMPLETED"`, `freelancer`, `currentStep`, or reviews on creation.
  2. `POST /api/upload` performs no empty-file, MIME/extension, or size validation before calling `cloudinary.uploader().upload(...)` with `ObjectUtils.emptyMap()`.
- **Fix:** Accept a dedicated `CreateJobRequest` DTO in `JobController` and enforce allowlisted file types/sizes in `FileUploadController` (matching `SharedFileController`).

### 1.7 `GlobalExceptionHandler` Masks `401`/`403` Responses & Can Throw `NPE`
- **Severity:** High
- **File:** `backend/src/main/java/com/nutzycraft/backend/exception/GlobalExceptionHandler.java` (lines 11–20)
- **Issue:** `@ExceptionHandler(RuntimeException.class)` catches `ResponseStatusException` (since it extends `RuntimeException`) and converts `401 UNAUTHORIZED` / `403 FORBIDDEN` responses from `CurrentUser` and controllers into `400 Bad Request`. Calling `Map.of("error", e.getMessage())` also throws `NullPointerException` whenever `e.getMessage()` is `null`.
- **Fix:** Add a dedicated `@ExceptionHandler(ResponseStatusException.class)` preserving `e.getStatusCode()`, and handle null messages safely.

---

## 2. Broken & Incomplete Workflows

### 2.1 PayHere Checkout & Subcontractor Payout Pipeline Is Disconnected
- **Severity:** Critical
- **Files:**
  - `Frontend/payment.html` (lines 1–20, 219–236, 281–314)
  - `Frontend/client-track-job.html` (entire file)
  - `backend/src/main/java/com/nutzycraft/backend/service/PayHereService.java` (lines 73–76)
  - `backend/src/main/java/com/nutzycraft/backend/service/PaymentService.java` (lines 45–123)
  - `backend/src/main/java/com/nutzycraft/backend/controller/PaymentController.java` (lines 75–124)
- **Issues:**
  1. **Unreachable checkout page:** No HTML or JS file in `Frontend/` links to `payment.html`, and no page ever calls `POST /api/jobs/{id}/complete`. Clients currently complete jobs only via `PUT /api/jobs/{id}/step?step=4`, which never triggers payment or queues a freelancer payout.
  2. **Missing auth on `payment.html`:** `payment.html` omits `clerk-auth.js` and `dashboard-guard.js`, so `fetch('/api/payment/payhere/initiate')` sends no `Authorization` header and fails with `401`.
  3. **Sandbox always submits to live PayHere:** `PayHereSe
  rvice.generateCheckoutParams()` returns `"live": String.valueOf(live)` (the string `"false"`). In `payment.html:310`, `if (data.live)` evaluates `"false"` as **truthy** and switches the form action to `https://www.payhere.lk/pay/checkout` even in sandbox mode.
  4. **Missing webhook correlation fields:** `payment.html` does not include `custom_1` (`milestoneId`) or `custom_2` (`clientEmail`) in `#payhere-form`, even though `PaymentController.payHereNotify()` expects both.
  5. **Broken redirect URLs:** `PayHereService` sets `returnUrl` and `cancelUrl` to `appUrl + "/client-track-job.html..."` (`appUrl` is the backend API host, not the Vercel frontend origin).
  6. **Incomplete accounting in `recordInboundPayment`:** `payHereNotify` only saves `INBOUND_PAYHERE`; it never updates the milestone status or queues an `OUTBOUND_MANUAL` payout. Meanwhile `completeJob()` writes another `INBOUND_PAYHERE` row for `job.getBudget()`, risking double-counted inbound revenue.

### 2.2 Subcontractor Bank Account Details Cannot Be Saved
- **Severity:** High
- **Files:**
  - `Frontend/earnings.html` (line 236)
  - `Frontend/settings.html` (no bank fields present)
  - `backend/src/main/java/com/nutzycraft/backend/controller/FreelancerController.java` (lines 52–83)
  - `backend/src/main/java/com/nutzycraft/backend/service/AdminService.java` (lines 258–266)
- **Issue:** `earnings.html` tells freelancers to save their bank details in `settings.html`, and `AdminService.getPendingPayouts()` reads `bankName`, `bankBranchCode`, `bankAccountName`, and `bankAccountNumber` from `Freelancer`. However, `settings.html` has no bank detail inputs and `FreelancerController.updateMyProfile()` does not update those fields, so admin payouts always display `"Not Provided"`.

### 2.3 Auth, Routing & WebSocket Mismatches
- **Severity:** Medium–High
- **Files:**
  - `backend/src/main/java/com/nutzycraft/backend/config/SecurityConfig.java` (lines 39, 69–70)
  - `backend/src/main/java/com/nutzycraft/backend/security/CurrentUser.java` (line 29)
  - `backend/src/main/java/com/nutzycraft/backend/controller/AuthController.java` (lines 40–46)
  - `backend/src/main/java/com/nutzycraft/backend/config/WebSocketConfig.java` (lines 33–41)
  - `Frontend/index.html` (line 334)
  - `backend/src/main/java/com/nutzycraft/backend/controller/PageController.java` (lines 59–92)
  - `Frontend/config.js` (lines 5–19) & `Frontend/script.js` (line 236)
- **Issues:**
  1. **Unreachable public search routes:** `SecurityConfig` permits `/api/jobs/search/**` and `/api/freelancers/search/**`, which do not exist; actual endpoints are `GET /api/jobs` and `GET /api/freelancers`.
  2. **JWT claim inconsistency:** `AuthController` checks `"email"`, `"email_address"`, and `"primary_email"`, while `CurrentUser.email()` and `SecurityConfig` only read `"email"`. If a Clerk token uses one of the fallback claims, `/api/auth/sync` succeeds while all subsequent endpoints return `401`.
  3. **WebSocket CORS mismatch:** `WebSocketConfig.registerStompEndpoints()` omits `http://localhost:5500`, `http://127.0.0.1:5500`, `http://localhost:5173`, and `http://127.0.0.1:5173` (which are allowed in `CorsConfig`), blocking SockJS/STOMP presence & chat on those local origins.
  4. **Broken links & dead routes:** `index.html:334` links to `/admin-login`, which does not exist in `Frontend/`. `PageController.java` also forwards to 6 missing HTML pages (`register-freelancer.html`, `verify-email.html`, `forgot-password.html`, `reset-password.html`, `admin-login.html`, `admin-register.html`).
  5. **Manual local/prod toggle:** `Frontend/config.js` relies on manually editing `USE_LOCAL_BACKEND` (currently set locally to `true` targeting `http://localhost:8081`) rather than auto-detecting `window.location.hostname`; `script.js:236` also hardcodes fallback `http://localhost:8080`.

### 2.4 Stubbed, Broken, or Incomplete Admin & Dashboard Features
- **Severity:** High–Medium
- **Files:**
  - `Frontend/admin-finance.js` (lines 13–17)
  - `Frontend/admin-users.js` (lines 45, 53–77)
  - `backend/src/main/java/com/nutzycraft/backend/service/AdminService.java` (lines 59, 93–118)
  - `backend/src/main/java/com/nutzycraft/backend/controller/DashboardController.java` (lines 47–48, 86, 109)
  - `Frontend/verify-identity.html` (lines 154–158)
  - `backend/src/main/java/com/nutzycraft/backend/service/EmailNotificationService.java` (lines 53–68)
- **Issues:**
  1. **Admin CSV export fails auth:** `admin-finance.js` uses `window.location.href = "${API_CONFIG.BASE_URL}/api/admin/finance/export"`, which bypasses `clerk-auth.js`'s `fetch` interceptor and sends no Bearer token (`401`).
  2. **Admin user management is a no-op:** `AdminService.updateUserStatus()` loads and saves the user without changing any field (`Ban`/`Unban` does nothing); `convertToUserDTO()` hardcodes `joinedAt = LocalDateTime.now()` and `active = true`; the `"Edit"` button in `admin-users.js` has no click handler.
  3. **Mock/stubbed metrics:** `AdminService.getDashboardStats()` hardcodes `openDisputes = 0`. `DashboardController` computes `jobViews = jobs.size() * 10L`, `totalSpent = totalHires * 500.0`, `totalEarnings = completedJobsVal * 500.0`, and `rating = 0.0` instead of querying real totals.
  4. **Fake KYC page:** `verify-identity.html` displays a success alert without uploading files or calling any API, and lacks `config.js` and `clerk-auth.js`.
  5. **Incomplete email templates:** `EmailNotificationService.generateHtmlForTemplate()` only handles `account-creation-freelancer` and `account-creation-clients`. All proposal and chat email notifications (`freelancer-give-proposal`, `client-accept-proposal`, `msg-from-*`) fall back to `"Hello User, this is a notification from NutzyCraft."` and inject raw variables into HTML without escaping.

---

## 3. Backend Reliability, Data Integrity & DevOps Issues

### 3.1 `UserDeletionService` Foreign-Key Violation Risk
- **Severity:** Medium
- **File:** `backend/src/main/java/com/nutzycraft/backend/service/UserDeletionService.java` (lines 152–233)
- **Issue:** `deleteClientData()` deletes `Proposal` and `Job` records, but does **not** clean up `SharedFile`, `Transaction`, or `Dispute` records referencing those jobs/users (and `deleteFreelancerData()` does not clear `Transaction` or `Dispute` references), risking FK constraint errors during permanent account deletion.

### 3.2 Schema Management Conflicts & Invalid Migration SQL
- **Severity:** Medium
- **Files:**
  - `backend/pom.xml` (lines 88–90)
  - `backend/src/main/resources/application.properties` (lines 5, 43)
  - `backend/src/main/java/com/nutzycraft/backend/config/SchemaFixer.java` (lines 9–36)
  - `backend/src/main/resources/db/migration/V1__Add_Performance_Indexes.sql` (line 7)
- **Issues:**
  1. `flyway-core` is included, `spring.flyway.enabled=false` is set, `ddl-auto=update` is active, and `SchemaFixer` executes raw `ALTER TABLE` statements on every startup.
  2. `V1__Add_Performance_Indexes.sql` defines `idx_proposals_freelancer_email ON proposals(freelancer_email)`, but `Proposal.java` maps `freelancer_id` (no `freelancer_email` column exists), so enabling Flyway would fail.

### 3.3 Inconsistent Platform Fee Defaults & Unbounded/N+1 Queries
- **Severity:** Medium
- **Files:**
  - `backend/src/main/java/com/nutzycraft/backend/service/PaymentService.java` (line 65)
  - `backend/src/main/java/com/nutzycraft/backend/service/AdminService.java` (lines 81–91, 144, 158–173, 258–278)
  - `backend/src/main/java/com/nutzycraft/backend/service/ChatService.java` (lines 185–223)
- **Issues:**
  1. `PaymentService` defaults `platform_fee` to `"3"`, while `AdminService.getSystemSettings()` defaults it to `"10"`.
  2. `AdminService` calls unpaginated `findAll()` for users, jobs, transactions, disputes, and support messages, and performs an N+1 query (`freelancerRepository.findById`) inside `getPendingPayouts()`.
  3. `ChatService.getConversations()` loads the user's entire non-deleted chat history into memory and runs `userRepository.findById` per conversation partner.

### 3.4 Build, Dependencies, Health Check & Frontend Hardening
- **Severity:** Low–Medium
- **Files:**
  - `backend/pom.xml` (lines 7, 73–76)
  - `backend/Dockerfile` (lines 6–9)
  - `backend/src/main/resources/application.properties` (lines 2–3, 46–52)
  - `Frontend/clerk-auth.js` (line 30)
  - `Frontend/vercel.json`
  - `Frontend/client-track-job.html` (lines 907, 963–969)
- **Issues:**
  1. **EOL framework & dead dependency:** Spring Boot `3.1.5` is past OSS EOL; `stripe-java` and deprecated `StripeService` remain unused after the PayHere pivot.
  2. **Actuator health check failure:** `MailHealthIndicator` attempts to authenticate with `smtp.gmail.com` on `/actuator/health`; bad SMTP credentials cause `/actuator/health` to return `503 DOWN` (`{"status":"DOWN"}`), which can fail container/PaaS health probes.
  3. **Container & config hygiene:** `Dockerfile` runs as `root` (no non-root `USER`) and builds with `-DskipTests`; `application.properties` embeds fallback Neon DB host/username literals; `backend/src/test` has zero automated tests.
  4. **Frontend security & markup:** `clerk-auth.js` loads `@clerk/clerk-js@latest` without version pinning or SRI; `vercel.json` lacks security headers (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`); `client-track-job.html` has duplicate closing `</body></html>` tags and mixes `Rs` (line 553) and `$` (line 907) for milestone amounts.

---

## 4. Recommended Remediation Order

1. **Fix Auth & Payment Security First:** Permit `/api/payment/payhere/notify` with strict merchant/amount/currency validation; restrict `POST /api/jobs/{id}/complete` to `CLIENT`; fix `payment.html` (`clerk-auth.js`, `data.live === true || data.live === "true"`, `custom_1`/`custom_2`, frontend `returnUrl`/`cancelUrl`); fix `GlobalExceptionHandler` for `ResponseStatusException`.
2. **Stop Data & XSS Leaks:** Add DTOs/projections to strip `Freelancer` bank fields, `Client` billing fields, and `User.providerId`/`email`; add job participant checks on `ProposalController`, `MilestoneController`, and `SharedFileController`; sanitize all `innerHTML` rendering in chat, proposals, milestones, and profiles.
3. **Complete Disconnected Workflows:** Wire `payment.html` into `client-track-job.html` milestone approval; unify `PaymentService` inbound + payout queueing; add bank-detail form fields in `settings.html` + `FreelancerController`; fix `admin-finance.js` CSV export to use `fetch()` with auth; remove dead `/admin-login` link & stub routes or add missing pages.
4. **Harden Config & Reliability:** Align `WebSocketConfig` origins with `CorsConfig`; fix `SecurityConfig` search paths; replace mock stats in `DashboardController`/`AdminService`; resolve `EmailNotificationService` templates; reconcile Flyway migrations vs `SchemaFixer` and add backend integration tests.
