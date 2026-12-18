# EcoCycle — Smart Waste Collection & Recycling Platform

A full-stack **Smart Waste Collection & Recycling Platform** built with **Next.js (App Router, TypeScript)**, **Express.js (TypeScript)**, **MongoDB & Mongoose**, **Better Auth (JWT + Google OAuth + MongoDB Adapter)**, **Stripe**, **Google Gemini AI**, **Cloudinary**, **Tailwind CSS**, **Framer Motion**, and **Recharts**.

---

## Live Deployment & Repository

- **Live Frontend (Vercel):** https://ecocycle-smart-waste-platform.vercel.app
- **Live Backend API (Render):** https://ecocycle-smart-waste-platform.onrender.com
- **GitHub Repository:** https://github.com/sjahanothye/ecocycle-smart-waste-platform

---

## Demo Credentials

| Role | Email | Password | Dashboard Route |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@ecocycle.com` | `Admin@123456` | `/admin/dashboard` |
| **Operator** | `operator@ecocycle.com` | `Operator@123456` | `/operator/dashboard` |
| **Customer** | `customer@ecocycle.com` | `Customer@123456` | `/dashboard` |

> Additional seeded Operators (`Operator@123456`): `rafiq.operator@ecocycle.com`, `mehedi.operator@ecocycle.com`, `kamrul.operator@ecocycle.com`, `sadia.operator@ecocycle.com`.

---

## Core Features

### 1. Public Website & Theme
- **Public Pages:** Home (`/`), About Us (`/about`), Services (`/services`), Waste Categories (`/waste-categories`), Privacy Policy (`/privacy-policy`), Terms (`/terms`), plus custom `404`, `500`, `401 Unauthorized`, and `403 Access Denied` pages.
- **Dynamic Data:** Waste categories and coverage areas are loaded directly from MongoDB (no hardcoded service lists).
- **Interactive Tools:** Instant Pickup Fee & CO₂ Estimator, Do's & Don'ts recycling awareness guide, category details modal, Light/Dark mode toggle, and **EcoCycle AI** floating chatbot (powered by Google Gemini).

### 2. Authentication & Role-Based Access Control (RBAC)
- **Better Auth + MongoDB Adapter + JWT:** Frontend attaches `Authorization: Bearer <token>` to all protected Express API calls; Express verifies JWTs via JWKS and enforces role & resource ownership.
- **Role Restrictions:** Public registration (`/register` & Google OAuth) only creates `customer` accounts. Only **Admin** can create/manage **Operator** accounts.

### 3. Three Dedicated Role Dashboards
- **Customer (`/dashboard`):**
  - Overview summary cards, status chart, and recent requests.
  - Multi-step pickup request wizard (`/dashboard/request-pickup`) with active service areas, multiple categories, preset weight chips, and optional Cloudinary waste image upload.
  - Request tracking timeline, cancellation before collection starts (`REQUESTED`, `APPROVED`, `SCHEDULED`), Stripe **Pay Now / Retry Payment**, printable invoices/receipts, and payment history (`/dashboard/payments`).
- **Operator (`/operator/dashboard`):**
  - Overview charts and assigned pickup requests (`/operator/requests`).
  - Confirm pickup schedule (`SCHEDULED`), record actual collected weights + optional proof image (`COLLECTED`), and trigger backend final-fee calculation (`AWAITING_PAYMENT`).
  - Waste sorting & recycling (`/operator/recycling`) enforcing `Recyclable + Non-Recyclable = Actual Collected Weight`, recycling center selection, and marking requests `COMPLETED`.
- **Admin (`/admin/dashboard`):**
  - MongoDB aggregation analytics dashboard (9 summary cards + monthly requests, monthly revenue in ৳, category distribution, recycled vs non-recycled, area statistics, and recycling center performance).
  - Full management for **Waste Categories**, **Operators**, **Service Areas**, **Recycling Centers**, and **Collection Requests** (approve & assign, reassign before collection, reject with reason, safe delete/deactivate).

---

## Collection & Stripe Payment Workflow

1. **Request (`REQUESTED` / `UNPAID`):** Customer submits categories, estimated weights, and active service area. Unit prices are snapshotted at submission.
2. **Approve (`APPROVED`):** Admin reviews and assigns an active Operator.
3. **Schedule (`SCHEDULED`):** Operator confirms pickup date and time slot.
4. **Collect (`COLLECTED`):** Operator weighs each category on-site and records actual weights.
5. **Final Fee (`AWAITING_PAYMENT`):** Backend calculates `Final Fee = Sum(Actual Weight × Saved Price/kg)` and notifies the Customer.
6. **Stripe Payment (`PAID`):**
   - Customer clicks **Pay Now** on Request Details (`/dashboard/requests/[id]`) or **Bills Awaiting Payment** on `/dashboard/payments`.
   - Express creates a Stripe Checkout Session (`POST /api/payments/create-checkout-session`) and redirects to Stripe.
   - Upon return, Express verifies the session directly with Stripe (`POST /api/payments/verify-session` + webhook support) with atomic idempotency guards preventing duplicate payments.
   - **Stripe Test Card:** `4242 4242 4242 4242` | Expiry: any future date (e.g. `12/28`) | CVC: `424`.
7. **Sorting & Recycling (`COMPLETED`):** Operator records recyclable vs non-recyclable weights + recycling center and marks the request `COMPLETED`.

---

## Project Structure

```text
├── backend/                  # Express.js + TypeScript REST API
│   ├── src/
│   │   ├── config/           # env, MongoDB (with Windows SRV DNS fix), Stripe, Gemini, Cloudinary
│   │   ├── lib/              # Better Auth + MongoDB Adapter + JWT plugin
│   │   ├── middleware/       # JWT verification, RBAC guards, Multer upload, error handler
│   │   ├── models/           # User, WasteCategory, ServiceArea, RecyclingCenter, CollectionRequest, Payment, Notification
│   │   ├── routes/           # public, profile, upload, notifications, customer, operator, admin, payments, ai
│   │   └── scripts/seed.ts   # Seeds Admin, 5 Operators, Customer, 12 Categories, 33 Areas, 8 Centers
│   └── .env.example
├── frontend/                 # Next.js 15 (App Router, TypeScript, Tailwind CSS v4)
│   ├── src/
│   │   ├── app/              # Public pages, Auth pages, Customer/Operator/Admin dashboards, Error pages
│   │   ├── components/       # Navbar, Footer, DashboardShell, EcoChatbot, Modals, Skeletons, ThemeToggle
│   │   ├── context/          # AuthContext & ThemeContext
│   │   └── lib/              # Better Auth client, JWT API client, invoice printer, types & utils
│   └── .env.example
└── README.md
```

---

## Local Setup Instructions

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Fill in MONGODB_URI, BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
# STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, GEMINI_API_KEY, and CLOUDINARY_* keys
npm install
npm run seed
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env.local
# Ensure NEXT_PUBLIC_API_URL=http://localhost:5000
npm install
npm run dev
```
