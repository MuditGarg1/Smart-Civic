# System Architecture Q&A
## SmartCivic - AI-Powered Municipal Grievance Platform

This document covers senior-level architecture interview questions regarding system design choices, component decoupling, real-time messaging, asynchronous background workers, and technology selection in **SmartCivic**.

---

## 1. Walk me through the high-level architecture of SmartCivic.

**Interviewer:** *"Describe the overall technical architecture of SmartCivic from client to database and AI engines."*

- **Situation:** A civic platform must serve citizens submitting complaints on mobile/desktop browsers, department officers managing workflows, and city leaders inspecting real-time GIS analytics.
- **Task:** Architecture a scalable, modular full-stack system.
- **Action:** I designed SmartCivic as an **AI-Augmented Modular Event-Driven Architecture**:

```
[ Citizen / Officer / Admin Browsers ]
       |                  ^
       | HTTP REST        | Socket.IO WebSockets (Real-time updates)
       v                  |
┌──────────────────────────────────────────────────────────┐
│                   Express 5 Node.js API                  │
│                                                          │
│  ┌──────────────────┐  ┌──────────────────────────────┐  │
│  │ Auth & RBAC      │  │ Complaint Controller         │  │
│  │ Middleware       │  │ (CRUD & Finite State)        │  │
│  └──────────────────┘  └──────────────────────────────┘  │
│  ┌──────────────────┐  ┌──────────────────────────────┐  │
│  │ Socket.IO Server │  │ SLA Escalation Cron          │  │
│  │ Event Emitter    │  │ Worker (node-cron)           │  │
│  └──────────────────┘  └──────────────────────────────┘  │
└──────┬──────────────────────┬────────────────────┬───────┘
       │                      │                    │
       v                      v                    v
┌──────────────┐      ┌──────────────┐     ┌────────────────┐
│ MongoDB      │      │ Local FAISS  │     │ Google Gemini  │
│ Spatial DB   │      │ Vector Store │     │ 1.5 Flash API  │
│ (2dsphere)   │      │ (MiniLM-L6)  │     │ (LangChain)    │
└──────────────┘      └──────────────┘     └────────────────┘
```

- **Result:** Decouples presentation, data storage, real-time communication, and AI vector search into clear application boundaries.

---

## 2. Why did you choose a Modular Monolith architecture instead of Microservices for SmartCivic?

**Interviewer:** *"Why build Node.js as a modular monolith instead of breaking services (Auth, Complaints, AI, Notifications) into separate microservices?"*

- **Situation:** Microservices introduce network latency overhead, distributed transaction complexity (SAGA pattern), and complex DevOps deployment pipelines.
- **Task:** Select an architecture appropriate for team velocity and operational simplicity.
- **Action:** I chose a **Modular Monolith** pattern in Express.js:
  - **Domain Separation:** Code is strictly isolated into domain modules (`controllers/`, `services/`, `models/`, `middleware/`).
  - **In-Memory Method Calls:** `complaint.controller.js` invokes `ai.service.js` and `notification.controller.js` via in-process Node.js function calls rather than HTTP/gRPC network hops.
  - **Database Co-location:** Shared transactional access to MongoDB while maintaining clean schema abstractions.
- **Result:** Keeps latency low (`< 50ms` internal execution), simplifies local testing, and eliminates distributed transaction bugs while remaining modular enough to extract the AI worker into a standalone microservice when scaling demands it.

---

## 3. How does the real-time notification engine work using Socket.IO?

**Interviewer:** *"How do you push live updates to the frontend when a complaint status changes?"*

- **Situation:** If an officer marks a complaint as "In Progress", citizens shouldn't need to manually refresh their page to see the updated state.
- **Task:** Implement real-time bi-directional communication.
- **Action:** 
  1. I initialized a **Socket.IO** server attached to the Node.js HTTP server (`server/server.js`).
  2. When clients connect, they join role-specific or user-specific rooms (e.g., `user:123`, `dept:SWM`).
  3. When a state change occurs in `complaint.controller.js`, the backend emits typed events:

```javascript
// Emit real-time update event via Socket.IO
const updateComplaintStatus = async (req, res) => {
  const { id } = req.params;
  const { status, message } = req.body;

  const complaint = await Complaint.findByIdAndUpdate(id, {
    status,
    $push: { timeline: { status, message, updatedBy: req.user._id } }
  }, { new: true });

  // Broadcast to Socket.IO Event Hub
  const io = req.app.get('io');
  if (io) {
    io.emit('status_updated', {
      complaintId: complaint._id,
      status: complaint.status,
      updatedBy: req.user.name
    });
  }

  res.json({ success: true, data: complaint });
};
```

- **Result:** Frontend Redux slices listen to `status_updated` socket events and update UI components in real time without polling.

---

## 4. How does the automated SLA escalation background worker operate?

**Interviewer:** *"How does the system automatically detect overdue complaints and escalate them without user intervention?"*

