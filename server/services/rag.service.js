const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const { RecursiveCharacterTextSplitter } = require('@langchain/textsplitters');
const { FaissStore } = require('@langchain/community/vectorstores/faiss');
const { HuggingFaceTransformersEmbeddings } = require('@langchain/community/embeddings/huggingface_transformers');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { callHuggingFaceChat, isHuggingFaceConfigured } = require('./huggingface.service');
const { callGroqChat, isGroqConfigured } = require('./groq.service');

const PDF_DIR = path.join(__dirname, '../data/policies');
const RAG_VECTOR_STORE_PATH = path.join(__dirname, '../vectorstore/rag');

let embeddings;
let vectorStore;
let genAI;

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

// ─── Rate Limit Tracker ────────────────────────────────────────────────────────
let lastApiCallTime = 0;
let consecutiveErrors = 0;
const MIN_CALL_INTERVAL_MS = 3000; // wait at least 3s between API calls

const canCallApi = () => {
  if (consecutiveErrors >= 3) return false; // circuit breaker
  const now = Date.now();
  return (now - lastApiCallTime) >= MIN_CALL_INTERVAL_MS;
};

const trackApiSuccess = () => {
  lastApiCallTime = Date.now();
  consecutiveErrors = 0;
};

const trackApiError = () => {
  lastApiCallTime = Date.now();
  consecutiveErrors++;
  if (consecutiveErrors >= 3) {
    console.warn('⚠️  Gemini API circuit breaker tripped. Cooling down for 60s...');
    setTimeout(() => { consecutiveErrors = 0; }, 60 * 1000);
  }
};

// ─── Initialize AI Providers ───────────────────────────────────────────────────
if (isHuggingFaceConfigured()) {
  console.log('✅ Hugging Face AI initialized for RAG service (Free Serverless).');
} else {
  console.log('ℹ️  HF_TOKEN not set. Set HF_TOKEN in server/.env for free Hugging Face AI chat.');
}

