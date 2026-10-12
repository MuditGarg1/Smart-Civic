const { GoogleGenerativeAI } = require('@google/generative-ai');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');
const { FaissStore } = require('@langchain/community/vectorstores/faiss');
const { HuggingFaceTransformersEmbeddings } = require('@langchain/community/embeddings/huggingface_transformers');
const { callHuggingFaceChat, isHuggingFaceConfigured } = require('./huggingface.service');
const { routeComplaintToDepartment } = require('./routing.service');
const path = require('path');
const fs = require('fs');

// ─── Cache ──────────────────────────────────────────────────────────────────────
const aiCache = new Map();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes
const getCached = (k) => { const e = aiCache.get(k); if (!e || Date.now() - e.t > CACHE_TTL) { aiCache.delete(k); return null; } return e.v; };
const setCache = (k, v) => aiCache.set(k, { v, t: Date.now() });

// ─── Rate Limiter ──────────────────────────────────────────────────────────────
let lastCall = 0; let errCount = 0;
const canCall = () => errCount < 3 && (Date.now() - lastCall) > 3000;
const onSuccess = () => { lastCall = Date.now(); errCount = 0; };
const onError = () => { lastCall = Date.now(); errCount++; if (errCount >= 3) setTimeout(() => errCount = 0, 60000); };

let genAI;
if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_api_key_here') {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

const VECTOR_STORE_PATH = path.join(__dirname, '../vectorstore/complaints');
let embeddings;
let vectorStore;

const initVectorStore = async () => {
  try {
    if (!embeddings) {
      embeddings = new HuggingFaceTransformersEmbeddings({
        modelName: 'Xenova/all-MiniLM-L6-v2',
      });
    }

    if (!fs.existsSync(VECTOR_STORE_PATH)) {
      fs.mkdirSync(VECTOR_STORE_PATH, { recursive: true });
    }

    // Try to load existing
    try {
      vectorStore = await FaissStore.load(VECTOR_STORE_PATH, embeddings);
      console.log('Loaded existing complaints FAISS store');
    } catch (e) {
      console.log('No existing complaints FAISS store found, creating new one...');
      // Create empty store with a dummy document so it initializes properly
      vectorStore = await FaissStore.fromTexts(['initialization'], [{ id: 'init' }], embeddings);
      await vectorStore.save(VECTOR_STORE_PATH);
    }
  } catch (err) {
    console.error('Failed to init vector store:', err);
  }
};

// Initialize async
initVectorStore();

/**
 * Fast Rule-Based Category Predictor (Instant, zero-cost, 100% offline)
 */
