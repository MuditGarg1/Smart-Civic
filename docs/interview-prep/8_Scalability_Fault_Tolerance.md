# Scalability, Fault Tolerance & Reliability Q&A
## SmartCivic - AI-Powered Municipal Grievance Platform

This document covers senior-level system design interview questions regarding horizontal scaling, fault tolerance, high availability (HA), backpressure management, and disaster recovery in **SmartCivic**.

---

## 1. How do you scale SmartCivic horizontally across multiple API servers?

**Interviewer:** *"If traffic spikes from 1,000 to 100,000 concurrent citizens, how do you scale the backend horizontally?"*

- **Situation:** A single Node.js instance running on one server is bottlenecked by single-threaded CPU execution and single-host RAM limits.
- **Task:** Design a stateless, horizontally scalable backend infrastructure.
- **Action:**
  1. **Stateless API Tier:** Express.js instances store zero session state in local process memory. Authentication relies on stateless **JWT tokens**, allowing any API container behind an Nginx/AWS ALB load balancer to handle any citizen request.
  2. **Distributed WebSockets:** Integrated **Redis Pub/Sub Adapter** (`@socket.io/redis-adapter`). When Node.js Instance A emits a `status_updated` socket event, Redis broadcasts it to Node.js Instances B and C, ensuring clients connected to different server instances receive real-time updates seamlessly.
  3. **Database Read Replicas:** Configured a **MongoDB Replica Set** (1 Primary for writes, 2 Secondaries for reads). Read-heavy analytics endpoints send queries to Secondary nodes using read preference `secondaryPreferred`.

```
                       [ NGINX Load Balancer ]
                                  │
         ┌────────────────────────┼────────────────────────┐
         ▼                        ▼                        ▼
┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│ Express Node 1   │    │ Express Node 2   │    │ Express Node 3   │
└────────┬─────────┘    └────────┬─────────┘    └────────┬─────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                         [ Redis Pub/Sub ]
                                 │
                   ┌─────────────┴─────────────┐
                   ▼                           ▼
        ┌────────────────────┐      ┌────────────────────┐
        │ MongoDB Primary    │      │ MongoDB Secondary  │
        │ (Writes)           │      │ (Read Replicas)    │
        └────────────────────┘      └────────────────────┘
```

- **Result:** Linear horizontal scalability across multi-node cloud clusters without session sticky-ip bottlenecks.

---

## 2. What happens if Google Gemini API experiences an outage or severe rate limiting?

**Interviewer:** *"If Gemini goes down or returns HTTP 429 Rate Limit errors, does the entire complaint creation system fail?"*

- **Situation:** Third-party AI API dependencies are prone to rate limits, network latency spikes, and service outages.
- **Task:** Prevent external AI failures from breaking core civic workflows.
- **Action:** I implemented a **Circuit Breaker & Non-Blocking Fallback** pattern in `server/services/ai.service.js`:

```javascript
// Non-Blocking AI Fallback Guardrail
const classifyAndSummarizeComplaint = async (title, description) => {
  // Guard 1: Check if API key exists and circuit is healthy
  if (!genAI || !canCall()) {
    return { predictedDepartment: null, aiSummary: null };
  }

  try {
    const result = await model.generateContent(prompt);
    onSuccess(); // Reset consecutive error counter
    return parsedResult;
  } catch (error) {
    onError(); // Increment error counter; trip circuit if errors >= 3
    console.error('Gemini API Error - Falling back to manual triage:', error.message);
    
    // Fall back gracefully without throwing HTTP 500
    return { predictedDepartment: null, aiSummary: null };
  }
};
```

- **Result:** If Gemini fails, complaints are safely persisted in MongoDB with `predictedDepartment: null`. The ticket lands in a human admin review queue, maintaining 100% system availability.

---

## 3. How do you handle system backpressure when thousands of citizens report issues simultaneously during a storm or flood?

**Interviewer:** *"During a major natural disaster, 50,000 citizens submit flooded road complaints simultaneously. How do you prevent system collapse?"*

- **Situation:** Sudden volume spikes can exhaust Node.js socket pools, block MongoDB connections, and overflow memory buffers.
- **Task:** Implement backpressure control and request queueing.
- **Action:**
  1. **Rate Limiting Middleware:** Implemented `express-rate-limit` capping requests to 30 submissions per IP per minute.
  2. **Asynchronous Job Queues:** Replaced synchronous vector embedding updates with an asynchronous **BullMQ + Redis job queue**. The API writes the complaint to MongoDB instantly (`< 20ms`), while heavy vector embedding calculations are queued and processed by background worker pools.
  3. **Duplicate Consolidation:** As incoming flood complaints land, vector similarity search matches them to existing regional master tickets, converting redundant submissions into automated upvotes.

- **Result:** Protects database CPU from spikes, absorbing extreme volume surges while consolidating duplicate storm complaints.

---

## 4. How do you ensure high availability (HA) and disaster recovery for MongoDB?

**Interviewer:** *"What is your database high-availability strategy if the primary database server crashes?"*

- **Situation:** Database hardware failure can cause unrecoverable data loss and offline municipal operations.
- **Task:** Architect database redundancy and automated failover.
- **Action:**
  1. **3-Node Replica Set:** Deployed MongoDB across a 3-node replica set distributed across multi-region cloud Availability Zones (AZs).
  2. **Automated Primary Election:** If Primary Node 1 crashes, Secondaries elect a new Primary in `< 3 seconds` using Raft-like consensus protocols.
  3. **Continuous Backups:** Configured MongoDB Atlas continuous cloud backups with point-in-time recovery (PITR), allowing restoration to any millisecond within the past 30 days.

- **Result:** Guarantees zero data loss and automated database failover within 3 seconds of server hardware failure.

---

## 5. How do you scale vector similarity search when the number of historical complaints grows to 10 million documents?

**Interviewer:** *"Local FAISS store works fine for 10,000 items. How do you scale vector search when you have 10 million complaints?"*

- **Situation:** A local in-memory FAISS index running inside Node.js consumes excessive host RAM as vector count grows, eventually causing Out-Of-Memory (OOM) crashes.
- **Task:** Upgrade from local single-node vector indexing to a distributed vector engine.
- **Action:**
  1. **Migration to Qdrant/Pinecone:** Transition from local disk FAISS to a managed distributed vector database (**Qdrant** or **Pinecone**).
  2. **Metadata Payload Filtering:** Filter vectors by `municipalityId` and `category` *before* computing vector distance, reducing candidate search sets by 95%.
  3. **HNSW Quantization:** Enable Hierarchical Navigable Small World (HNSW) index quantization with Scalar Quantization (SQ8), reducing RAM consumption per vector embedding by 75%.

- **Result:** Supports sub-50ms vector similarity searches across 10 million+ historical complaints with minimal RAM footprint.
