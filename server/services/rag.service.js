const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const pdfParse = require('pdf-parse');
const { RecursiveCharacterTextSplitter } = require('@langchain/textsplitters');
const { FaissStore } = require('@langchain/community/vectorstores/faiss');
const { HuggingFaceTransformersEmbeddings } = require('@langchain/community/embeddings/huggingface_transformers');
const { callHuggingFaceChat, isHuggingFaceConfigured } = require('./huggingface.service');
const { callGroqChat, isGroqConfigured } = require('./groq.service');
const Complaint = require('../models/Complaint');
const Department = require('../models/Department');

const PDF_DIR = path.join(__dirname, '../data/policies');
const RAG_VECTOR_STORE_PATH = path.join(__dirname, '../vectorstore/rag');

let embeddings;
let vectorStore;

// ─── Response Cache (in-memory, persists for session) ─────────────────────────
const responseCache = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

const getCached = (key) => {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
};

const setCache = (key, value) => {
  responseCache.set(key, { value, timestamp: Date.now() });
};

// ─── Initialize AI Providers ───────────────────────────────────────────────────
if (isHuggingFaceConfigured()) {
  console.log('✅ Hugging Face AI initialized for RAG service (Free Serverless).');
} else {
  console.log('ℹ️  HF_TOKEN not set. Set HF_TOKEN in server/.env for free Hugging Face AI chat.');
}

