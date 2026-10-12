# LLMs: Senior Interview Questions

## 1. How would you defend using an LLM for complaint classification?

**Situation:** Citizen text is variable, but departments need a controlled routing label.

**Task:** Gain language flexibility without allowing arbitrary model decisions.

**Action:** Prompt against a closed taxonomy, validate JSON and enums, retain the raw decision only in protected logs, store model/prompt version, and allow manual override. Use rules or abstention for low confidence and critical categories.

**Result:** The LLM reduces triage effort while the domain model remains authoritative.

## 2. What would you do if Gemini returns valid JSON with an invalid department code?

**Situation:** Syntax validity does not imply business validity.

**Task:** Prevent corrupt routing.

**Action:** Parse, validate against the departments loaded from the database, reject unknown codes, record a structured model-validation failure, and route to manual review or deterministic fallback.

```js
const department = departments.find(d => d.code === parsed.departmentCode);
if (!department) throw new Error('Unsupported department code');
```

**Result:** Model output cannot create an invalid foreign-key relationship.

## 3. How would you evaluate whether the LLM is improving the system?

**Situation:** “It feels accurate” is not an evaluation.

**Task:** Establish evidence for routing quality.

**Action:** Create a stratified labeled set by category, severity, language, and geography; compare LLM, rules, and human baseline; measure accuracy, macro-F1, abstention precision, time saved, and override rate.

**Result:** Model changes can be accepted or rejected using repeatable evidence.

## 4. How do you prevent prompt injection from complaint text?

**Situation:** A complaint description is user-controlled and is inserted into an AI prompt.

**Task:** Ensure the text is treated as data, not instructions.

**Action:** Delimit untrusted content, use a system/developer instruction boundary where supported, forbid tool execution from model output, constrain output schema, strip secrets, and test attacks such as “ignore the taxonomy.”

**Result:** Malicious text cannot change routing policy or cause unauthorized actions.

## 5. How would you reduce latency without hiding errors?

**Situation:** The current service uses a three-second call interval, cache, and circuit breaker.

**Task:** Improve user experience while preserving provider protection.

**Action:** Move noncritical generation to a queue, cache by normalized input plus model/prompt version, use request timeouts, expose fallback state, and measure p50/p95 provider latency separately from API latency.

**Result:** The synchronous path is faster and operators can distinguish cached, fallback, and generated results.

## 6. How would you design a provider abstraction?

**Situation:** Direct `GoogleGenerativeAI` calls couple domain code to one vendor.

**Task:** Enable testing, failover, and future model changes.

**Action:** Define `classifyComplaint(input)` and `answerQuestion(input)` interfaces, implement Gemini adapters, inject a fake adapter in tests, and standardize errors such as timeout, quota, invalid output, and safety refusal.

**Result:** The business workflow does not need to understand provider SDK details.

## 7. How do you handle sensitive data in prompts?

**Situation:** Complaint text may contain phone numbers, addresses, or personally identifying details.

**Task:** Minimize privacy exposure.

**Action:** Send only fields needed for the task, redact contact details, avoid sending internal notes, define retention for provider logs, and document the data-processing boundary.

**Result:** The model sees enough context to classify without becoming an uncontrolled PII sink.

## 8. When should the model abstain?

**Situation:** A forced label is worse than a delayed manual decision for ambiguous or safety-critical reports.

**Task:** Encode uncertainty into the workflow.

**Action:** Use confidence/calibration thresholds, contradiction checks, and a manual-review state. Do not infer confidence from prose alone; calibrate thresholds using labeled validation data.

**Result:** Uncertainty becomes an explicit operational state instead of a hidden error.

## 9. How would you version prompts?

**Situation:** Prompt changes can alter routing behavior without a code schema change.

**Task:** Make model decisions reproducible.

**Action:** Store prompt template version, model name, generation configuration, taxonomy version, and prediction timestamp. Run an offline regression set before rollout and support canary traffic.

**Result:** A complaint can be explained and a regression can be rolled back.

## 10. What is the right fallback hierarchy?

**Situation:** Provider outage, quota exhaustion, malformed output, and model refusal are different failures.

**Task:** Preserve the most important user capability.

**Action:** Try cached result, then deterministic taxonomy/rules, then manual selection; for chat use the curated knowledge base and finally a transparent unavailable response. Never fabricate a policy answer.

**Result:** Core reporting remains available and degraded behavior is honest.
