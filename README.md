# EcoCycle — Smart Waste Collection & Recycling Platform

Full-stack implementation for **Assignment-10_CAT_0014** using Next.js (App Router, TypeScript), Express.js (TypeScript), MongoDB & Mongoose, Better Auth (JWT + Google OAuth + MongoDB Adapter), Stripe, Google Gemini AI, Cloudinary, Tailwind CSS, Framer Motion, and Recharts.

## Project Structure

- `backend/` — Node.js + Express + TypeScript REST API, Better Auth server, MongoDB models/aggregations, Stripe checkout & webhook verification, Gemini AI assistant, Cloudinary uploads, and database seed script.
- `frontend/` — Next.js App Router frontend with public pages, authentication, role-protected Customer / Operator / Admin dashboards, Recharts analytics, notifications, and EcoCycle AI chatbot.

## Setup Instructions

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Fill in MONGODB_URI, BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
# STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, GEMINI_API_KEY, CLOUDINARY_* credentials
npm install
npm run seed
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env.local
# Ensure NEXT_PUBLIC_API_URL points to your Express backend (default http://localhost:5000)
npm install
npm run dev
```

## Seeded Demo Credentials (`npm run seed`)
- **Admin:** `admin@ecocycle.com` / `Admin@123456`
- **Operator:** `operator@ecocycle.com` / `Operator@123456`
- **Customer:** `customer@ecocycle.com` / `Customer@123456`
