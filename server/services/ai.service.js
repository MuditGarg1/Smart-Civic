const { GoogleGenerativeAI } = require('@google/generative-ai');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');
const { FaissStore } = require('@langchain/community/vectorstores/faiss');
const { HuggingFaceTransformersEmbeddings } = require('@langchain/community/embeddings/huggingface_transformers');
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
 * Classify and summarize a complaint using Gemini (cached, rate-limited)
 */
const classifyAndSummarizeComplaint = async (title, description) => {
  if (!genAI) return { predictedDepartment: null, aiSummary: null };
  
  const cacheKey = `classify:${title}:${description}`.substring(0, 120);
  const cached = getCached(cacheKey);
  if (cached) return cached;

  if (!canCall()) return { predictedDepartment: null, aiSummary: null };

  try {
    const departments = await Department.find({}, 'name code fullName');
    const deptList = departments.map(d => `${d.name} (${d.code}) - ${d.fullName}`).join(', ');

    const prompt = `
You are an AI assistant for a municipal complaint system. 
You are given the Title and Description of a civic complaint.

Title: ${title}
Description: ${description}

Task 1: Summarize the complaint in exactly 2-3 concise sentences.
Task 2: Choose the most appropriate department for this complaint from the following list:
${deptList}

Return your response in strict JSON format as follows:
{
  "summary": "Your 2-3 sentence summary here",
  "departmentCode": "The EXACT code of the chosen department, e.g., SWM"
}
Do not include markdown blocks or any other text, just the raw JSON object.
`;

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
  } catch (error) {
    onError();
    console.error('Error in classifyAndSummarizeComplaint:', error.message);
    return { predictedDepartment: null, aiSummary: null };
  }
};

/**
 * Predict Category and Sub-category for auto-fill on the frontend
 */
const predictCategoryAndSubCategory = async (title, description) => {
  if (!genAI) return { category: null, subCategory: null };

  const cacheKey = `predict:${title}:${description}`.substring(0, 120);
  const cached = getCached(cacheKey);
  if (cached) return cached;

  if (!canCall()) return { category: null, subCategory: null };

  try {
    const prompt = `
You are an AI assistant for a municipal complaint system. 
You are given the Title and Description of a civic complaint.

Title: ${title}
Description: ${description}

Task: Predict the most appropriate Category and Sub-Category from the following strict list:
Categories and Sub-categories:
- Road (Pothole, Broken Road, Road Crack, Bridge Damage, Road Waterlogging)
- Sanitation (Garbage Overflow, Illegal Dumping, Dead Animal, Open Defecation, Dirty Public Toilet)
- Water (Water Leakage, Water Supply Issue, Sewage Overflow, Contaminated Water, No Water Supply)
- Electricity (Broken Street Light, Electric Pole Damage, Fallen Wire, Power Outage, Sparking Wire)
- Drainage (Blocked Drain, Flooding, Waterlogging, Open Manhole, Sewage Backflow)
- Infrastructure (Broken Bench, Damaged Bus Stop, Broken Traffic Signal, Damaged Footpath, Broken Railing)
- Parks (Grass Maintenance, Broken Equipment, Garbage in Park, Broken Fountain, Encroachment)
- Traffic (Broken Signal, Missing Sign Board, Road Marking Issue, Illegal Parking, Traffic Jam)
- Others (Others)

Return your response in strict JSON format as follows:
{
  "category": "Exact Category name from the list",
  "subCategory": "Exact Sub-category name from the list"
}
Do not include markdown blocks or any other text, just the raw JSON object.
`;

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    let text = result.response.text().trim();
    
    if (text.startsWith('\`\`\`json')) text = text.slice(7);
    if (text.startsWith('\`\`\`')) text = text.slice(3);
    if (text.endsWith('\`\`\`')) text = text.slice(0, -3);

    const parsed = JSON.parse(text);
    const response = { category: parsed.category, subCategory: parsed.subCategory };
    onSuccess();
    setCache(cacheKey, response);
    return response;
  } catch (error) {
    onError();
    console.error('Error in predictCategoryAndSubCategory:', error.message);
    return { category: null, subCategory: null };
  }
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