// ─── Built-in Knowledge Base ───────────────────────────────────────────────────
const KNOWLEDGE_BASE = {
  departments: {
    road: 'PWD (Public Works Department) handles all road-related issues: potholes, broken roads, road cracks, bridge damage, and road waterlogging. Helpline: 1800-11-4565',
    pothole: 'Potholes are handled by the PWD (Public Works Department). You can report via SmartCivic and it will be automatically routed. SLA: 7 working days for repair, 24 hours for temporary filling on major roads. Helpline: 1800-11-4565',
    water: 'Water issues are handled by Jal Board / Jal Shakti. This includes water leakage, supply issues, sewage overflow, and contaminated water. Helpline: 1916',
    electricity: 'Electricity issues are handled by DISCOM (Distribution Company). This includes broken street lights, electric pole damage, fallen wires, and power outages. Helpline: 19123',
    sanitation: 'Sanitation & garbage issues are handled by the Municipal Corporation Sanitation Wing. This includes garbage overflow, illegal dumping, and dirty public toilets. Helpline: 1533',
    drainage: 'Drainage and flooding issues are handled by the Storm Water Drain Department. This covers blocked drains, flooding, waterlogging, open manholes, and sewage backflow. Helpline: 1800-11-3399',
    parks: 'Parks & gardens issues are handled by the Horticulture Department. This covers broken equipment, grass maintenance, garbage in parks, and encroachments. Helpline: 1800-11-3322',
    traffic: 'Traffic issues are handled by the Traffic Engineering Cell & Traffic Police. This covers broken signals, missing sign boards, road marking issues, and illegal parking. Helpline: 100',
    infrastructure: 'Public infrastructure issues (bus stops, benches, traffic signals, footpaths) are handled by the Urban Local Body (ULB) Infrastructure Wing. Helpline: 1800-11-8500',
    others: 'For issues not covered by specific departments, contact CPGRAMS Grievance Cell. Helpline: 1800-11-0001',
  },
  process: {
    submit: 'To submit a complaint (4-step form): 1) Click "Report Issue" (or "Report New Issue") from your dashboard. 2) Step 1 (Issue Details): Enter title, description, optional contact phone, and upload at least 1 photo. 3) Step 2 (Set Location): Capture GPS or click on the Leaflet map to pin the location (auto-fills area, city, state, pincode). 4) Step 3 (Classification): AI auto-predicts the category and sub-category (you can override manually) and checks for similar existing complaints. 5) Step 4 (Review & Submit): Review details and submit to auto-route to the right department.',
    track: 'To track your complaint: Go to "My Complaints" from the sidebar and click any complaint to view its Status Pipeline (Submitted → Under Review → Assigned → Inspection Scheduled → Work In Progress → Resolved → Closed) and full timeline. You also receive real-time in-app notifications at every status change.',
    escalate: 'Complaints auto-escalate automatically (there is NO manual Escalate button and NO citizen comment thread). A background cron job checks every 2 hours: Level 1 (after 3 days in pending/assigned_dept): Escalated to Department Admin. Level 2 (after 7 days unresolved): Escalated to Super Admin, status set to "escalated", priority raised to "high". Level 3 (after 15 days): Marked Level 3 and priority raised to "critical". Citizens can also boost priority faster via community Support upvotes (10+ votes → High, 20+ → Medium from Low, 50+ votes → Critical) or call the department helpline with their CMP-YYYY-XXXXXX ID.',
    resolve: 'When an officer marks your complaint as resolved (with completion proof photos), you get a notification. Open the complaint detail page, review the Resolution Proof photos, select a 1–5 star rating, enter your feedback/remarks, and click "Verify & Rate Resolution" to close the ticket. (Note: there is no "Reject Resolution" button in the citizen panel; if an issue persists, you can mention it in your feedback or report a new follow-up issue.)',
    duplicate: 'During Step 3 of filing a complaint, SmartCivic runs FAISS semantic similarity search on your title and description. If similar complaints exist, it shows them so you can upvote an existing ticket instead of creating a duplicate—or you can still proceed to submit if your issue is a separate problem.',
  },
  sla: {
    critical: 'Critical priority (safety risk): Target response within 24 hours, resolution within 3 days.',
    high: 'High priority: Target start within 48 hours, resolution within 7 days.',
    medium: 'Medium priority: Target response within 5 days, resolution within 14 days.',
    low: 'Low priority: Target response within 7 days, resolution within 21 days.',
    general: 'SLA target timelines: Critical=3 days, High=7 days, Medium=14 days, Low=21 days. Additionally, automated cron escalation triggers at 3 days (Level 1 → Dept Admin), 7 days (Level 2 → Super Admin, High priority), and 15 days (Level 3 → Critical).',
  },
  general: {
    login: 'You can login to SmartCivic using your registered email and password. Demo accounts are available on the login page for testing all 4 roles (Citizen, Field Officer, Dept Admin, Super Admin) with password: Admin@123.',
    complaint_id: 'Every complaint gets a unique ID in the format CMP-YYYY-XXXXXX (e.g., CMP-2026-000001). Use this ID to search, track, or reference your complaint.',
    notification: 'SmartCivic sends real-time in-app notifications (via the notification bell) whenever your complaint status changes, an officer is assigned, it is resolved, or it is escalated.',
    rating: 'After an officer marks a complaint Resolved, the citizen rates the service 1–5 stars and submits feedback via "Verify & Rate Resolution". This updates the officer\'s average rating and analytics.',
    ai_classify: 'SmartCivic uses **AI auto-classification** powered by Groq / HuggingFace models (with an instant offline rule-based fallback). When you describe an issue, it:\n1. Predicts the best category (Road, Water, Electricity, etc.) and sub-category\n2. Auto-routes the complaint to the right department\n3. Generates a concise AI summary\n\nYou can always override the AI category manually before submitting.',
    map: 'The **GIS Live Map** (`/gis-map`) displays all active complaints on an interactive OpenStreetMap/Leaflet map with marker clustering, a **Heatmap View** toggle, a **Show/Hide Resolved Issues** toggle, **Map / Feed / Trending** tabs, and filters for Search (ID, Area, Pincode), Status, and Date Range.',
    gis: 'The **GIS Live Map** (`/gis-map`) displays all active complaints on an interactive OpenStreetMap/Leaflet map with marker clustering, a **Heatmap View** toggle, a **Show/Hide Resolved Issues** toggle, **Map / Feed / Trending** tabs, and filters for Search (ID, Area, Pincode), Status, and Date Range.',
    support: 'Any authenticated user can **Support (upvote)** a complaint using the thumbs-up button. Crossing vote thresholds automatically boosts priority (20+ votes moves Low → Medium, 10+ moves Medium → High, 50+ moves to Critical) and surfaces it in the Trending tab.',
  }
};

