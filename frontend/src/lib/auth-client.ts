import { createAuthClient } from 'better-auth/react';
import { jwtClient, inferAdditionalFields } from 'better-auth/client/plugins';

const FALLBACK_API_URL =
  typeof window !== 'undefined' &&
  window.location.hostname.endsWith('.vercel.app')
    ? 'https://ecocycle-smart-waste-platform.onrender.com'
    : 'http://localhost:5000';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || FALLBACK_API_URL
).replace(/\/+$/, '');

export const authClient = createAuthClient({
  baseURL: API_BASE_URL,
  fetchOptions: {
    credentials: 'include',
  },
  plugins: [
    jwtClient(),
    inferAdditionalFields({
      user: {
        role: { type: 'string', required: false, input: false },
        phone: { type: 'string', required: false },
        isActive: { type: 'boolean', required: false, input: false },
      },
    }),
  ],
});
