# Database: Senior Interview Questions

## 1. Why is the complaint timeline embedded, and when would you move it out?

**Situation:** Complaint reads need the current state and recent history, while a case can accumulate many events.

**Task:** Choose a model that is fast now without creating a document-growth trap.

**Action:** Keep a bounded or moderate timeline embedded for the prototype because it is part of the complaint aggregate. If events become unbounded, move them to `ComplaintEvent` with `{ complaintId, sequence, actor, type, payload }`, and retain a current-state projection on `Complaint`.

**Result:** Common reads stay cheap while long histories no longer risk document-size limits.

## 2. How would you make complaint creation safe under retries?

**Situation:** Mobile clients retry after a timeout, but the first request may already have committed.

**Task:** Prevent duplicate civic tickets.

**Action:** Require an `Idempotency-Key`, create a unique compound index on `{ citizen, idempotencyKey }`, and return the original complaint on a retry. Store a request hash so the same key cannot be reused for different payloads.

```js
complaintSchema.index({ citizen: 1, idempotencyKey: 1 }, { unique: true });
```

**Result:** Network uncertainty becomes a safe retry instead of duplicate operational work.

## 3. Is the current latitude/longitude index sufficient for GIS queries?

**Situation:** The schema indexes separate numeric latitude and longitude fields.

**Task:** Support radius and viewport queries correctly and efficiently.

**Action:** Add a GeoJSON point, enforce longitude/latitude ranges, create a `2dsphere` index, and query with `$geoWithin` or `$near`. Backfill existing records and compare query plans before removing the old index.

**Result:** Map queries use MongoDB’s geospatial semantics instead of filtering large result sets in JavaScript.

## 4. How would you prevent supportCount from drifting from votes?

**Situation:** A vote array and a counter represent the same fact and concurrent requests can update them differently.

**Task:** Make voting idempotent and consistent.

**Action:** Use `$addToSet` for the voter, inspect the update result, and increment only when the set changed. For high scale, create a unique `ComplaintVote` collection and update a counter through a transaction or asynchronous projection.

**Result:** Repeated clicks do not inflate priority and the system has one defensible source of voting truth.

## 5. How would you model a legal audit trail?

**Situation:** A status can affect public trust, SLA escalation, and departmental accountability.

**Task:** Make changes reconstructable after the fact.

**Action:** Store immutable event records with actor, role, previous state, next state, timestamp, request ID, reason, and evidence references. Restrict mutation of events and use append-only retention or archival.

**Result:** Support staff can answer who changed what, when, and why.

## 6. Which indexes would you add after looking at actual traffic?

**Situation:** Existing indexes cover status/department, user ownership, officer assignment, and support count, but index cost is not free.

**Task:** Optimize based on real access patterns.

**Action:** Capture slow queries, inspect `explain('executionStats')`, compare selectivity and sort stages, then add only indexes tied to frequent queries such as `{ department, status, dueDate }` or `{ citizen, createdAt }`. Measure write amplification.

**Result:** Indexes improve observed latency without turning every field into an expensive write path.

## 7. How would you migrate to a new complaint status model?

**Situation:** Existing data uses statuses like `assigned_dept`, `wip`, and `resolved`, while a new workflow needs finer transitions.

**Task:** Deploy without breaking old clients or losing history.

**Action:** Add a transition/event representation first, make readers understand both versions, backfill in batches, dual-write during rollout, validate counts, then remove compatibility only after all clients migrate.

**Result:** The migration is reversible and old records remain interpretable.

## 8. What is wrong with using MongoDB aggregation directly in every dashboard request?

**Situation:** Repeated category/status aggregations compete with complaint writes during peak usage.

**Task:** Keep dashboards responsive as data grows.

**Action:** Start with indexes and bounded date windows. If load justifies it, create daily department metrics through a scheduled job or change stream, with a rebuild path from source complaints.

**Result:** User-facing reads become predictable while analytics remain reproducible.

## 9. How would you isolate municipality data?

**Situation:** Future deployments may serve multiple municipalities from shared infrastructure.

**Task:** Prevent cross-tenant reads and vector retrieval.

**Action:** Add `tenantId` to every tenant-owned document, require it in repository methods, use compound indexes beginning with tenant, and test negative access cases. Apply tenant metadata filters to FAISS or move to a filtered vector store.

**Result:** Isolation is enforced below the controller instead of depending on every route author remembering a filter.

## 10. What would you do if a complaint document becomes too large?

**Situation:** Photos, timeline notes, and completion evidence can accumulate over time.

**Task:** Preserve the user experience without storing large binary data in the primary document.

**Action:** Store images in object storage and keep URLs, checksums, content type, and uploader metadata in MongoDB. Split unlimited events into a separate collection and paginate them.

**Result:** MongoDB remains a transactional metadata store rather than a binary archive.
