import dotenv from 'dotenv';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

const rawFrontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
const resolvedFrontendUrl = (
  isProd && rawFrontendUrl.includes('localhost')
    ? 'https://ecocycle-smart-waste-platform.vercel.app'
    : rawFrontendUrl
)
  .split(',')[0]
  .trim()
  .replace(/\/+$/, '');

const rawBetterAuthUrl = process.env.BETTER_AUTH_URL || 'http://localhost:5000';
const resolvedBetterAuthUrl = (
  isProd && rawBetterAuthUrl.includes('localhost')
    ? process.env.RENDER_EXTERNAL_URL ||
      'https://ecocycle-smart-waste-platform.onrender.com'
    : rawBetterAuthUrl
)
  .trim()
  .replace(/\/+$/, '');

const allowedOrigins = Array.from(
  new Set(
    [
      ...rawFrontendUrl
        .split(',')
        .map((u) => u.trim().replace(/\/+$/, ''))
        .filter(Boolean),
      resolvedFrontendUrl,
      'https://ecocycle-smart-waste-platform.vercel.app',
      'http://localhost:3000',
    ].filter(Boolean)
  )
);

export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  const clean = origin.trim().replace(/\/+$/, '');
  if (allowedOrigins.includes(clean)) return true;
  if (/^https:\/\/ecocycle-smart-waste-platform(-[a-z0-9-]+)*\.vercel\.app$/i.test(clean)) {
    return true;
  }
  return false;
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  frontendUrl: resolvedFrontendUrl,
  betterAuthUrl: resolvedBetterAuthUrl,
  allowedOrigins,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_waste_db',
  betterAuthSecret:
    process.env.BETTER_AUTH_SECRET ||
    'dev-only-change-this-secret-in-production-32chars',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  adminName: process.env.ADMIN_NAME || 'System Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@ecocycle.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@123456',
  adminPhone: process.env.ADMIN_PHONE || '+8801700000000',
};