const ruleBasedPredictCategory = (title = '', description = '') => {
  const text = `${title} ${description}`.toLowerCase();

  // Road
  if (text.includes('pothole')) return { category: 'Road', subCategory: 'Pothole' };
  if (text.includes('broken road') || text.includes('road damaged')) return { category: 'Road', subCategory: 'Broken Road' };
  if (text.includes('crack') && text.includes('road')) return { category: 'Road', subCategory: 'Road Crack' };
  if (text.includes('bridge')) return { category: 'Road', subCategory: 'Bridge Damage' };
  if (text.includes('road waterlog') || (text.includes('waterlog') && text.includes('road'))) return { category: 'Road', subCategory: 'Road Waterlogging' };

  // Sanitation
  if (text.includes('garbage') || text.includes('trash') || text.includes('dustbin') || text.includes('waste dump')) return { category: 'Sanitation', subCategory: 'Garbage Overflow' };
  if (text.includes('illegal dump')) return { category: 'Sanitation', subCategory: 'Illegal Dumping' };
  if (text.includes('dead animal') || text.includes('carcass')) return { category: 'Sanitation', subCategory: 'Dead Animal' };
  if (text.includes('open defecat')) return { category: 'Sanitation', subCategory: 'Open Defecation' };
  if (text.includes('toilet')) return { category: 'Sanitation', subCategory: 'Dirty Public Toilet' };

  // Water
  if (text.includes('water leak') || text.includes('pipe burst') || text.includes('pipeline')) return { category: 'Water', subCategory: 'Water Leakage' };
  if (text.includes('no water') || text.includes('water supply') || text.includes('low pressure')) return { category: 'Water', subCategory: 'Water Supply Issue' };
  if (text.includes('sewage') || text.includes('gutter')) return { category: 'Water', subCategory: 'Sewage Overflow' };
  if (text.includes('contaminated water') || text.includes('dirty water')) return { category: 'Water', subCategory: 'Contaminated Water' };

  // Electricity
  if (text.includes('street light') || text.includes('streetlight') || text.includes('lamp post')) return { category: 'Electricity', subCategory: 'Broken Street Light' };
  if (text.includes('electric pole') || text.includes('pole tilt') || text.includes('pole damage')) return { category: 'Electricity', subCategory: 'Electric Pole Damage' };
  if (text.includes('fallen wire') || text.includes('hanging wire')) return { category: 'Electricity', subCategory: 'Fallen Wire' };
  if (text.includes('power cut') || text.includes('blackout') || text.includes('power outage')) return { category: 'Electricity', subCategory: 'Power Outage' };
  if (text.includes('sparking') || text.includes('transformer')) return { category: 'Electricity', subCategory: 'Sparking Wire' };

  // Drainage
  if (text.includes('drain') || text.includes('clogged drain')) return { category: 'Drainage', subCategory: 'Blocked Drain' };
  if (text.includes('flood') || text.includes('waterlog')) return { category: 'Drainage', subCategory: 'Flooding' };
  if (text.includes('manhole')) return { category: 'Drainage', subCategory: 'Open Manhole' };
  if (text.includes('backflow')) return { category: 'Drainage', subCategory: 'Sewage Backflow' };

  // Infrastructure
  if (text.includes('bench')) return { category: 'Infrastructure', subCategory: 'Broken Bench' };
  if (text.includes('bus stop') || text.includes('bus shelter')) return { category: 'Infrastructure', subCategory: 'Damaged Bus Stop' };
  if (text.includes('traffic signal') || text.includes('traffic light')) return { category: 'Infrastructure', subCategory: 'Broken Traffic Signal' };
  if (text.includes('footpath') || text.includes('pavement')) return { category: 'Infrastructure', subCategory: 'Damaged Footpath' };
  if (text.includes('railing')) return { category: 'Infrastructure', subCategory: 'Broken Railing' };

  // Parks
  if (text.includes('grass') || text.includes('lawn')) return { category: 'Parks', subCategory: 'Grass Maintenance' };
  if (text.includes('fountain')) return { category: 'Parks', subCategory: 'Broken Fountain' };
  if (text.includes('park') || text.includes('garden')) return { category: 'Parks', subCategory: 'Broken Equipment' };

  // Traffic
  if (text.includes('parking') || text.includes('illegal park')) return { category: 'Traffic', subCategory: 'Illegal Parking' };
  if (text.includes('jam') || text.includes('traffic jam')) return { category: 'Traffic', subCategory: 'Traffic Jam' };
  if (text.includes('sign board') || text.includes('road sign')) return { category: 'Traffic', subCategory: 'Missing Sign Board' };

  return null;
};

/**
 * Classify and summarize a complaint (HF Free Model -> Gemini -> Rule-based Fallback)
 */
