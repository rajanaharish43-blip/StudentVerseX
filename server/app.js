import express from 'express';
import cors from 'cors';
import { getEnv } from './config/env.js';
import aiRoutes from './routes/aiRoutes.js';

export function createApp() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Safe structured request logging (never logs headers, tokens, or request bodies)
  if (process.env.NODE_ENV !== 'test') {
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        const ms = Date.now() - start;
        console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`);
      });
      next();
    });
  }

  app.use(
    cors({
      origin(origin, callback) {
        const { clientUrls } = getEnv();
        if (!origin || clientUrls.includes(origin)) {
          return callback(null, true);
        }
        const err = new Error('Origin not allowed by CORS');
        err.statusCode = 403;
        err.code = 'CORS_FORBIDDEN';
        return callback(err);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'studentverse-x-server',
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  app.use('/api/ai', aiRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found', code: 'NOT_FOUND' });
  });

  app.use((err, _req, res, _next) => {
    const status = err.statusCode || 500;
    if (status >= 500) {
      console.error(`[ERROR] ${err.message}`);
    }
    res.status(status).json({
      error: isProd && status >= 500 ? 'Internal server error' : err.message || 'Internal server error',
      code: err.code || (status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
    });
  });

  return app;
}
