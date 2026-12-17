import dotenv from 'dotenv';

dotenv.config();

export function getEnv() {
  const aiProvider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();

  return {
    port: Number(process.env.PORT) || 5000,
    clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean),
    supabaseUrl: (process.env.SUPABASE_URL || '').trim(),
    supabaseAnonKey: (process.env.SUPABASE_ANON_KEY || '').trim(),
    aiProvider,
    geminiKey,
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
    openaiKey,
    openaiModel: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
  };
}

export function getAiConfigStatus() {
  const env = getEnv();
  if (env.aiProvider === 'openai') {
    return {
      configured: Boolean(env.openaiKey),
      provider: 'openai',
      model: env.openaiKey ? env.openaiModel : null,
    };
  }
  return {
    configured: Boolean(env.geminiKey),
    provider: 'gemini',
    model: env.geminiKey ? env.geminiModel : null,
  };
}
