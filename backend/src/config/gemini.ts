import { GoogleGenAI } from '@google/genai';
import { env } from './env.js';

let aiClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (!env.geminiApiKey) {
    throw new Error(
      'Gemini API is not configured. Please set GEMINI_API_KEY in environment variables.'
    );
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return aiClient;
}