const classifyAndSummarizeComplaint = async (title, description) => {
  const cacheKey = `classify:${title}:${description}`.substring(0, 120);
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const departments = await Department.find({}, 'name code fullName');
  const deptList = departments.map(d => `${d.name} (${d.code}) - ${d.fullName}`).join(', ');

  const prompt = `You are an AI assistant for a municipal complaint system.
Given the Title and Description of a civic complaint:

Title: ${title}
Description: ${description}

Task 1: Summarize the complaint in 2 concise sentences.
Task 2: Choose the best department code from: ${deptList}

Return in strict JSON format:
{
  "summary": "2 sentence summary",
  "departmentCode": "EXACT department code"
}
Output only JSON without backticks.`;

  // 1. Try Hugging Face
  if (isHuggingFaceConfigured()) {
    try {
      console.log('🤖 Classifying complaint with Hugging Face...');
      const hfText = await callHuggingFaceChat({
        systemPrompt: 'You are an AI assistant for municipal complaint triage. Return JSON only.',
        userPrompt: prompt,
        maxTokens: 250,
        temperature: 0.2
      });

      if (hfText) {
        let clean = hfText.trim();
        if (clean.startsWith('```json')) clean = clean.slice(7);
        if (clean.startsWith('```')) clean = clean.slice(3);
        if (clean.endsWith('```')) clean = clean.slice(0, -3);

        const parsed = JSON.parse(clean.trim());
        let predictedDepartment = null;
        if (parsed.departmentCode) {
          const dept = departments.find(d => d.code === parsed.departmentCode);
          if (dept) predictedDepartment = dept._id;
        }

        const response = { predictedDepartment, aiSummary: parsed.summary };
        setCache(cacheKey, response);
        return response;
      }
    } catch (hfErr) {
      console.warn('Hugging Face classify failed:', hfErr.message);
    }
  }

  // 2. Try Gemini
  if (genAI && canCall()) {
    try {
      console.log('🤖 Classifying complaint with Gemini...');
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent(prompt);
      let text = result.response.text().trim();
      
      if (text.startsWith('```json')) text = text.slice(7);
      if (text.startsWith('```')) text = text.slice(3);
      if (text.endsWith('```')) text = text.slice(0, -3);

      const parsed = JSON.parse(text);
      let predictedDepartment = null;
      if (parsed.departmentCode) {
        const dept = departments.find(d => d.code === parsed.departmentCode);
        if (dept) predictedDepartment = dept._id;
      }

      const response = { predictedDepartment, aiSummary: parsed.summary };
      onSuccess();
      setCache(cacheKey, response);
      return response;
    } catch (geminiErr) {
      onError();
      console.warn('Gemini classify failed:', geminiErr.message);
    }
  }

  // 3. Smart Rule-based Fallback
  const rulePrediction = ruleBasedPredictCategory(title, description);
  let predictedDepartment = null;
  if (rulePrediction?.category) {
    const dept = await routeComplaintToDepartment(rulePrediction.category);
    if (dept) predictedDepartment = dept._id;
  }

  const cleanDesc = description.length > 140 ? description.substring(0, 140) + '...' : description;
  const fallbackSummary = `Citizen reported issue "${title}". Details: ${cleanDesc}`;

  const response = { predictedDepartment, aiSummary: fallbackSummary };
  setCache(cacheKey, response);
  return response;
};

/**
 * Predict Category and Sub-category for auto-fill on the frontend
 */
