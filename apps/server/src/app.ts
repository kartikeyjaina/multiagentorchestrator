import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from '@deep/config';
import { authRoutes } from './routes/auth.routes';
import { healthRoutes } from './routes/health.routes';
import { researchRoutes } from './routes/research.routes';
import { errorHandler } from './middleware/error-handler';
import { rateLimitMiddleware } from './middleware/rate-limit';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (incomingOrigin, callback) => {
        const allowed = new Set([env.WEB_URL, env.SOCKET_CORS_ORIGIN]);
        // Allow if no origin (same-origin requests, server-to-server) or if allowed
        if (!incomingOrigin || allowed.has(incomingOrigin)) return callback(null, true);
        // In development, allow localhost variants
        if (env.NODE_ENV === 'development' && /localhost(:\d+)?$/.test(incomingOrigin || '')) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin denied'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Retry'],
      optionsSuccessStatus: 200,
    })
  );
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  app.use(rateLimitMiddleware);

  app.get('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/researches', researchRoutes);

  app.use(errorHandler);

  return app;
}
