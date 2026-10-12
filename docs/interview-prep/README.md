# SmartCivic Interview Preparation

This folder contains project-specific interview preparation for SmartCivic, an AI-assisted civic complaint management platform.

## Guides

1. [Project overview](project-overview.md)
2. [Database and data modeling](database.md)
3. [Architecture](architecture.md)
4. [System design](system-design.md)
5. [LLMs and AI](llms.md)
6. [AI and RAG](ai-rag.md)
7. [General interview questions](general-questions.md)
8. [Security, testing, and operations](security-testing-operations.md)
9. [HLD diagram](hld.svg)
10. [LLD diagram](lld.svg)
11. [Editable Mermaid diagrams](architecture-diagrams.md)

## How to use this pack

Each guide contains at least 10 questions. Answers are written from different interview perspectives: product, frontend, backend, database, AI/ML, DevOps, security, and system design. Code snippets are intentionally small and point to the implementation pattern used by the project.

## Verified stack

- Frontend: React 19, Vite, Redux Toolkit, React Router, Tailwind CSS, Leaflet, Socket.IO client
- Backend: Node.js, Express 5, Mongoose, JWT, Multer, Socket.IO
- Data: MongoDB through Mongoose, FAISS vector stores, local PDF policy files
- AI: Google Gemini, Hugging Face Transformers embeddings, LangChain text splitting/vector-store adapters
- Operations: API rate limiting, in-memory caching, cron-based escalation service, centralized error handling

## Important interview framing

Some parts are suitable for a local prototype but need hardening for production. Examples include in-memory caches, a single-process Socket.IO server, local FAISS persistence, and the current API-key-based Gemini integration. The answers call out these tradeoffs explicitly.
