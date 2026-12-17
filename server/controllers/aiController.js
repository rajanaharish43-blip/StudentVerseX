import { getAiConfigStatus } from '../config/env.js';
import { AiNotConfiguredError, generateStudyResponse } from '../services/aiService.js';

const ALLOWED_MODES = new Set(['doubt', 'explain', 'summarize', 'flashcards', 'practice']);

export function getAiStatus(_req, res) {
  return res.json(getAiConfigStatus());
}

export async function handleAiChat(req, res) {
  try {
    const { prompt, mode = 'doubt', subject = 'General', history = [] } = req.body || {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({
        error: 'Please enter a topic, question, or study text.',
        code: 'INVALID_PROMPT',
      });
    }

    if (prompt.trim().length > 8000) {
      return res.status(400).json({
        error: 'Prompt is too long. Please keep input under 8,000 characters.',
        code: 'PROMPT_TOO_LONG',
      });
    }

    const safeMode = ALLOWED_MODES.has(mode) ? mode : 'doubt';
    const result = await generateStudyResponse({
      prompt: prompt.trim(),
      mode: safeMode,
      subject: typeof subject === 'string' ? subject.trim().slice(0, 80) : 'General',
      history,
    });

    return res.json(result);
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return res.status(err.statusCode).json({
        error: err.message,
        code: err.code,
      });
    }

    return res.status(502).json({
      error: err.message || 'Failed to generate AI response.',
      code: 'AI_PROVIDER_ERROR',
    });
  }
}
