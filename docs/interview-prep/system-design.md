# System Design: Senior Interview Questions

## 1. Design complaint submission for unreliable mobile networks.

**Situation:** Citizens may upload images from unstable connections and retry after timeouts.

**Task:** Avoid duplicate cases while keeping the UI responsive.

**Action:** Create a client-generated idempotency key, upload evidence separately with resumable/object storage support, validate a small metadata request, commit the complaint once, and process AI asynchronously. Return a durable status endpoint.

**Result:** A retryable workflow avoids duplicate complaints and does not make the citizen wait for Gemini.

## 2. Design SLA escalation with exactly-once business effect.

**Situation:** A cron task can overlap, crash, or run on multiple replicas.

**Task:** Escalate overdue work once and notify the correct audience.

**Action:** Query due records, claim them with a conditional update/lease, write an escalation event with a unique key, update status transactionally, and enqueue notification delivery. Retry delivery independently.

**Result:** At-least-once execution produces an effectively once-only escalation outcome.

## 3. How would you design duplicate detection without blocking submission?

**Situation:** Similarity search requires embedding work and may be unavailable.

**Task:** Help citizens avoid duplicates without turning the core workflow into an AI dependency.

**Action:** Accept the complaint, enqueue embedding/search, show candidate duplicates when ready, and let the citizen support an existing complaint. Use geography/status/category filters before presenting candidates.

**Result:** Submission remains reliable and duplicate reduction becomes an assisted decision.

## 4. How would you design authorization for four roles?

**Situation:** Citizens, officers, department admins, and super admins have overlapping but different permissions.

**Task:** Prevent role logic from becoming scattered conditionals.

**Action:** Define permissions separately from UI roles, resolve resource context in a policy service, and apply ownership/department checks in query construction. Test a permission matrix.

**Result:** Adding a role or permission does not require copying checks across every controller.

## 5. How would you handle realtime ordering?

**Situation:** Status changes and notifications can arrive out of order over reconnects.

**Task:** Keep the UI from showing an older state after a newer state.

**Action:** Attach a monotonic event sequence/version to complaint updates. The client applies only newer versions and refetches on a gap.

**Result:** Network ordering no longer corrupts the displayed complaint timeline.

## 6. Design a map query that remains fast as data grows.

**Situation:** The current UI filters a fetched collection in the browser.

**Task:** Move scalable filtering to the backend without breaking the UX.

**Action:** Accept viewport, status, department, and date parameters; use a `2dsphere` index; return a compact projection; cluster at low zoom; cache short-lived public results.

**Result:** Work scales with the visible area and filter selectivity rather than the total complaint count.

## 7. What is your approach to multi-region disaster recovery?

**Situation:** Civic reporting is an availability-sensitive public service.

**Task:** Define recovery objectives before choosing infrastructure.

**Action:** Set RPO/RTO with stakeholders, use managed MongoDB replication/backups, replicate object storage and vector artifacts, externalize queues/cache, and test restore/failover regularly.

**Result:** Recovery is an exercised process rather than an assumption based on having backups.

## 8. How would you control AI cost under a traffic spike?

**Situation:** Chat and classification can create unpredictable external API usage.

**Task:** Preserve core service and budget.

**Action:** Apply per-user and global quotas, cache normalized requests, debounce chat, batch embeddings, prioritize critical classifications, enforce token/output limits, and fall back to rules/manual routing.

**Result:** AI spend and latency remain bounded while complaint submission continues.

## 9. How would you make notification delivery reliable?

**Situation:** Socket.IO is fast but not durable, and email/SMS providers fail intermittently.

**Task:** Guarantee user-visible notification history.

**Action:** Persist a notification/outbox record, deliver through retryable workers, use provider message IDs for idempotency, and reconcile undelivered items. Socket.IO is an optimization for online users.

**Result:** Users can recover missed events and operators can inspect delivery state.

## 10. What load test would you run before launch?

**Situation:** The main risks are map reads, complaint writes, auth, sockets, and AI fan-out.

**Task:** Find capacity limits and failure behavior.

**Action:** Model realistic mixes, ramp users, test p95/p99 latency, observe MongoDB connections and event-loop delay, disable Gemini to test fallback, and run reconnect storms for Socket.IO.

**Result:** Capacity planning includes graceful degradation, not only a happy-path requests-per-second number.
