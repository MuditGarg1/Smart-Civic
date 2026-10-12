# Project Deep-Dive: Senior Interview Questions

Use these answers as speaking guides, not scripts. Replace the result metrics with measured numbers when you have them.

## 1. Walk me through SmartCivic as if I were the product owner.

**Situation:** Citizens report issues through disconnected channels and cannot see ownership or progress.

**Task:** Build a traceable civic workflow across citizens, officers, departments, and administrators.

**Action:** I would explain the vertical slice: React/Vite captures title, evidence, and coordinates; Express validates and authorizes the request; Mongoose persists the complaint and timeline; AI proposes classification; Socket.IO sends state changes; dashboards and Leaflet expose progress. The design keeps human approval in the loop instead of treating an LLM response as the source of truth.

**Result:** The product turns an unstructured report into an owned, deadline-driven case with auditable history and measurable resolution.

## 2. Which architectural decision most affects product trust?

**Situation:** An incorrect AI route can send a safety-critical complaint to the wrong department.

**Task:** Make automation useful without making it authoritative.

**Action:** Store `predictedDepartment` separately from the final `department`, validate model output against an allow-list, expose manual override, record the prediction source, and alert when the model abstains. The complaint should remain submittable when Gemini is unavailable.

```js
const allowed = departments.some(d => d.code === parsed.departmentCode);
const predictedDepartment = allowed ? parsed.departmentCode : null;
```

**Result:** AI accelerates triage while accountability remains with the workflow and its human operators.

## 3. Tell me about a feature you would cut from an MVP and why.

**Situation:** The platform has GIS, chat, analytics, realtime updates, and multiple roles, but reliability risk grows with every integration.

**Task:** Choose an MVP that proves civic value quickly.

**Action:** I would keep authenticated complaint submission, department assignment, status tracking, notifications, and a basic admin queue. I would defer heatmaps, generated insights, and conversational enhancements until authorization, audit history, uploads, and SLA behavior have integration coverage.

**Result:** The MVP still closes the citizen-to-resolution loop and gives the team reliable feedback before adding high-variance AI features.

## 4. A demo shows “10K+ resolved complaints,” but the database is empty. How do you respond?

**Situation:** The UI contains illustrative claims that are not derived from live data.

**Task:** Protect credibility and avoid presenting marketing data as operational truth.

**Action:** Label demo values explicitly, replace them with API-backed metrics, add an empty-state design, and make analytics responses carry `generatedAt` and `source`. I would also add a review rule forbidding unverified metrics in product screens.

**Result:** Stakeholders can distinguish seeded/demo content from measured production performance.

## 5. How would you prove this project is more than CRUD?

**Situation:** A reviewer may see forms and dashboards and miss the distributed behavior.

**Task:** Demonstrate meaningful engineering complexity.

**Action:** Trace one complaint through AI classification, duplicate similarity search, role-scoped assignment, SLA escalation, realtime notification, GIS visibility, and citizen verification. Then show the failure paths: no API key, duplicate submission, invalid role, and offline socket.

**Result:** The discussion moves from screens to domain invariants, asynchronous work, and reliability decisions.

## 6. An officer says the dashboard is slow only at 9 AM. How do you investigate?

**Situation:** A time-correlated latency issue could come from aggregation, map volume, database contention, or a provider call.

**Task:** Find the bottleneck without guessing.

**Action:** Add request IDs and p95 latency by route, inspect MongoDB query plans, separate dashboard API timings, measure payload size, and correlate with escalation jobs and AI calls. Reproduce with production-like complaint volume before optimizing.

**Result:** The fix is based on evidence, such as a compound index or pagination, rather than moving work randomly into the frontend.

## 7. What would you say if asked whether SmartCivic is production-ready?

**Situation:** The prototype has useful features but local FAISS, process-local caches, local uploads, and a single Socket.IO process.

**Task:** Give an honest readiness assessment.

**Action:** I would call it feature-complete for a single-node demonstration, not production-ready at scale. I would list the hardening path: shared cache, Socket.IO adapter, object storage, durable queue, AI schema validation, authorization tests, observability, backups, and deployment controls.

**Result:** The assessment is credible because it separates demonstrated behavior from operational guarantees.

## 8. How would you measure whether the product improves civic service?

**Situation:** Feature counts do not prove public value.

**Task:** Define outcome metrics.

**Action:** Track time to assignment, SLA compliance, median resolution time, reopen/reject rate, duplicate reduction, citizen verification rate, support-to-resolution correlation, routing accuracy, and grounded-answer rate. Segment by department and severity.

**Result:** Product decisions can target service outcomes instead of vanity metrics.

## 9. A stakeholder wants “fully automatic routing.” Do you agree?

**Situation:** Automation can reduce triage cost but can amplify a wrong classification.

**Task:** Balance throughput, safety, and accountability.

**Action:** Use confidence bands: high-confidence predictions can route automatically; ambiguous or critical complaints require review; every decision stores model version, input hash, confidence, and override history.

**Result:** Automation increases throughput without hiding uncertainty or removing an audit trail.

## 10. What is the strongest project risk you would raise in a design review?

**Situation:** Several state changes are paired with notifications and escalation decisions.

**Task:** Prevent inconsistent user-visible state.

**Action:** Make the database transition the source of truth, write an event/outbox record transactionally, and let a worker deliver notifications idempotently. Socket.IO becomes a fast delivery channel, not the durable record.

**Result:** A disconnected client or failed notification provider cannot erase or invalidate the complaint state.
