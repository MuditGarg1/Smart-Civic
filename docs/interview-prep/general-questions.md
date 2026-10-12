# General and Behavioral: Senior Interview Questions

## 1. Tell me about a time you challenged a technical assumption.

**Situation:** “Use AI everywhere” sounds attractive for SmartCivic but would make core reporting dependent on a provider.

**Task:** Protect the critical user journey while still gaining AI value.

**Action:** Separate must-have persistence/routing from optional summarization and chat, define deterministic fallbacks, and propose measuring routing accuracy before expanding automation.

**Result:** The design uses AI where uncertainty is acceptable and preserves service continuity when it fails.

## 2. Tell me about a time you had to make an incomplete design concrete.

**Situation:** A complaint feature crosses UI, API, database, notifications, and escalation.

**Task:** Avoid implementing disconnected screens.

**Action:** Write the state transition table, actor/permission matrix, request/response contract, failure cases, and one end-to-end test before coding. Use the existing `Complaint` schema and routes as anchors.

**Result:** Ambiguity becomes explicit and the team can review behavior rather than vague requirements.

## 3. How do you respond when a production metric is missing?

**Situation:** Stakeholders want to know whether SLA performance improved, but only complaint counts are available.

**Task:** Avoid inventing a conclusion.

**Action:** State what can be measured now, add timestamps and event instrumentation, define the metric precisely, and backfill only when the data semantics are trustworthy.

**Result:** Decisions are delayed briefly but are based on defensible evidence.

## 4. Describe how you would handle a disagreement about MongoDB versus SQL.

**Situation:** One engineer values schema flexibility; another values relational reporting and transactions.

**Task:** Choose from workload evidence rather than preference.

**Action:** Compare aggregate boundaries, transition consistency, analytics joins, geospatial needs, team expertise, and projected volume. Prototype the highest-risk queries and document the decision plus exit criteria.

**Result:** The team gets a reversible architecture decision tied to access patterns.

## 5. How do you communicate an incident to non-technical stakeholders?

**Situation:** AI routing is degraded and complaints are being manually assigned.

**Task:** Explain user impact without confusing stakeholders with implementation details.

**Action:** State impact, start time, affected workflow, current workaround, owner, next update time, and whether data is safe. Follow with the technical cause and prevention after service is restored.

**Result:** Stakeholders know what users can do now and what risk remains.

## 6. What does “done” mean for a high-risk feature?

**Situation:** A status transition affects citizen trust and department accountability.

**Task:** Avoid equating merged code with completion.

**Action:** Require acceptance criteria, authorization tests, audit event, failure behavior, metrics, documentation, rollout flag, and rollback plan. Verify with a realistic workflow.

**Result:** The feature is operationally usable, not merely visually complete.

## 7. How do you decide whether to refactor or ship?

**Situation:** Controllers or services may be untidy while a user-facing deadline is near.

**Task:** Preserve delivery without accumulating dangerous ambiguity.

**Action:** Identify whether the code hides a correctness/security risk. Ship a small safe change if not; otherwise extract the minimum seam needed, add a focused test, and defer stylistic cleanup.

**Result:** Refactoring is driven by risk and leverage rather than taste.

## 8. What feedback would you want after a citizen demo?

**Situation:** A polished workflow may still fail real-world accessibility or language needs.

**Task:** Learn whether the product works outside the happy path.

**Action:** Ask where the user hesitated, what information they lacked, how they would report without a clear address, what happened on a slow connection, and whether the status language was understandable.

**Result:** Feedback targets comprehension and completion, not only visual preference.

## 9. How do you mentor someone working on the AI service?

**Situation:** A junior engineer may focus on prompt wording and overlook validation and failure handling.

**Task:** Raise the quality of the implementation and their reasoning.

**Action:** Pair on a threat/model-failure review, ask them to define an evaluation set, add a fake provider test, and review the fallback contract. Explain why a model response is untrusted input.

**Result:** They learn a reusable engineering pattern rather than memorizing one SDK call.

## 10. What questions would you ask before accepting ownership of this system?

**Situation:** SmartCivic handles civic complaints, personal data, uploads, and potentially safety-related reports.

**Task:** Understand the real operating contract.

**Action:** Ask about SLO/RPO/RTO, privacy and retention, legal audit requirements, complaint volume, municipality tenancy, escalation authority, AI governance, on-call ownership, and disaster-recovery testing.

**Result:** Technical decisions align with public-service risk instead of assumptions hidden in the code.
