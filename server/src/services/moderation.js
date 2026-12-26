const blockedPattern = /\b(kill(?:ing)? you|i will hurt|hurt you|kill yourself|go die|threaten(?:ing)?|racial slur|hate speech|fuck(?:ing)?|shit(?:ty)?|bitch(?:es)?|asshole|bastard|cunt|motherfucker|send nudes|sexual assault|rape)\b/i;

async function isAllowed(message) {
  if (blockedPattern.test(message)) return false;
  if (!process.env.GEMINI_API_KEY) return true;
  try {
    const { GoogleGenAI } = require('@google/genai');
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: `Classify this fan chat message. Return only ALLOW or BLOCK. Block threats, targeted hate, harassment, and explicit sexual content. Message: ${JSON.stringify(message)}`,
    });
    const result = typeof response.text === 'function' ? response.text() : response.text;
    if (typeof result === 'string' && /^\s*(ALLOW|BLOCK)\b/i.test(result)) return /^\s*ALLOW\b/i.test(result);
    return !blockedPattern.test(message);
  } catch (error) {
    console.warn('Gemini moderation unavailable; local safety filter used:', error.message);
    return !blockedPattern.test(message);
  }
}

module.exports = { isAllowed };
