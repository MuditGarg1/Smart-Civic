# Security, Testing, and Operations: Senior Interview Questions

## 1. Find the highest-risk authorization bug you would test first.

**Situation:** The frontend contains role-based navigation, but a browser can call APIs directly.

**Task:** Prove that data access is enforced server-side.

**Action:** Build a matrix for citizen, officer, department admin, and super admin; attempt ID substitution, cross-department reads, unauthorized status transitions, and public endpoint PII exposure. Assert both positive and negative cases in integration tests.

**Result:** Authorization is verified as a backend property rather than inferred from hidden menu items.

## 2. How would you secure the upload path?

**Situation:** Multer accepts user-provided images and `/uploads` is publicly served.

**Task:** Prevent malware, storage abuse, and unauthorized evidence access.

**Action:** Enforce byte and count limits, verify magic bytes rather than trusting MIME, generate random object keys, scan content, store outside the app filesystem, use signed URLs, and authorize every download.

**Result:** Evidence is handled as untrusted content and disk exhaustion is controlled.

## 3. What would you do after a Gemini key appears in logs?

**Situation:** A secret may be compromised and logs may be retained by multiple systems.

**Task:** Contain and investigate quickly.

**Action:** Revoke/rotate the key, search and restrict log access, identify exposure window, inspect provider usage, remove secret-bearing logs, and add secret scanning plus redaction tests to CI.

**Result:** The credential is invalidated and the process becomes less likely to repeat the incident.

## 4. How would you test the escalation worker?

**Situation:** Escalation changes public status and may notify several roles.

**Task:** Test time-dependent behavior deterministically.

**Action:** Inject a clock, create fixtures at each SLA boundary, run the worker twice, simulate a crash between update and notification, and assert idempotent state plus retryable delivery.

**Result:** Tests cover boundary timing, duplicate execution, and partial failure without waiting in real time.

## 5. What security properties should the public map endpoint have?

**Situation:** The map is intentionally public or broadly visible.

**Task:** Provide civic transparency without leaking private data.

**Action:** Use an explicit projection, omit contact/identity/internal notes, rate-limit and cache the endpoint, validate filters, and test injection and excessive-range queries.

**Result:** Public usefulness is preserved while sensitive complaint fields remain private.

## 6. How would you design observability for an AI failure?

**Situation:** A request can fail in the route, database, embedding model, vector store, or Gemini provider.

**Task:** Make failures diagnosable without logging PII.

**Action:** Propagate a request ID, log stage and error class, record latency/model/version/corpus version, hash or redact input, and emit metrics for fallback, timeout, invalid output, and circuit-breaker state.

**Result:** Operators can isolate the failing dependency without collecting raw citizen content.

## 7. How would you review the current rate limiter?

**Situation:** A single `/api/` limit treats login, map reads, complaint writes, and AI chat alike.

**Task:** Match protection to abuse and cost.

**Action:** Add route-specific and identity-aware limits, stricter login/AI/upload policies, bounded request bodies, and clear `Retry-After` responses. Use a shared store when running multiple replicas.

**Result:** Expensive or sensitive operations get stronger protection without unnecessarily throttling normal reads.

## 8. What would your CI quality gate contain?

**Situation:** The repository has frontend build/lint scripts and a lightweight API check.

**Task:** Prevent regressions before deployment.

**Action:** Add dependency and secret scans, lint/build, unit tests, Mongo integration tests, authorization matrix, API contract tests, upload tests, AI mocked-provider tests, and migration/index checks.

**Result:** The pipeline tests both code correctness and operational boundaries.

## 9. How would you handle a database outage during complaint submission?

**Situation:** The citizen submits a report while MongoDB is unavailable.

**Task:** Avoid false success and preserve a recoverable experience.

**Action:** Return a clear retryable error with a request ID, do not emit success sockets, let the client retain a draft/idempotency key, and alert on dependency health. Never claim a complaint ID before durable commit.

**Result:** Users receive truthful state and can retry safely after recovery.

## 10. What is your rollback strategy for a schema change?

**Situation:** A new workflow field may be deployed before all clients are upgraded.

**Task:** Roll back application code without corrupting data.

**Action:** Use additive migrations, backward-compatible readers, feature flags, reversible indexes, backups tested in staging, and a release artifact that supports the previous schema.

**Result:** Rollback remains possible without destructive data edits.
