# AI/RAG: Senior Interview Questions

## 1. Explain how you would prove the chatbot is grounded.

**Situation:** The assistant answers civic-policy questions where a confident wrong answer harms trust.

**Task:** Demonstrate that answers use approved evidence.

**Action:** Store source filename, document version, chunk ID, and retrieval score; return citations; evaluate citation entailment with labeled questions; and make the assistant abstain when retrieval quality is below threshold.

**Result:** Reviewers can trace an answer back to policy evidence instead of trusting fluent text.

## 2. Why is keyword fallback valuable even with embeddings?

**Situation:** Embedding initialization, FAISS loading, or Gemini may fail, and many questions contain strong exact signals.

**Task:** Preserve useful offline behavior.

**Action:** Keep the curated `KNOWLEDGE_BASE` for deterministic department, SLA, and workflow answers. Route unmatched questions to retrieval or a transparent fallback, and test precedence to avoid a broad keyword masking a more specific answer.

**Result:** The assistant remains useful during dependency failure without inventing facts.

## 3. How would you tune chunking rather than guessing values?

**Situation:** The RAG service uses a recursive splitter, but chunk size and overlap affect recall and context cost.

**Task:** Optimize retrieval for actual policy questions.

**Action:** Create query-answer-source fixtures, sweep chunk sizes/overlap, measure recall@k and citation correctness, inspect boundary failures, and keep the corpus version with each benchmark.

**Result:** Chunking becomes an evaluated parameter, not a folklore setting.

## 4. What metadata must be attached to every vector chunk?

**Situation:** Policy files change and future tenants may share infrastructure.

**Task:** Make retrieval auditable and safe.

**Action:** Attach `tenantId`, source path, document ID, version, effective date, section, visibility, and ingestion hash. Apply filters before similarity results reach the prompt.

**Result:** The answer can cite the correct policy version and cannot casually cross tenant boundaries.

## 5. How would you update the FAISS index after a policy change?

**Situation:** A PDF is replaced while users are asking questions.

**Task:** Avoid mixed old/new retrieval.

**Action:** Build a new immutable index off to the side, validate document counts and retrieval fixtures, atomically switch an active-version pointer, and invalidate response cache by corpus version.

**Result:** Requests see a consistent index and rollback is a pointer change rather than an in-place repair.

## 6. How would you diagnose a hallucinated answer?

**Situation:** A user reports that the chatbot cited a policy that does not support its claim.

**Task:** Find whether retrieval, prompt construction, or generation caused the error.

**Action:** Replay the request with model/prompt/corpus versions, inspect top-k chunks and scores, compare the final prompt, verify citation mapping, and classify the failure. Fix retrieval or prompt first, then add the case to regression tests.

**Result:** The incident produces a targeted fix and a permanent guardrail.

## 7. How would you scale complaint similarity search?

**Situation:** Every complaint is added to a local FAISS store and saved to disk.

**Task:** Support concurrent writes and multiple API instances.

**Action:** Move embedding/indexing to a worker, use immutable index builds or a managed vector database with metadata filters, batch writes, and track index lag as a metric.

**Result:** API requests no longer contend on local vector files and replicas share a consistent search view.

## 8. What retrieval threshold would you choose?

**Situation:** A fixed similarity threshold such as `0.85` can behave differently across embedding models and datasets.

**Task:** Balance false duplicate suggestions and missed matches.

**Action:** Calibrate on labeled duplicate/nonduplicate pairs, segment by category and geography, choose thresholds by desired precision/recall, and present candidates rather than auto-merging.

**Result:** The threshold reflects business cost and measured model behavior.

## 9. How would you protect RAG against malicious documents?

**Situation:** A policy upload could contain prompt-injection text or misleading instructions.

**Task:** Keep retrieved content informational, not executable.

**Action:** sanitize and review documents, delimit retrieved text, instruct the model to treat it as evidence, restrict tools, and monitor suspicious retrieval content.

**Result:** A document cannot silently override system behavior.

## 10. What would you monitor in production?

**Situation:** A chatbot can be available while becoming less useful.

**Task:** Detect quality degradation.

**Action:** Track retrieval latency, empty-result rate, top-k scores, citation coverage, abstention rate, answer latency, provider errors, cache hit rate, user feedback, and sampled groundedness evaluations.

**Result:** Operations can detect quality regressions before they appear only as support complaints.