// ─── Smart Keyword Matching (No API needed) ────────────────────────────────────
const answerFromKnowledge = (query) => {
  const q = query.toLowerCase().trim();

  // ── Greeting ──
  if (q.match(/^(hi|hello|hey|namaste|good|greet|start|help me)/)) {
    return `Hello! I'm your SmartCivic AI Assistant. I can help you with:\n\n• **Raise a Complaint** – How to report any civic issue\n• **Track Complaint** – Check your complaint status\n• **Department routing** – Which dept handles your issue?\n• **SLA timelines** – How long resolution takes\n• **Helpline numbers** – Direct contacts for departments\n\nWhat can I help you with today?`;
  }

  // ── SLA / Time questions (checked FIRST to avoid being shadowed by broader rules) ──
  if (
    q.includes('sla') || q.includes('service level') ||
    q.includes('how long') || q.includes('how much time') ||
    q.includes('time to resolve') || q.includes('time taken') ||
    q.includes('days to resolve') || q.includes('deadline') ||
    q.includes('when will') || q.includes('how many days') ||
    (q.includes('time') && q.includes('resolv')) ||
    (q.includes('take') && q.includes('resolv')) ||
    (q.includes('time') && q.includes('complaint'))
  ) return KNOWLEDGE_BASE.sla.general;

  if (q.includes('critical') || q.includes('emergency') || q.includes('urgent')) return KNOWLEDGE_BASE.sla.critical;
  if (q.includes('high priority')) return KNOWLEDGE_BASE.sla.high;
  if (q.includes('medium') || q.includes('normal priority')) return KNOWLEDGE_BASE.sla.medium;
  if (q.includes('low priority')) return KNOWLEDGE_BASE.sla.low;

  // ── Escalation (checked before resolve to catch 'not resolved / delay') ──
  if (
    q.includes('escalat') || q.includes('not resolved') ||
    q.includes('no action') || q.includes('delay') ||
    q.includes('supervisor') || q.includes('commissioner') ||
    q.includes('deadline missed') || q.includes('no response')
  ) return KNOWLEDGE_BASE.process.escalate;

  // ── Resolve / Verify ──
  if (
    q.includes('resolv') || q.includes('verif') ||
    q.includes('mark as done') || q.includes('rate the') ||
    q.includes('close complaint') || q.includes('complaint closed')
  ) return KNOWLEDGE_BASE.process.resolve;

  // ── Track / Status ──
  if (
    q.includes('track') || q.includes('complaint status') ||
    q.includes('where is my') || q.includes('my complaint') ||
    q.includes('check complaint') || q.includes('complaint update') ||
    q.includes('pending complaint') || q.includes('current status') ||
    (q.includes('check') && q.includes('complaint'))
  ) return KNOWLEDGE_BASE.process.track;

  // ── Duplicate ──
  if (
    q.includes('duplicate') || q.includes('already reported') ||
    q.includes('same issue') || q.includes('existing complaint') ||
    q.includes('already filed') || q.includes('same problem')
  ) return KNOWLEDGE_BASE.process.duplicate;

  // ── Submit / Raise complaint (specific phrases only — no broad catch-alls) ──
  if (
    q.includes('how to submit') || q.includes('how do i report') ||
    q.includes('file a complaint') || q.includes('new complaint') ||
    q.includes('how to report') || q.includes('raise a complaint') ||
    q.includes('raise an issue') || q.includes('raise complaint') ||
    q.includes('register a complaint') || q.includes('lodge a complaint') ||
    q.includes('submit a complaint') || q.includes('submit complaint') ||
    q.includes('register issue') || q.includes('report a problem') ||
    q.includes('report an issue') || q.includes('how can i raise') ||
    q.includes('how can i report') || q.includes('how can i file') ||
    q.includes('how can i submit') || q.includes('how do i raise') ||
    q.includes('how do i file') || q.includes('how to file') ||
    q.includes('how to use') || q.includes('how does this work') ||
    q.includes('how do i use') || q.includes('steps to report') ||
    q.includes('how to raise') || q.includes('want to complain') ||
    q.includes('through this website') || q.includes('through this app')
  ) return KNOWLEDGE_BASE.process.submit;

  // ── Department questions ──
  if (q.includes('pothole') || (q.includes('road') && q.includes('crack'))) return KNOWLEDGE_BASE.departments.pothole;
  if (q.includes('road') || q.includes('bridge') || q.includes('pwd') || q.includes('highway')) return KNOWLEDGE_BASE.departments.road;
  if (q.includes('water') || q.includes('jal') || q.includes('sewage') || q.includes('leakage') || q.includes('pipe')) return KNOWLEDGE_BASE.departments.water;
  if (q.includes('electric') || q.includes('street light') || q.includes('wire') || q.includes('power') || q.includes('discom')) return KNOWLEDGE_BASE.departments.electricity;
  if (q.includes('sanit') || q.includes('garbage') || q.includes('waste') || q.includes('dump') || q.includes('toilet') || q.includes('sweeping')) return KNOWLEDGE_BASE.departments.sanitation;
  if (q.includes('drain') || q.includes('flood') || q.includes('manhole') || q.includes('waterlog') || q.includes('stagnant')) return KNOWLEDGE_BASE.departments.drainage;
  if (q.includes('park') || q.includes('garden') || q.includes('tree') || q.includes('horticulture') || q.includes('grass')) return KNOWLEDGE_BASE.departments.parks;
  if (q.includes('traffic') || q.includes('signal') || q.includes('sign board') || q.includes('zebra crossing')) return KNOWLEDGE_BASE.departments.traffic;
  if (q.includes('bus stop') || q.includes('footpath') || q.includes('bench') || q.includes('infrastructure') || q.includes('pavement')) return KNOWLEDGE_BASE.departments.infrastructure;

  // ── General questions ──
  if (q.includes('login') || q.includes('sign in') || q.includes('account') || q.includes('password') || q.includes('demo')) return KNOWLEDGE_BASE.general.login;
  if (q.includes('complaint id') || q.includes('cmp-') || q.includes('unique id') || q.includes('ticket number')) return KNOWLEDGE_BASE.general.complaint_id;
  if (q.includes('notif') || q.includes('alert') || q.includes('email') || q.includes('sms')) return KNOWLEDGE_BASE.general.notification;
  if (q.includes('rating') || q.includes('rate') || q.includes('feedback') || q.includes('review') || q.includes('star')) return KNOWLEDGE_BASE.general.rating;
  if (q.includes('ai') || q.includes('auto') || q.includes('classify') || q.includes('auto-fill')) return KNOWLEDGE_BASE.general.ai_classify;
  if (q.includes('map') || q.includes('gis') || q.includes('location on map')) return KNOWLEDGE_BASE.general.map;
  if (q.includes('support') || q.includes('upvote') || q.includes('vote') || q.includes('thumbs')) return KNOWLEDGE_BASE.general.support;

  // ── Catch-all for department listing ──
  if (q.includes('department') || q.includes('dept') || q.includes('which department')) {
    return `SmartCivic routes complaints to **9 departments**:\n\n1. **PWD** – Roads, Potholes, Bridges (1800-11-4565)\n2. **Jal Board** – Water supply, Sewage (1916)\n3. **DISCOM** – Electricity, Street Lights (19123)\n4. **Sanitation Wing** – Garbage, Waste (1533)\n5. **Storm Water Dept** – Drainage, Flooding (1800-11-3399)\n6. **Horticulture** – Parks, Gardens (1800-11-3322)\n7. **Traffic Cell** – Signals, Parking (100)\n8. **ULB Infrastructure** – Bus stops, Footpaths (1800-11-8500)\n9. **CPGRAMS** – Other issues (1800-11-0001)\n\nOur AI auto-classifies your complaint to the right department!`;
  }

  return null; // No keyword match found
};

