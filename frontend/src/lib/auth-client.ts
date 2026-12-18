import { createAuthClient } from 'better-auth/react';
import { jwtClient, inferAdditionalFields } from 'better-auth/client/plugins';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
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