const predictCategoryAndSubCategory = async (title, description) => {
  const cacheKey = `predict:${title}:${description}`.substring(0, 120);
  const cached = getCached(cacheKey);
  if (cached) return cached;

  // 1. Check instant rule-based match first (Instant, accurate, free)
  const ruleMatch = ruleBasedPredictCategory(title, description);
  if (ruleMatch) {
    setCache(cacheKey, ruleMatch);
    return ruleMatch;
  }

  const prompt = `You are an AI assistant for a municipal complaint system.
Predict the Category and Sub-Category for this complaint:

Title: ${title}
Description: ${description}

Strict Categories and Sub-categories:
- Road (Pothole, Broken Road, Road Crack, Bridge Damage, Road Waterlogging)
- Sanitation (Garbage Overflow, Illegal Dumping, Dead Animal, Open Defecation, Dirty Public Toilet)
- Water (Water Leakage, Water Supply Issue, Sewage Overflow, Contaminated Water, No Water Supply)
- Electricity (Broken Street Light, Electric Pole Damage, Fallen Wire, Power Outage, Sparking Wire)
- Drainage (Blocked Drain, Flooding, Waterlogging, Open Manhole, Sewage Backflow)
- Infrastructure (Broken Bench, Damaged Bus Stop, Broken Traffic Signal, Damaged Footpath, Broken Railing)
- Parks (Grass Maintenance, Broken Equipment, Garbage in Park, Broken Fountain, Encroachment)
- Traffic (Broken Signal, Missing Sign Board, Road Marking Issue, Illegal Parking, Traffic Jam)
- Others (Others)

Return JSON only:
{
  "category": "Exact Category",
  "subCategory": "Exact Sub-category"
}`;

  // 2. Try Hugging Face
  if (isHuggingFaceConfigured()) {
    try {
      const hfText = await callHuggingFaceChat({
        systemPrompt: 'Predict complaint category. Return raw JSON only.',
        userPrompt: prompt,
        maxTokens: 150,
        temperature: 0.2
      });

      if (hfText) {
        let clean = hfText.trim();
        if (clean.startsWith('```json')) clean = clean.slice(7);
        if (clean.startsWith('```')) clean = clean.slice(3);
        if (clean.endsWith('```')) clean = clean.slice(0, -3);

        const parsed = JSON.parse(clean.trim());
        const response = { category: parsed.category, subCategory: parsed.subCategory };
        setCache(cacheKey, response);
        return response;
      }
    } catch (hfErr) {
      console.warn('Hugging Face category prediction failed:', hfErr.message);
    }
  }

  // 3. Try Gemini
  if (genAI && canCall()) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent(prompt);
      let text = result.response.text().trim();
      
      if (text.startsWith('```json')) text = text.slice(7);
      if (text.startsWith('```')) text = text.slice(3);
      if (text.endsWith('```')) text = text.slice(0, -3);

      const parsed = JSON.parse(text);
      const response = { category: parsed.category, subCategory: parsed.subCategory };
      onSuccess();
      setCache(cacheKey, response);
      return response;
    } catch (geminiErr) {
      onError();
      console.warn('Gemini category prediction failed:', geminiErr.message);
    }
  }

  // 4. Default fallback
  const fallback = { category: 'Others', subCategory: 'Others' };
  setCache(cacheKey, fallback);
  return fallback;
};

/**
 * Add a new complaint to the vector store
 */
const addComplaintToVectorStore = async (complaint) => {
  if (!vectorStore) return;
  try {
    const text = `${complaint.title}\n${complaint.description}`;
    const metadata = {
      id: complaint._id.toString(),
      complaintId: complaint.complaintId,
      category: complaint.category,
      status: complaint.status
    };
    await vectorStore.addTexts([text], [metadata]);
    await vectorStore.save(VECTOR_STORE_PATH);
  } catch (error) {
    console.error('Error adding to vector store:', error);
  }
};

/**
 * Find similar complaints
 */
const findSimilarComplaints = async (title, description, threshold = 0.85) => {
  if (!vectorStore) return [];
  
  try {
    const query = `${title}\n${description}`;
    // Fetch top 5
    const results = await vectorStore.similaritySearchWithScore(query, 5);
    
    // LangChain FAISS score is L2 distance by default (lower is better, 0 is exact).
    // To convert to similarity conceptually, we'll need to inverse it, or just use score < threshold (where threshold is lower)
    // Wait, the requirement says "similarity exceeds a configurable threshold (e.g., 0.85)".
    // So we need cosine similarity or L2. 
    // HuggingFace all-MiniLM-L6-v2 outputs normalized embeddings, so L2 distance is related to cosine similarity: L2^2 = 2 * (1 - cos_sim)
    // cos_sim = 1 - (L2^2 / 2)
    
    const similar = [];
    for (const [doc, score] of results) {
      if (doc.metadata.id === 'init') continue; // skip dummy
      
      const cosSim = 1 - (score / 2); // Approximation if embeddings are normalized
      
      if (cosSim >= threshold) {
        similar.push({
          id: doc.metadata.id,
          complaintId: doc.metadata.complaintId,
          text: doc.pageContent,
          similarity: cosSim
        });
      }
    }
    
    return similar;
  } catch (error) {
    console.error('Error in findSimilarComplaints:', error);
    return [];
  }
};

module.exports = {
  classifyAndSummarizeComplaint,
  predictCategoryAndSubCategory,
  addComplaintToVectorStore,
  findSimilarComplaints
};
