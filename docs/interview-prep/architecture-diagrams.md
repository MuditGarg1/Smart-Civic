# Editable Architecture Diagrams

The rendered images are [HLD](hld.svg) and [LLD](lld.svg). The Mermaid definitions below are editable in Mermaid-compatible viewers.

## HLD

```mermaid
flowchart LR
  Citizen[Citizen / Officer / Admin Browser] --> SPA[React + Vite SPA]
  SPA --> REST[Express REST API]
  SPA <--> WS[Socket.IO]
  REST --> Auth[JWT Auth + RBAC]
  REST --> Controllers[Controllers]
  Controllers --> Services[Complaint / Routing / Escalation]
  Services --> Mongo[(MongoDB / Mongoose)]
  Services --> Uploads[(Uploads / Object Storage)]
  Services --> AI[Gemini + AI Services]
  AI --> Vectors[(FAISS Vector Stores)]
  AI --> Policies[Policy PDFs]
  WS --> Rooms[User and Department Rooms]
```

## LLD complaint and assistant paths

```mermaid
sequenceDiagram
  participant UI as React UI
  participant API as Express route
  participant Auth as protect middleware
  participant C as Controller
  participant S as AI/RAG service
  participant V as FAISS
  participant L as Gemini
  participant DB as MongoDB
  UI->>API: POST /api/ai/chat
  API->>Auth: Verify JWT
  Auth->>C: Authenticated request
  C->>S: askCivicAssistant(message)
  S->>V: Similarity search
  V-->>S: Policy chunks + metadata
  S->>L: Grounded prompt
  L-->>S: Answer + citations
  S-->>C: Result or keyword fallback
  C-->>UI: JSON response

  UI->>API: POST /api/complaints
  API->>Auth: Verify JWT
  Auth->>C: Authenticated request
  C->>DB: Create complaint + timeline
  C-->>UI: Complaint ID
  C->>S: Classify / route asynchronously
  S->>DB: Save prediction and department
  C->>UI: Socket.IO room event
```
