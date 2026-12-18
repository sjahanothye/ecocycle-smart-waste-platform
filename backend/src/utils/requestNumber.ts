import crypto from 'node:crypto';
import { CollectionRequest } from '../models/CollectionRequest.js';

export async function generateUniqueRequestNumber(): Promise<string> {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}${String(now.getDate()).padStart(2, '0')}`;

  for (let i = 0; i < 10; i++) {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const candidate = `REQ-${datePart}-${suffix}`;
    const existing = await CollectionRequest.exists({ requestNumber: candidate });
    if (!existing) return candidate;
  }

  return `REQ-${datePart}-${Date.now().toString(36).toUpperCase()}`;
}
