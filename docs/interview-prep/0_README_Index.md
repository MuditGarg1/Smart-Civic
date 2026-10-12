# Master Index & Interview Preparation Guide
## SmartCivic - AI-Powered Municipal Grievance & Civic Management Platform

Welcome to the **Interview Q&A Guide** for **SmartCivic**. This directory contains 10 structured, comprehensive Markdown documents designed to prepare you for technical interviews across **System Design, Database Architecture, Machine Learning / AI / RAG, System Architecture, Scalability, and Behavioral Questions**.

---

## 📁 Directory Structure & File Map

| File Name | Topic Coverage | Key Focus Areas |
| :--- | :--- | :--- |
| 📍 [0_README_Index.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/0_README_Index.md) | **Master Index & Strategy** | Table of contents, interview cheatsheet, STAR framework strategy, key metrics summary. |
| 🗄️ [1_Database_Related.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/1_Database_Related.md) | **Database & Persistence** | MongoDB/Mongoose schemas, compound indexes, geospatial `2dsphere` indexes, aggregation pipelines, atomicity, idempotency. |
| 🚀 [2_Project_Overview.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/2_Project_Overview.md) | **Project Overview & STAR** | High-level summary, product vision, citizen-to-officer workflow, SLA tracking, key technical challenges. |
| 🏗️ [3_Architecture.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/3_Architecture.md) | **System Architecture** | Express.js backend, React 19 / Vite frontend, Socket.IO real-time websockets, LangChain AI pipeline, background cron jobs. |
| 🧠 [4_AI_RAG.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/4_AI_RAG.md) | **AI, RAG & Vector Search** | Google Gemini 1.5 Flash triage, HuggingFace embeddings (`Xenova/all-MiniLM-L6-v2`), FAISS vector store, duplicate detection, grounded RAG chatbot. |
| 📐 [5_System_Design_HLD_LLD.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/5_System_Design_HLD_LLD.md) | **System Design HLD & LLD** | High-Level Design (HLD) and Low-Level Design (LLD) specs, sequence diagrams, latency budgets, state machines, domain boundaries. |
| ❓ [6_General_Questions.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/6_General_Questions.md) | **General & Behavioral Q&A** | Behavioral questions, STAR responses, technical trade-offs, debugging hardest bugs, MVP feature cuts. |
| 🖼️ [7_HLD_LLD_Diagrams.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/7_HLD_LLD_Diagrams.md) | **HLD & LLD Diagrams** | Embedded visual diagrams (`hld.svg`, `lld.svg`), Mermaid flowcharts, ASCII architecture data flows, step-by-step traces. |
| ⚡ [8_Scalability_Fault_Tolerance.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/8_Scalability_Fault_Tolerance.md) | **Scalability & Resilience** | Horizontal scaling, Socket.IO Redis adapter, database read replicas, circuit breakers for Gemini API, rate limiting. |
| 🛡️ [9_Security_Testing_Operations.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/9_Security_Testing_Operations.md) | **Security, Testing & Ops** | JWT auth, Role-Based Access Control (RBAC), OWASP defenses, prompt injection protection, automated testing, observability. |

---

## 🎯 How to Use This Preparation Guide

1. **For System Design Rounds:** Focus on [3_Architecture.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/3_Architecture.md), [5_System_Design_HLD_LLD.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/5_System_Design_HLD_LLD.md), [7_HLD_LLD_Diagrams.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/7_HLD_LLD_Diagrams.md), and [8_Scalability_Fault_Tolerance.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/8_Scalability_Fault_Tolerance.md).
2. **For Database / Backend Rounds:** Review [1_Database_Related.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/1_Database_Related.md) for MongoDB indexing strategies, `$near` geospatial queries, atomic updates (`$addToSet`), and transaction bounds.
3. **For AI / RAG / LLM Rounds:** Review [4_AI_RAG.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/4_AI_RAG.md) for Gemini 1.5 Flash zero-shot classification, FAISS vector indexing, L2 distance to Cosine Similarity math, and grounded policy RAG architecture.
4. **For Initial Screening & Behavioral Rounds:** Master the 30-second elevator pitch in [0_README_Index.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/0_README_Index.md) and STAR answers in [2_Project_Overview.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/2_Project_Overview.md) & [6_General_Questions.md](file:///c:/Users/mudit/OneDrive/Desktop/SmartCivic/docs/interview-prep/6_General_Questions.md).

---

## ⚡ 30-Second Elevator Pitch

> *"SmartCivic is an enterprise-grade, AI-powered municipal grievance management platform that bridges the gap between citizens, department officers, and city administrators.*
>
> *Built on Node.js/Express, MongoDB, and React 19 with Redux Toolkit, it features automated complaint triage using Google Gemini 1.5 Flash, vector similarity search via LangChain and FAISS (`all-MiniLM-L6-v2`) for real-time duplicate complaint detection, and a grounded RAG chatbot for civic policy inquiries.*
>
> *It supports real-time status updates via Socket.IO, interactive GIS heatmaps using Leaflet, automated SLA breach escalation background workers (`node-cron`), and role-based access control across Citizen, Officer, Department Head, and Super Admin personas."*

---

## 📊 Core System Metrics to Memorize

- **Target API Latency:** `< 100ms` for standard CRUD routes; `< 200ms` for cached AI classification; `< 1.5s` for cold LLM generation.
- **Duplicate Detection Threshold:** Cosine Similarity $\ge 0.85$ calculated from FAISS L2 distance score $S$: $\text{cos\_sim} = 1 - \frac{S}{2}$.
- **Supported User Roles:** `citizen`, `officer`, `dept_admin`, `super_admin`.
- **Supported Roles & Departments:** Solid Waste Management (`SWM`), Water Supply (`WTR`), Roads & Infrastructure (`RND`), Electricity (`ELE`), Health & Sanitation (`SAN`).
- **SLA Breach Threshold:** Automated background worker runs every 15 minutes to flag complaints exceeding target resolution hours based on severity (Critical: 24h, High: 48h, Medium: 72h, Low: 120h).
- **Tech Stack:** Node.js, Express 5, MongoDB / Mongoose 9, React 19, Redux Toolkit, Socket.IO 4.8, Leaflet, LangChain, FAISS Node, Google Gemini 1.5 Flash.
