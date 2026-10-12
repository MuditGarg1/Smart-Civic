# System Design: High-Level (HLD) & Low-Level (LLD) Specs
## SmartCivic - AI-Powered Municipal Grievance Platform

This document contains comprehensive High-Level Design (HLD) and Low-Level Design (LLD) engineering specifications for **SmartCivic**.

---

## 🏛️ PART 1: HIGH-LEVEL DESIGN (HLD)

### 1. System Requirements & Goals

#### Functional Requirements
1. **Citizen Portal:** Submit grievances with title, description, category, latitude/longitude, and photo evidence.
2. **AI Triage & Categorization:** Automatically predict department codes and generate 2-3 sentence executive summaries using Google Gemini 1.5 Flash.
3. **Duplicate Detection:** Perform vector similarity search across nearby complaints ($\text{cos\_sim} \ge 0.85$) using FAISS and HuggingFace embeddings.
4. **Officer Workflow:** Assign complaints to department officers, track status transitions (`submitted` $\rightarrow$ `assigned_dept` $\rightarrow$ `assigned_officer` $\rightarrow$ `wip` $\rightarrow$ `resolved` / `rejected`), and collect completion proof.
5. **Real-time Event Push:** Push instant status and upvote changes via Socket.IO.
6. **Automated SLA Escalation:** Periodically inspect overdue complaints via background cron workers and escalate to city administrators.
7. **Interactive GIS Analytics:** Render complaint heatmaps and spatial clusters on Leaflet maps.
8. **Grounded Policy RAG Chatbot:** Answer citizen policy questions using document retrieval from official municipal guidelines.

#### Non-Functional Requirements
- **Latency:** `< 100ms` p95 for standard REST APIs; `< 500ms` for cached AI triage; `< 20ms` for FAISS duplicate search.
- **Availability:** 99.9% uptime target with graceful non-blocking fallbacks if external AI APIs fail.
- **Data Integrity:** Strict Role-Based Access Control (RBAC) and atomic MongoDB updates (`$addToSet`, `$inc`).
- **Scalability:** Horizontal scaling via stateless API containers co-located with MongoDB spatial indexes.

---

### 2. High-Level Architecture Component Diagram

```
                                  ┌────────────────────────┐
                                  │   Client Web App       │
                                  │   (React 19 + Vite)    │
                                  └───────────┬────────────┘
                                              │
                     ┌────────────────────────┴────────────────────────┐
                     │                                                 │
                     ▼ HTTP REST                                       ▼ WebSockets (Socket.IO)
      ┌─────────────────────────────┐                    ┌─────────────────────────────┐
      │   Express.js API Gateway    │                    │ Socket.IO Real-time Hub     │
      │   (Router, Auth, RBAC)      │                    │ (Broadcast State Events)    │
      └──────────────┬──────────────┘                    └──────────────▲──────────────┘
                     │                                                  │
          ┌──────────┴────────────────────────┬─────────────────────────┤
          │ In-Process Service Calls          │                         │ Event Trigger
          ▼                                   ▼                         │
┌───────────────────────────┐       ┌───────────────────────────┐       │
│ Complaint Service         │       │ AI & Vector Service       │───────┘
│ (CRUD, State Machine)     │       │ (Gemini + FAISS + RAG)    │
└─────────┬─────────────────┘       └─────────┬─────────────────┘
          │                                   │
          ▼                                   ▼
┌───────────────────────────┐       ┌───────────────────────────┐
│ MongoDB Database          │       │ Local FAISS Vector Store  │
│ (Collections & 2dsphere)  │       │ (all-MiniLM-L6-v2)        │
└───────────────────────────┘       └───────────────────────────┘
```

---

## 📐 PART 2: LOW-LEVEL DESIGN (LLD)

### 1. Finite State Machine (FSM) for Complaints

A complaint document transitions through a strict, auditable state machine with role-restricted guards at every state transition:

```
                  ┌───────────┐
                  │ Submitted │
                  └─────┬─────┘
                        │ (AI Triage / Admin Assign)
                        ▼
                ┌───────────────┐
                │ Assigned_Dept │
                └───────┬───────┘
                        │ (Dept Admin Assigns Officer)
                        ▼
               ┌──────────────────┐
               │ Assigned_Officer │
               └────────┬─────────┘
                        │ (Officer Starts Work)
                        ▼
                    ┌───────┐
                    │  WIP  │
                    └───┬───┘
            ┌───────────┴───────────┐
            │                       │
            ▼ (Officer Resolves)    ▼ (Officer Rejects)
      ┌──────────┐            ┌──────────┐
      │ Resolved │            │ Rejected │
      └──────────┘            └──────────┘
```

#### State Guards & Invariants
- `submitted` $\rightarrow$ `assigned_dept`: Triggered by AI classification or Super Admin.
- `assigned_dept` $\rightarrow$ `assigned_officer`: Requires `role == 'dept_admin' || 'super_admin'`.
- `assigned_officer` $\rightarrow$ `wip`: Requires `role == 'officer'` matching assigned user ID.
- `wip` $\rightarrow$ `resolved`: Requires resolution evidence text/images.
- **SLA Breach Flag (`isEscalated`):** Can be set to `true` by background cron worker at any state prior to `resolved`/`rejected`.

