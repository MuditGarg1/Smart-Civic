/**
 * Groq AI Service — Free, fast, OpenAI-compatible
 * Free tier: 14,400 requests/day, 30 req/min, no credit card needed
 * Sign up: https://console.groq.com/
 */

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

// Free models available on Groq (in order of preference)
const GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
];

const getCleanKey = () => {
  const raw = process.env.GROQ_API_KEY;
  if (!raw) return null;
  return raw.trim().replace(/^["']|["']$/g, '');
};

/**
 * Check if Groq is configured
 */
const isGroqConfigured = () => {
  const key = getCleanKey();
  return Boolean(key && key !== 'your_groq_api_key_here' && key.startsWith('gsk_'));
};

/**
 * Get the Groq API key
 */
const getGroqKey = () => getCleanKey();

const fetchAvailableChatModels = async (apiKey) => {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { 'Authorization': `Bearer ${apiKey}` },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const excluded = /whisper|orpheus|guard|safeguard|tts|stt/i;
    return (data.data || [])
      .map(m => m.id)
      .filter(id => id && !excluded.test(id));
  } catch {
    return [];
  }
};

/**
 * Call Groq Chat Completion API
 * @param {Object} options
 * @param {string} options.systemPrompt - System instruction for the model
 * @param {string} options.userPrompt - User message
 * @param {string} [options.model] - Override model to use
 * @param {number} [options.maxTokens=600] - Max output tokens
 * @param {number} [options.temperature=0.4] - Randomness (0-1)
 * @returns {Promise<string|null>} - Response text or null on failure
 */
const callGroqChat = async ({
  systemPrompt,
  userPrompt,
  history = [],
  model = null,
  maxTokens = 600,
  temperature = 0.5
}) => {
  const apiKey = getGroqKey();
  if (!apiKey) return null;

  const modelsToTry = [
    model || process.env.GROQ_MODEL,
    ...GROQ_MODELS
  ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

  const sanitizedHistory = Array.isArray(history)
    ? history
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content.trim() }))
    : [];

  let lastError = null;
  let authFailed = false;

  const tryModel = async (targetModel) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: targetModel,
          messages: [
            ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
            ...sanitizedHistory,
            { role: 'user', content: userPrompt }
          ],
          max_tokens: maxTokens,
          temperature
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text();
        console.warn(`⚠️ Groq model [${targetModel}] error (${response.status}):`, errText.substring(0, 150));
        lastError = new Error(`Groq error ${response.status}`);
        if (response.status === 401 || response.status === 403) authFailed = true;
        return null;
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content?.trim();
      if (content) {
        console.log(`✅ Groq [${targetModel}] responded successfully`);
        return content;
      }
    } catch (err) {
      console.warn(`⚠️ Groq call failed [${targetModel}]:`, err.message);
      lastError = err;
    }
    return null;
  };

  for (const targetModel of modelsToTry) {
    const content = await tryModel(targetModel);
    if (content) return content;
    if (authFailed) break;
  }

  // Dynamic model discovery fallback if all static models failed (and auth is valid)
  if (!authFailed) {
    const dynamicModels = await fetchAvailableChatModels(apiKey);
    for (const targetModel of dynamicModels) {
      if (modelsToTry.includes(targetModel)) continue;
      const content = await tryModel(targetModel);
      if (content) return content;
    }
  }

  if (lastError) {
    console.error('All Groq models failed:', lastError.message);
  }
  return null;
};

module.exports = { isGroqConfigured, callGroqChat, GROQ_MODELS };
