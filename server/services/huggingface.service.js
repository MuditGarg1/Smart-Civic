/**
 * Hugging Face Free Serverless Inference Service
 * Uses Hugging Face's OpenAI-compatible Router API
 */

const HF_ROUTER_URL = 'https://router.huggingface.co/v1/chat/completions';

// Recommended fast & free serverless models on Hugging Face
const DEFAULT_MODELS = [
  'Qwen/Qwen2.5-72B-Instruct',
  'meta-llama/Llama-3.2-3B-Instruct',
  'deepseek-ai/DeepSeek-R1-Distill-Qwen-7B',
  'microsoft/phi-4'
];

/**
 * Check if a Hugging Face token is configured in .env
 */
const isHuggingFaceConfigured = () => {
  const token = process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY;
  return Boolean(token && token !== 'your_hf_token_here');
};

/**
 * Get configured token
 */
const getHfToken = () => {
  return process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY || null;
};

/**
 * Call Hugging Face Chat Completion API
 * @param {Object} options
 * @param {string} options.systemPrompt - Instructions for the model
 * @param {string} options.userPrompt - User input message
 * @param {string} [options.model] - Specific model ID to use
 * @param {number} [options.maxTokens=600] - Max generated tokens
 * @param {number} [options.temperature=0.3] - Creativity/randomness
 * @returns {Promise<string|null>} - Generated text response or null on failure
 */
const callHuggingFaceChat = async ({
  systemPrompt,
  userPrompt,
  history = [],
  model = null,
  maxTokens = 600,
  temperature = 0.5
}) => {
  const token = getHfToken();
  if (!token) return null;

  const modelsToTry = [
    model || process.env.HF_MODEL,
    ...DEFAULT_MODELS
  ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

  const sanitizedHistory = Array.isArray(history)
    ? history
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content.trim() }))
    : [];

  let lastError = null;

  for (const targetModel of modelsToTry) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout

      const response = await fetch(HF_ROUTER_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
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
        console.warn(`⚠️ Hugging Face model [${targetModel}] error (${response.status}):`, errText);
        lastError = new Error(`HF error (${response.status}): ${errText}`);
        continue; // Try next fallback model
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content?.trim();
      if (content) {
        return content;
      }
    } catch (err) {
      console.warn(`⚠️ Error calling Hugging Face model [${targetModel}]:`, err.message);
      lastError = err;
    }
  }

  if (lastError) {
    console.error('All Hugging Face models failed:', lastError.message);
  }
  return null;
};

module.exports = {
  isHuggingFaceConfigured,
  callHuggingFaceChat,
  DEFAULT_MODELS
};