---

### 2. End-to-End Latency Budget Breakdown

| Sequence Step | Component Layer | Tech / Method | Latency Budget (p95) |
| :--- | :--- | :--- | :--- |
| **1. Request Ingress** | Load Balancer / Gateway | Express.js / CORS | 2 ms |
| **2. Auth & RBAC** | Middleware | JWT Verify + Mongoose | 5 ms |
| **3. Duplicate Check** | AI Service | FAISS Vector Search | 18 ms |
| **4. AI Triage (Cached)** | AI Service | LRU Cache Lookup | 1 ms |
| **4b. AI Triage (Uncached)**| External API | Google Gemini 1.5 Flash | 650 ms |
| **5. Database Write** | Database | MongoDB `insertOne` | 8 ms |
| **6. Vector Store Append** | Background AI Worker | FAISS `addTexts` | 12 ms |
| **7. WebSocket Broadcast** | Real-time Hub | Socket.IO `emit` | 3 ms |
| **8. UI Re-render** | Client Presentation | React 19 / Redux | 10 ms |
| **Total (Cached Path)** | **End-to-End Pipeline** | **SmartCivic Architecture** | **< 49 ms** |

---

### 3. API Contract Schema Specifications

#### Endpoint: `POST /api/complaints`
**Request Payload:**
```json
{
  "title": "Severe Pothole on 5th Avenue",
  "description": "Deep pothole causing vehicle damage near the intersection of 5th Ave and Main St.",
  "category": "Road",
  "subCategory": "Pothole",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "images": ["https://res.cloudinary.com/demo/image/upload/v1/pothole.jpg"]
}
```

**Success Response (HTTP 201 Created):**
```json
{
  "success": true,
  "data": {
    "_id": "65f2a1b9e4b0123456789abc",
    "complaintId": "CMP-2026-0042",
    "title": "Severe Pothole on 5th Avenue",
    "status": "assigned_dept",
    "predictedDepartment": "65f2a100e4b0123456789001",
    "aiSummary": "Citizen reported a deep pothole on 5th Avenue causing vehicle hazards. Automated triage assigned ticket to Roads & Infrastructure.",
    "location": {
      "type": "Point",
      "coordinates": [-74.0060, 40.7128]
    },
    "slaDueDate": "2026-09-18T11:30:00.000Z",
    "createdAt": "2026-09-16T11:30:00.000Z"
  }
}
```

---

### 4. Database Collection Schemas & Indices

```
┌─────────────────────────────────────────────────────────────┐
│                    COLLECTION: Complaints                   │
├─────────────────────────────────────────────────────────────┤
│ _id                 : ObjectId (Primary Key)                │
│ complaintId         : String (Unique Index)                 │
│ title               : String                                │
│ description         : String                                │
│ category            : String                                │
│ subCategory         : String                                │
│ citizen             : ObjectId (Ref: User)                  │
│ department          : ObjectId (Ref: Department)            │
│ assignedOfficer     : ObjectId (Ref: User)                  │
│ status              : String (Enum)                         │
│ priority            : String (Low/Medium/High/Critical)     │
│ location            : GeoJSON Point [lng, lat] (2dsphere)   │
│ images              : Array[String] (Cloudinary URLs)       │
│ upvotes             : Array[ObjectId] (Ref: User)           │
│ upvoteCount         : Number                                │
│ isEscalated         : Boolean (Default: false)              │
│ slaDueDate          : Date                                  │
│ timeline            : Array[TimelineSubdoc]                 │
├─────────────────────────────────────────────────────────────┤
│ INDICES:                                                    │
│ 1. { location: '2dsphere' }                                 │
│ 2. { department: 1, status: 1, createdAt: -1 }              │
│ 3. { citizen: 1, createdAt: -1 }                            │
│ 4. { isEscalated: 1, slaDueDate: 1 }                        │
└─────────────────────────────────────────────────────────────┘
```

---

### 5. Detailed Component Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Citizen
    participant Client as React 19 Frontend
    participant API as Express API Server
    participant Vector as FAISS Vector Store
    participant Gemini as Google Gemini API
    participant DB as MongoDB
    participant Socket as Socket.IO Hub

    Citizen->>Client: Fills complaint form & clicks Submit
    Client->>API: POST /api/complaints (JWT Auth)
    API->>API: Validate input & verify JWT token
    
    par Vector Search & AI Triage
        API->>Vector: similaritySearchWithScore(query, k=5)
        Vector-->>API: Return candidates & scores (L2 distance)
        API->>Gemini: generateContent(Structured JSON Prompt)
        Gemini-->>API: Return { summary, departmentCode }
    end
    
    API->>DB: insertOne(Complaint document with 2dsphere location)
    DB-->>API: Document saved (_id returned)
    
    API->>Vector: addTexts([title + desc], [metadata])
    API->>Socket: io.emit('complaint_created', payload)
    Socket-->>Client: Real-time event push to active clients
    
    API-->>Client: HTTP 201 Created (JSON Response)
    Client-->>Citizen: Renders confirmation & map pin
```
