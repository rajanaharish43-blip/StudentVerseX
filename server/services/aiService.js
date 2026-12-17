import { getEnv, getAiConfigStatus } from '../config/env.js';

export class AiNotConfiguredError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AiNotConfiguredError';
    this.statusCode = 503;
    this.code = 'AI_NOT_CONFIGURED';
  }
}

const MODE_INSTRUCTIONS = {
  doubt:
    'Answer the student doubt clearly and step-by-step. Use concise explanations, worked examples where relevant, and point out common pitfalls.',
  explain:
    'Explain this academic topic in simple, beginner-friendly language first, then add technical depth and a concrete real-world analogy.',
  summarize:
    'Summarize the provided study material into structured bullet points, key definitions, and high-yield exam takeaways.',
  flashcards:
    'Generate 5 to 8 concise Q&A study flashcards from the topic or material. Format each clearly with "Q:" and "A:".',
  practice:
    'Generate 5 practice questions (mix of conceptual and applied) with an answer key and brief explanations at the end.',
};

function buildSystemPrompt(mode, subject) {
  const modeGuide = MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.doubt;
  return [
    'You are the StudentVerse X AI Study Assistant, an academic tutor for college and university students.',
    `Subject context: ${subject || 'General'}.`,
    modeGuide,
    'Be accurate, honest when something is uncertain, and never fabricate citations.',
  ].join(' ');
}

export async function generateStudyResponse({ prompt, mode = 'doubt', subject = 'General', history = [] }) {
  const status = getAiConfigStatus();
  if (!status.configured) {
    throw new AiNotConfiguredError(
      `AI provider (${status.provider}) is not configured on the server. Add ${
        status.provider === 'openai' ? 'OPENAI_API_KEY' : 'GEMINI_API_KEY'
      } to server/.env to enable live responses.`
    );
  }

  const env = getEnv();
  const systemPrompt = buildSystemPrompt(mode, subject);
  const recentHistory = Array.isArray(history) ? history.slice(-8) : [];

  if (status.provider === 'openai') {
    const messages = [
      { role: 'system', content: systemPrompt },
      ...recentHistory.map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: String(m.content || ''),
      })),
      { role: 'user', content: prompt },
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.openaiKey}`,
      },
      body: JSON.stringify({
        model: env.openaiModel,
        messages,
        temperature: 0.4,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error?.message || `OpenAI API returned HTTP ${response.status}`);
    }

    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      throw new Error('OpenAI returned an empty response.');
    }

    return { reply, provider: 'openai', model: env.openaiModel };
  }

  // Default: Google Gemini REST API with automatic fallback on transient high-demand spikes
  const contents = [
    ...recentHistory.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '') }],
    })),
    {
      role: 'user',
      parts: [{ text: prompt }],
    },
  ];

  const candidateModels = Array.from(
    new Set([env.geminiModel, 'gemini-3-flash-preview', 'gemini-3.5-flash-lite'].filter(Boolean))
  );

  let lastError = null;

  for (const modelName of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelName
    )}:generateContent?key=${encodeURIComponent(env.geminiKey)}`;

    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.4 },
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        const reply = data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || '')
          .join('')
          .trim();

        if (!reply) {
          lastError = new Error(`Gemini (${modelName}) returned an empty response.`);
          break;
        }
        return { reply, provider: 'gemini', model: modelName };
      }

      const msg = data?.error?.message || `Gemini API returned HTTP ${response.status}`;
      lastError = new Error(msg);

      const isTransient = response.status === 429 || response.status === 503 || response.status === 500;
      const isModelUnavailable = response.status === 404;

      if (isTransient && attempt === 0) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }

      // Move on to the next fallback model on transient overload or unavailable model
      if (isTransient || isModelUnavailable) {
        break;
      }

      // Non-transient client error (e.g., invalid API key) — fail immediately
      throw lastError;
    }
  }

  throw lastError || new Error('Gemini API is temporarily unavailable. Please try again shortly.');
}
