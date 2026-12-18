import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { jwt } from 'better-auth/plugins';
import { env } from '../config/env.js';
import { getMongoClient } from '../config/db.js';

const client = getMongoClient();
const db = client.db();

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  baseURL: env.betterAuthUrl,
  secret: env.betterAuthSecret,
  trustedOrigins: Array.from(
    new Set([
      ...env.allowedOrigins,
      'https://ecocycle-smart-waste-platform-*.vercel.app',
      env.betterAuthUrl,
    ])
  ),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  socialProviders:
    env.googleClientId && env.googleClientSecret
      ? {
          google: {
            clientId: env.googleClientId,
            clientSecret: env.googleClientSecret,
          },
        }
      : undefined,
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'customer',
        input: false,
      },
      phone: {
        type: 'string',
        required: false,
        defaultValue: '',
      },
      isActive: {
        type: 'boolean',
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          // Enforce role=customer on any public sign-up unless explicitly overridden internally
          // Admin & Operator accounts are created via seed/admin endpoint directly in DB or via auth API with post-update
          const role =
            user.role === 'admin' || user.role === 'operator'
              ? user.role
              : 'customer';
          return {
            data: {
              ...user,
              role,
              isActive: user.isActive ?? true,
            },
          };
        },
      },
    },
  },
  advanced: {
    defaultCookieAttributes: {
      sameSite: env.isProd ? 'none' : 'lax',
      secure: env.isProd,
    },
  },
  plugins: [
    jwt({
      jwt: {
        expirationTime: '7d',
        definePayload: ({ user }) => ({
          id: user.id,
          email: user.email,
          name: user.name,
          role: (user as Record<string, unknown>).role || 'customer',
        }),
      },
    }),
  ],
});

export type AuthInstance = typeof auth;