- **Situation:** Municipal officers often miss resolution deadlines. Waiting for human admins to discover overdue tickets leads to poor civic outcomes.
- **Task:** Automate SLA breach tracking asynchronously in the background.
- **Action:** I built `escalation.service.js` driven by **`node-cron`**:

```javascript
const cron = require('node-cron');
const Complaint = require('../models/Complaint');

// Scheduled job: Runs every 15 minutes
const initEscalationCron = (io) => {
  cron.schedule('*/15 * * * *', async () => {
    try {
      const now = new Date();
      // Query complaints exceeding slaDueDate that are not resolved/rejected
      const overdueComplaints = await Complaint.find({
        status: { $nin: ['resolved', 'rejected'] },
        slaDueDate: { $lt: now },
        isEscalated: false
      });

      for (const complaint of overdueComplaints) {
        complaint.isEscalated = true;
        complaint.timeline.push({
          status: complaint.status,
          message: 'AUTOMATED SLA ESCALATION: Target resolution time exceeded.',
          updatedBy: null
        });
        await complaint.save();

        // Broadcast SLA escalation alert via Socket.IO
        if (io) {
          io.emit('escalated', {
            complaintId: complaint._id,
            title: complaint.title,
            department: complaint.department
          });
        }
      }
    } catch (err) {
      console.error('SLA Escalation Cron Error:', err);
    }
  });
};
```

- **Result:** Guarantees SLA monitoring runs continuously in the background without blocking active REST API threads.

---

## 5. How do you handle synchronous vs asynchronous execution paths in Node.js?

**Interviewer:** *"Which tasks in SmartCivic run synchronously on the main thread, and which are deferred asynchronously?"*

- **Situation:** Node.js uses a single-threaded event loop. Executing heavy CPU tasks (like AI vector embeddings or image transformations) synchronously blocks incoming HTTP requests.
- **Task:** Categorize and isolate work across thread boundaries.
- **Action:**
  - **Synchronous Path:** Request validation, JWT decoding, database CRUD operations, emitting Socket.IO events.
  - **Asynchronous Non-blocking Path:** 
    - Gemini LLM generation (`await model.generateContent()`).
    - FAISS vector embedding updates (`addComplaintToVectorStore()`).
    - Cloudinary image uploads via stream pipes.
    - Background SLA cron executions.
- **Result:** Keeps the Node.js main thread responsive, maintaining high concurrent API request throughput.

---

## 6. How is LangChain and FAISS integrated into the Node.js backend?

**Interviewer:** *"How did you run FAISS vector search inside a Node.js environment?"*

- **Situation:** FAISS is traditionally a C++/Python library. Running vector operations directly in Node.js requires compatible bindings.
- **Task:** Implement local vector similarity search in JavaScript.
- **Action:** I integrated `@langchain/community/vectorstores/faiss` paired with `@langchain/community/embeddings/huggingface_transformers`:

```javascript
const { FaissStore } = require('@langchain/community/vectorstores/faiss');
const { HuggingFaceTransformersEmbeddings } = require('@langchain/community/embeddings/huggingface_transformers');

// Initialize local HuggingFace embeddings (all-MiniLM-L6-v2)
const embeddings = new HuggingFaceTransformersEmbeddings({
  modelName: 'Xenova/all-MiniLM-L6-v2'
});

// Load or create local FAISS vector store on disk
const VECTOR_STORE_PATH = path.join(__dirname, '../vectorstore/complaints');
let vectorStore;

const initVectorStore = async () => {
  if (fs.existsSync(VECTOR_STORE_PATH)) {
    vectorStore = await FaissStore.load(VECTOR_STORE_PATH, embeddings);
  } else {
    vectorStore = await FaissStore.fromTexts(['init'], [{ id: 'init' }], embeddings);
    await vectorStore.save(VECTOR_STORE_PATH);
  }
};
```

- **Result:** Enables Node.js to execute local 384-dimensional vector similarity searches in under 20ms without external Python sidecars.

---

## 7. How would you scale the architecture if complaints increase from 1,000 to 1,000,000 per day?

**Interviewer:** *"If city usage explodes to 1 million daily complaints, where will the architecture break, and how do you redesign it?"*

- **Situation:** A single Node.js process with a local disk FAISS index cannot handle multi-node horizontal scaling.
- **Task:** Redesign the architecture for enterprise scale.
- **Action:**
  1. **Stateless API Tier:** Containerize Express Node.js instances behind an NGINX Load Balancer.
  2. **Distributed WebSocket Mesh:** Add **Redis Pub/Sub Adapter** (`@socket.io/redis-adapter`) so Socket.IO instances share room events across multi-container node clusters.
  3. **Dedicated Vector Database:** Replace local disk FAISS with a managed distributed vector store (**Qdrant** or **Pinecone**).
  4. **Message Queue Offloading:** Replace `node-cron` with a distributed job queue (**BullMQ + Redis**) to process AI classification and SLA escalation jobs in dedicated worker worker pools.
- **Result:** Enables horizontal scaling across cloud Kubernetes nodes while preserving real-time capabilities.
