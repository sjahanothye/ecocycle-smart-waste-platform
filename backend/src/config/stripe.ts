import Stripe from 'stripe';
import { env } from './env.js';

let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (!env.stripeSecretKey) {
    throw new Error(
      'Stripe is not configured. Please set STRIPE_SECRET_KEY in environment variables.'
    );
  }
  if (!stripeInstance) {
    stripeInstance = new Stripe(env.stripeSecretKey);
  }
  return stripeInstance;
}