if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_api_key_here') {
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log('✅ Gemini AI initialized as secondary backup provider.');
  } catch (e) {
    console.warn('⚠️  Could not initialize Gemini:', e.message);
  }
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
    submit: 'To submit a complaint: 1) Click "Report Issue" from your dashboard. 2) Describe the issue with title and description. 3) Upload a photo as proof. 4) Pin the location on the map. 5) Our AI will auto-classify the department. 6) Review and submit!',
    track: 'To track your complaint: Go to "My Complaints" from the sidebar. Each complaint shows its current status and a full timeline. You also receive real-time notifications at every status change.',
    escalate: 'Complaints auto-escalate if not addressed within SLA. Level 1 (after SLA breach): Escalated to Department Supervisor. Level 2 (after 7 days): Escalated to Municipal Commissioner. You can view escalation status in the complaint detail page.',
    resolve: 'When an officer marks your complaint as resolved, you get a notification. Review the proof photos uploaded by the officer. If satisfied, click "Verify & Close" and rate the service 1-5 stars. If not satisfied, click "Reject Resolution" and it will be reopened with higher priority.',
    duplicate: 'If someone already reported the same issue, SmartCivic will show it during submission. Instead of filing a duplicate, click "I face this too" to add your vote. This increases the complaint priority and aggregates support count.',
  },
  sla: {
    critical: 'Critical priority (safety risk): Work must begin within 24 hours, resolve within 3 days.',
    high: 'High priority: Must start within 48 hours, resolve within 7 days.',
    medium: 'Medium priority: Must respond within 5 days, resolve within 14 days.',
    low: 'Low priority: Must respond within 7 days, resolve within 21 days.',
    general: 'SLA (Service Level Agreement) timelines: Critical=3 days, High=7 days, Medium=14 days, Low=21 days. Auto-escalation happens if these deadlines are missed.',
  },
  general: {
    login: 'You can login to SmartCivic using your registered email and password. Demo accounts are available on the login page for testing all roles (citizen, officer, dept admin, super admin). Password for demo accounts: Admin@123',
    complaint_id: 'Every complaint gets a unique ID in the format CMP-YYYY-XXXXXX (e.g., CMP-2026-000001). Use this ID to track your complaint or reference it in communications.',
    notification: 'SmartCivic sends you real-time notifications whenever your complaint status changes, when an officer is assigned, when it is resolved, and when it is escalated.',
    rating: 'After resolution, you rate the service on a 1-5 star scale. This rating affects the officer\'s performance metrics and department analytics.',
    ai_classify: 'SmartCivic uses **AI auto-classification** powered by Google Gemini. When you describe an issue, our AI:\n1. Reads your title and description\n2. Predicts the best category (Road, Water, Electricity etc.)\n3. Predicts the sub-category (e.g., Pothole, Water Leakage)\n4. Routes the complaint to the right department\n\nThis works even offline using a rule-based engine. You can always override the AI prediction manually.',
    map: 'The **GIS Live Map** shows all complaints pinned on an interactive map. You can filter by category, status, or priority. Each marker shows a popup with complaint details. It uses OpenStreetMap and Leaflet.js.',
    gis: 'The **GIS Live Map** shows all complaints pinned on an interactive map. You can filter by category, status, or priority. Each marker shows a popup with complaint details. It uses OpenStreetMap and Leaflet.js.',
    support: 'You can **support** a complaint by clicking the thumbs-up button. Each support vote increases the complaint priority. Complaints with high support count are shown in the Trending tab and get resolved faster.',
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

// ─── Main Chatbot Function ─────────────────────────────────────────────────────
const askCivicAssistant = async (query) => {
  const cacheKey = query.trim().toLowerCase();

  // 1. Check cache first (free, instant)
  const cached = getCached(cacheKey);
  if (cached) {
    console.log('📦 Serving chatbot response from cache');
    return cached;
  }

  // 2. Try smart keyword matching (free, instant)
  const keywordAnswer = answerFromKnowledge(query);
  if (keywordAnswer) {
    console.log('🔑 Serving chatbot response from keyword match');
    const result = { answer: keywordAnswer, citations: [], source: 'knowledge_base' };
    setCache(cacheKey, result);
    return result;
  }

  // 3. Check available AI providers
  const groqReady = isGroqConfigured();
  const hfReady = isHuggingFaceConfigured();
  const geminiReady = Boolean(genAI);

  // 4. Retrieve RAG context from Vector Store (FAISS) & Knowledge Base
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

  const systemPrompt = `You are a helpful and polite Civic Assistant for SmartCivic, an Indian municipal complaint management platform.
Answer the citizen's question clearly, intelligently, and concisely using the knowledge base below.
If the answer cannot be determined from the knowledge base, provide helpful guidance on how they can submit or track their civic complaint on SmartCivic.
Use bullet points where appropriate to make steps easy to follow.

Knowledge Base:
${contextTexts}`;

  // 5. Try Groq AI first (Ultra-fast, Llama 3.3 70B, 100% free with 14,400 req/day)
  if (groqReady) {
    try {
      console.log('🤖 Sending query to Groq AI (Llama 3.3)...');
      const groqReply = await callGroqChat({
        systemPrompt,
        userPrompt: query,
        maxTokens: 600,
        temperature: 0.3
      });

      if (groqReply) {
        const response = { answer: groqReply, citations, provider: 'groq' };
        setCache(cacheKey, response);
        return response;
      }
    } catch (groqErr) {
      console.warn('⚠️ Groq AI query failed, falling back to other providers:', groqErr.message);
    }
  }

  // 6. Try Hugging Face (Free tier)
  if (hfReady) {
    try {
      console.log('🤖 Sending query to Hugging Face chat model...');
      const hfReply = await callHuggingFaceChat({
        systemPrompt,
        userPrompt: query,
        maxTokens: 500,
        temperature: 0.3
      });

      if (hfReply) {
        const response = { answer: hfReply, citations, provider: 'huggingface' };
        setCache(cacheKey, response);
        return response;
      }
    } catch (hfErr) {
      console.warn('⚠️ Hugging Face query failed, trying secondary options:', hfErr.message);
    }
  }

  // 7. Try Gemini as fallback if available and within rate limits
  if (geminiReady && canCallApi()) {
    try {
      console.log('🤖 Sending query to Gemini (secondary)...');
      const prompt = `${systemPrompt}\n\nUser Question: ${query}\n\nProvide a clear, helpful answer:`;
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent(prompt);
      const text = result.response.text();

      trackApiSuccess();
      const response = { answer: text, citations, provider: 'gemini' };
      setCache(cacheKey, response);
      return response;
    } catch (geminiError) {
      trackApiError();
      console.warn('⚠️ Gemini API error:', geminiError.message);
    }
  }

  // 7. Offline Knowledge Base fallback (Always works, never crashes)
  console.log('ℹ️  Serving response from fallback civic knowledge base');
  return {
    answer: `SmartCivic handles civic complaints across municipal departments:\n\n` +
      `• **Roads & Potholes**: PWD (1800-11-4565)\n` +
      `• **Water & Sewage**: Jal Board (1916)\n` +
      `• **Electricity & Street Lights**: DISCOM (19123)\n` +
      `• **Garbage & Sanitation**: Sanitation Wing (1533)\n` +
      `• **Drainage & Floods**: Storm Water Dept (1800-11-3399)\n\n` +
      `You can report issues or track existing tickets directly from your SmartCivic dashboard.`,
    citations: [],
    source: 'offline_knowledge'
  };
};

// Initialize
initRAG();

module.exports = { askCivicAssistant, buildRagStore };
