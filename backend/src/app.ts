import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { toNodeHandler } from 'better-auth/node';
import { env, isAllowedOrigin } from './config/env.js';
import { auth } from './lib/auth.js';
import { notFoundHandler, globalErrorHandler } from './middleware/error.js';
import publicRoutes from './routes/public.routes.js';
import profileRoutes from './routes/profile.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import customerRoutes from './routes/customer.routes.js';
import operatorRoutes from './routes/operator.routes.js';
import adminRoutes from './routes/admin.routes.js';
import paymentRoutes, { stripeWebhookHandler } from './routes/payment.routes.js';
import aiRoutes from './routes/ai.routes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`CORS blocked for origin: ${origin}`));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Stripe webhook requires raw body BEFORE express.json()
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json' }),
    stripeWebhookHandler
  );

  // Better Auth handler BEFORE express.json()
  app.all('/api/auth/*', toNodeHandler(auth));

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      message: 'Smart Waste Collection & Recycling Platform API is running',
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/public', publicRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/customer', customerRoutes);
  app.use('/api/operator', operatorRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/ai', aiRoutes);

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
