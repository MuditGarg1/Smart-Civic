# System Architecture Diagrams: HLD & LLD
## SmartCivic - AI-Powered Municipal Grievance Platform

This document presents the formal visual diagrams for **SmartCivic**, including embedded vector graphics (`hld.svg`, `lld.svg`), Mermaid flowcharts, ASCII pipeline diagrams, and line-by-line data execution paths for technical architecture review.

---

## 🖼️ 1. High-Level Design (HLD) Architecture

The High-Level Design illustrates the multi-tier separation between presentation web clients, the Express.js API Gateway, Socket.IO real-time event hub, MongoDB spatial database, local FAISS vector store, and external Google Gemini AI engines.

### Embedded HLD Diagram
![High-Level Design Architecture Diagram](hld.svg)

---

### HLD Architecture Flow Diagram (Mermaid)

```mermaid
graph TD
    subgraph Client Layer
        C[Citizen Browser <br> React 19 + Leaflet]
        O[Officer Dashboard <br> React 19 + Redux]
        A[Admin Portal <br> GIS Analytics]
    end

    subgraph API Gateway Tier
        GW[Express 5 Node.js Server]
        AUTH[JWT & RBAC Middleware]
        IO[Socket.IO Real-time Hub]
    end

    subgraph Core Services
        CS[Complaint Controller <br> CRUD & State Machine]
        AIS[AI Service <br> Gemini Triage & FAISS]
        RAG[RAG Service <br> Policy Knowledge Base]
        CRON[SLA Escalation Worker <br> node-cron]
    end

    subgraph Persistence Layer
        DB[(MongoDB <br> Spatial 2dsphere)]
        VS[(FAISS Vector Store <br> all-MiniLM-L6-v2)]
        CLOUD[(Cloudinary Object Store <br> Evidence Images)]
    end

    subgraph External AI
        GEMINI[Google Gemini 1.5 Flash API]
    end

    C -->|HTTP REST| GW
    O -->|HTTP REST| GW
    A -->|HTTP REST| GW

    C <--->|WebSockets| IO
    O <--->|WebSockets| IO
    A <--->|WebSockets| IO

    GW --> AUTH
    AUTH --> CS
    AUTH --> AIS
    AUTH --> RAG

    CS --> DB
    CS --> CLOUD
    AIS --> GEMINI
    AIS --> VS
    RAG --> VS
    RAG --> GEMINI
    CRON --> DB
    CRON -.->|Emit Escalation| IO
```

---

## 🛠️ 2. Low-Level Design (LLD) Component Architecture

The Low-Level Design details the internal mechanics of the AI Triage engine, FAISS Vector Similarity calculation, finite state transitions, and background worker queues.

### Embedded LLD Diagram
![Low-Level Design Architecture Diagram](lld.svg)

---

### LLD AI & RAG Data Pipeline Diagram (Mermaid)

```mermaid
graph TD
    Input[New Complaint Payload <br> Title + Description] --> Split
    
    subgraph AI Triage Path
        Split --> GeminiPrompt[Construct Structured JSON Prompt]
        GeminiPrompt --> GeminiCall[Google Gemini 1.5 Flash API]
        GeminiCall --> JSONParse[JSON Parser & Fallback Guardrail]
        JSONParse --> Summary[2-3 Sentence AI Summary]
        JSONParse --> DeptCode[Predicted Department Code]
    end

    subgraph Vector Similarity Search Path
        Split --> Embed[HuggingFace Embeddings <br> all-MiniLM-L6-v2]
        Embed --> Vector[384-Dim Dense Vector Tensor]
        Vector --> FAISS[FAISS Vector Store Query]
        FAISS --> ScoreMath[Convert L2 Score to Cosine Sim: <br> cos_sim = 1 - score / 2]
        ScoreMath --> Filter[Filter Candidates: cos_sim >= 0.85]
        Filter --> Dupes[Return Candidate Duplicate Complaints]
    end

    Summary --> Save[MongoDB Complaint Document]
    DeptCode --> Save
    Dupes --> Alert[Emit Socket.IO & Warning Header]
```

---

## 🔍 3. Step-by-Step Data Execution Trace

### Phase 1: Ingestion & Duplicate Vector Check
1. Citizen fills out complaint form and submits via `POST /api/complaints`.
2. `auth.middleware.js` decodes JWT token and validates citizen session.
3. `ai.service.js` invokes `findSimilarComplaints(title, description)`:
   - Encodes text into 384-dim dense vector using `Xenova/all-MiniLM-L6-v2`.
   - Queries FAISS index for top 5 nearest neighbors.
   - Calculates $\text{cos\_sim} = 1 - \frac{S}{2}$.
   - If $\text{cos\_sim} \ge 0.85$, returns candidate duplicates.

### Phase 2: AI Triage & Summarization
4. `classifyAndSummarizeComplaint(title, description)` constructs system prompt with allowed department list (`SWM`, `WTR`, `RND`, `ELE`, `SAN`).
5. Calls Gemini 1.5 Flash API with 3-second timeout guard.
6. Parses returned JSON payload `{ summary, departmentCode }`.
7. Maps `departmentCode` to MongoDB ObjectId.

### Phase 3: Persistence & Real-time Broadcast
8. `complaint.controller.js` creates new MongoDB `Complaint` document:
   - Stores GeoJSON Point `[longitude, latitude]`.
   - Sets `slaDueDate` based on category severity (e.g., +48 hours).
   - Appends initial timeline entry.
9. Appends new complaint vector to local FAISS index (`vectorStore.addTexts`).
10. Emits `complaint_created` event via Socket.IO to connected officer and admin rooms.
11. Returns HTTP 201 Created to citizen frontend.