// ─── RAG Init ──────────────────────────────────────────────────────────────────
const initRAG = async () => {
  try {
    if (!embeddings) {
      embeddings = new HuggingFaceTransformersEmbeddings({
        modelName: 'Xenova/all-MiniLM-L6-v2',
      });
    }

    if (!fs.existsSync(RAG_VECTOR_STORE_PATH)) {
      fs.mkdirSync(RAG_VECTOR_STORE_PATH, { recursive: true });
    }

    try {
      vectorStore = await FaissStore.load(RAG_VECTOR_STORE_PATH, embeddings);
      console.log('✅ Loaded existing RAG FAISS store');
    } catch (e) {
      console.log('No existing RAG FAISS store, building from PDFs...');
      await buildRagStore();
    }
  } catch (err) {
    console.error('Failed to init RAG vector store:', err.message);
  }
};

const buildRagStore = async () => {
  try {
    if (!fs.existsSync(PDF_DIR)) {
      fs.mkdirSync(PDF_DIR, { recursive: true });
      vectorStore = await FaissStore.fromTexts(['initialization'], [{ source: 'init' }], embeddings);
      await vectorStore.save(RAG_VECTOR_STORE_PATH);
      return;
    }

    const files = fs.readdirSync(PDF_DIR).filter(f => f.endsWith('.pdf'));
    if (files.length === 0) {
      vectorStore = await FaissStore.fromTexts(['initialization'], [{ source: 'init' }], embeddings);
      await vectorStore.save(RAG_VECTOR_STORE_PATH);
      return;
    }

    const texts = [];
    const metadatas = [];

    for (const file of files) {
      const dataBuffer = fs.readFileSync(path.join(PDF_DIR, file));
      const data = await pdfParse(dataBuffer);
      const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 });
      const chunks = await splitter.splitText(data.text);
      for (const chunk of chunks) {
        texts.push(chunk);
        metadatas.push({ source: file });
      }
    }

    if (texts.length > 0) {
      vectorStore = await FaissStore.fromTexts(texts, metadatas, embeddings);
      await vectorStore.save(RAG_VECTOR_STORE_PATH);
      console.log(`✅ RAG Store built from ${files.length} PDFs`);
    }
  } catch (err) {
    console.error('Error building RAG store:', err.message);
  }
};

