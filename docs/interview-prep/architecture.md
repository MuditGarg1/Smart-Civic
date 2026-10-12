# Architecture: Senior Interview Questions

## 1. Why use REST and Socket.IO together?

**Situation:** Complaint commands need durable request/response semantics, while status changes should appear quickly for connected users.

**Task:** Choose communication patterns that match each behavior.

**Action:** Keep REST for authenticated queries and mutations; use Socket.IO only to publish changes after persistence. Persist notifications so a disconnected client can catch up later.

**Result:** Realtime UX does not become the system of record, and clients can recover after disconnects.

## 2. What is the most dangerous boundary in this architecture?

**Situation:** The browser knows roles, IDs, filters, and routes, but it is untrusted.

**Task:** Prevent client-controlled authorization.

**Action:** Make `protect` verify identity, enforce role/department/ownership checks in backend services, use projections for public responses, and treat route guards as UX only. Add tests for horizontal and vertical privilege escalation.

**Result:** A forged request cannot access another citizen’s complaint or another department’s queue merely by changing an ID.

## 3. How would you refactor a fat controller in this codebase?

**Situation:** Complaint controllers often need validation, SLA calculation, AI classification, persistence, notification, and response formatting.

**Task:** Reduce coupling without hiding the business workflow.

**Action:** Keep HTTP parsing and response mapping in the controller. Move the use case to `complaint.service`, inject collaborators for repository, AI, clock, and notifier, and return domain results. Test the service without Express.

**Result:** Business behavior becomes testable and provider failures become explicit rather than nested in request handlers.

## 4. What happens when the process crashes after MongoDB commit but before Socket.IO emit?

**Situation:** The complaint is correct in the database, but connected clients miss the event.

**Task:** Avoid silent notification loss.

**Action:** Write an outbox event in the same transaction as the state change. A worker retries delivery; clients also fetch unread notifications on reconnect.

**Result:** Socket delivery may be delayed, but the event is not lost and duplicate delivery can be made harmless with event IDs.

## 5. How would you scale Socket.IO beyond one Node process?

**Situation:** A load balancer can send a user’s connections to different processes.

**Task:** Preserve room broadcasts and connection behavior.

**Action:** Use the Redis adapter, configure sticky sessions if transport requirements need them, authenticate sockets, cap connection rates, and make events idempotent. Monitor room/broker health.

**Result:** A department update reaches all relevant connections regardless of which process owns them.

## 6. How would you start the escalation service safely in a cluster?

**Situation:** `startEscalationService()` can run in every replica and escalate the same complaint multiple times.

**Task:** Guarantee one effective escalation.

**Action:** Move escalation to a dedicated worker or use a distributed lease/queue. Make the update conditional on `isEscalated` and expected status, and give each run an idempotency key.

**Result:** Horizontal scaling does not multiply escalations or notifications.

## 7. How would you design a public map endpoint for 100,000 complaints?

**Situation:** Loading every complaint into the browser creates large payloads and slow marker rendering.

**Task:** Keep map interaction responsive.

**Action:** Require viewport bounds and zoom, return clustered or aggregated markers at low zoom, project only public fields, paginate detail results, and cache common tiles/queries.

**Result:** Payload size and rendering work follow the visible map area instead of total database size.

## 8. How would you introduce a queue without rewriting the application?

**Situation:** AI classification and notifications can slow complaint creation.

**Task:** Separate durable user writes from slow side effects.

**Action:** Commit the complaint plus outbox/job record, return the complaint ID, and let workers process classification, vector indexing, and notifications with retries and dead-letter handling.

**Result:** Submission latency is bounded and transient provider failures do not block citizens.

## 9. What would you put behind an anti-corruption layer?

**Situation:** Gemini, FAISS, Cloudinary, and Socket.IO have provider-specific APIs and failure modes.

**Task:** Keep domain code stable if providers change.

**Action:** Define ports such as `Classifier`, `SimilaritySearch`, `FileStore`, and `Notifier`; adapt current providers behind them; return domain-shaped results and error categories.

**Result:** Provider replacement and testing become localized changes.

## 10. How would you define readiness for a production launch?

**Situation:** A feature-rich demo can still fail operationally.

**Task:** Turn “ready” into verifiable gates.

**Action:** Require authorization tests, backup/restore proof, health/readiness probes, p95 latency budgets, rate limits, secret management, durable jobs, multi-instance socket tests, AI fallback, and incident runbooks.

**Result:** Launch approval depends on evidence instead of visual completeness.
