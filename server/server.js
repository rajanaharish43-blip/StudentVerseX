import { createApp } from './app.js';
import { getAiConfigStatus, getEnv } from './config/env.js';

const app = createApp();
const env = getEnv();
const aiStatus = getAiConfigStatus();

if (!env.supabaseUrl || !env.supabaseAnonKey) {
  console.warn('[WARN] SUPABASE_URL or SUPABASE_ANON_KEY is missing. Protected AI routes will return 503.');
}
if (!aiStatus.configured) {
  console.warn(`[WARN] ${aiStatus.provider.toUpperCase()} API key is not configured. /api/ai/chat will return 503.`);
}

const server = app.listen(env.port, () => {
  console.log(`StudentVerse X server listening on port ${env.port} (${process.env.NODE_ENV || 'development'})`);
});

function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED_REJECTION]', reason instanceof Error ? reason.message : reason);
});