// ─── Live Database Context Builder ────────────────────────────────────────────
const buildUserContext = async (query, user) => {
  if (mongoose.connection.readyState !== 1) return '';

  const parts = [];
  try {
    // 1. Specific complaint ID lookup if mentioned (e.g. CMP-2026-000001)
    const idMatch = query.match(/CMP-\d{4}-\d+/i);
    if (idMatch) {
      const ticketId = idMatch[0].toUpperCase();
      const ticket = await Complaint.findOne({ complaintId: ticketId })
        .populate('department', 'name code')
        .populate('assignedOfficer', 'name')
        .lean();

      if (ticket) {
        const canView =
          !user ||
          user.role === 'super_admin' ||
          user.role === 'dept_admin' ||
          (user.role === 'officer' && ticket.assignedOfficer?._id?.toString() === user._id?.toString()) ||
          (user.role === 'citizen' && ticket.citizen?.toString() === user._id?.toString());

        if (canView) {
          parts.push(
            `Looked-up Ticket ${ticket.complaintId}: "${ticket.title}" | Category: ${ticket.category} | Status: ${ticket.status} | Priority: ${ticket.priority} | Dept: ${ticket.department?.name || 'Unassigned'} | Officer: ${ticket.assignedOfficer?.name || 'Unassigned'} | Area: ${ticket.location?.area || 'N/A'}, ${ticket.location?.city || ''} | Support Votes: ${ticket.supportCount || 0}`
          );
        }
      } else {
        parts.push(`Ticket ${ticketId} was not found in the database.`);
      }
    }

    // 2. Logged-in user summary & recent complaints
    if (user) {
      parts.push(`Current User: ${user.name} (Role: ${user.role})`);

      const filter = {};
      if (user.role === 'citizen') filter.citizen = user._id;
      else if (user.role === 'officer') filter.assignedOfficer = user._id;
      else if (user.role === 'dept_admin') filter.department = user.department?._id || user.department;

      const recent = await Complaint.find(filter)
        .select('complaintId title category status priority createdAt')
        .populate('department', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean();

      if (recent.length > 0) {
        const list = recent
          .map(c => `- ${c.complaintId}: "${c.title}" [${c.status}, priority: ${c.priority}, dept: ${c.department?.name || 'Routing'}]`)
          .join('\n');
        parts.push(`User's Recent Complaints (${recent.length} shown):\n${list}`);
      } else if (user.role === 'citizen') {
        parts.push('This citizen has not submitted any complaints yet.');
      }
    }

    // 3. Active departments from DB
    const depts = await Department.find({ isActive: true }).select('name code fullName contactPhone').lean();
    if (depts.length > 0) {
      parts.push(
        `Active Departments:\n${depts.map(d => `- ${d.name} (${d.code}): ${d.fullName}${d.contactPhone ? ` | Helpline: ${d.contactPhone}` : ''}`).join('\n')}`
      );
    }
  } catch (err) {
    console.warn('Could not build live DB context:', err.message);
  }

  return parts.join('\n\n');
};

// ─── Main Chatbot Function ─────────────────────────────────────────────────────
const askCivicAssistant = async (query, { user = null, history = [] } = {}) => {
  const groqReady = isGroqConfigured();
  const hfReady = isHuggingFaceConfigured();

  // 1. Retrieve RAG context from Vector Store (FAISS) & Knowledge Base
  let contextTexts = Object.values(KNOWLEDGE_BASE).map(cat => Object.values(cat).join('\n')).join('\n\n');
  const citations = [];

  if (vectorStore) {
    try {
      const results = await vectorStore.similaritySearch(query, 3);
      const ragContext = results.filter(r => r.metadata?.source !== 'init').map(r => r.pageContent).join('\n\n');
      if (ragContext.trim().length > 50) {
        contextTexts = ragContext + '\n\n' + contextTexts;
      }
      for (const res of results) {
        if (res.metadata?.source && res.metadata.source !== 'init' && !citations.includes(res.metadata.source)) {
          citations.push(res.metadata.source);
        }
      }
    } catch (e) {
      console.warn('Vector store search failed:', e.message);
    }
  }

  // 2. Gather live user/ticket/department context from MongoDB
  const liveContext = await buildUserContext(query, user);

  const systemPrompt = `You are SmartCivic's professional Civic Assistant — an AI support agent strictly for SmartCivic, an Indian municipal grievance redressal platform.

Domain & Guardrails (STRICT):
- ONLY answer questions related to SmartCivic, civic/municipal problems (roads, potholes, water supply/water pressure, electricity, sanitation, drainage, parks, traffic, public infrastructure), filing/tracking/escalating complaints, SLA timelines, departments, and helplines.
- If the user asks about ANYTHING off-topic (e.g., travel routes between cities, personal/mental stress or "handling pressure", general knowledge, coding, entertainment, etc.), DO NOT answer the off-topic question. Politely decline in 1–2 sentences and redirect them to how you can help with civic issues on SmartCivic. (If a word like "pressure" is ambiguous, you may briefly ask if they are facing a *water pressure* issue to report.)
- Never invent UI buttons, features, complaint statuses, ticket IDs, or helpline numbers that are not explicitly mentioned in the context below (for example, do NOT invent a manual "Escalate" button or comment box if not supported).

How to Assist:
- Converse naturally and professionally in your own words — do not paste robotic canned templates.
- If a civic issue is vague, ask 1–2 short clarifying questions (e.g., location, severity) so you can guide them or help draft a clear complaint title and description.
- If the user asks about their own complaints or a ticket ID (e.g., CMP-2026-...), use the Live Platform Context below to give accurate status, priority, and next steps.
- Remember conversation history and keep responses concise and well-structured using plain Markdown bullet points or numbered lists (avoid HTML tags like <br> and avoid wide tables).

${liveContext ? `Live Platform Context:\n${liveContext}\n\n` : ''}Reference Knowledge Base & Policy Docs:
${contextTexts}`;

  // 3. Try Groq AI first (Llama 3.3 70B — primary generative conversational model)
  if (groqReady) {
    try {
      console.log('🤖 Sending query to Groq AI (Llama 3.3)...');
      const groqReply = await callGroqChat({
        systemPrompt,
        userPrompt: query,
        history,
        maxTokens: 700,
        temperature: 0.5
      });

      if (groqReply) {
        return { answer: groqReply, citations, provider: 'groq' };
      }
    } catch (groqErr) {
      console.warn('⚠️ Groq AI query failed, falling back:', groqErr.message);
    }
  }

  // 4. Try Hugging Face (secondary generative fallback)
  if (hfReady) {
    try {
      console.log('🤖 Sending query to Hugging Face chat model...');
      const hfReply = await callHuggingFaceChat({
        systemPrompt,
        userPrompt: query,
        history,
        maxTokens: 600,
        temperature: 0.5
      });

      if (hfReply) {
        return { answer: hfReply, citations, provider: 'huggingface' };
      }
    } catch (hfErr) {
      console.warn('⚠️ Hugging Face query failed, falling back to offline KB:', hfErr.message);
    }
  }

  // 5. Keyword Knowledge Base fallback (only when LLM providers are unavailable/offline)
  const keywordAnswer = answerFromKnowledge(query);
  if (keywordAnswer) {
    console.log('🔑 Serving fallback response from keyword match (LLM unavailable)');
    return { answer: keywordAnswer, citations, provider: 'knowledge_base' };
  }

  // 6. Final Offline fallback
  console.log('ℹ️  Serving response from offline civic knowledge base');
  return {
    answer: `I'm currently in offline mode, so I can't generate a custom response right now. Here are quick civic helplines and options:\n\n` +
      `• **Roads & Potholes**: PWD (1800-11-4565)\n` +
      `• **Water & Sewage**: Jal Board (1916)\n` +
      `• **Electricity & Street Lights**: DISCOM (19123)\n` +
      `• **Garbage & Sanitation**: Sanitation Wing (1533)\n` +
      `• **Drainage & Floods**: Storm Water Dept (1800-11-3399)\n\n` +
      `You can also report or track complaints directly from your SmartCivic dashboard.`,
    citations: [],
    provider: 'offline_knowledge'
  };
};

// Initialize
initRAG();

module.exports = { askCivicAssistant, buildRagStore };
