# FarmGate Connect

**FarmGate Connect** is a full-stack, direct-to-consumer and B2B agricultural marketplace built with **Next.js (App Router)**, **TypeScript**, and **MongoDB**. It connects local farmers directly with individual buyers, retailers, restaurants, and wholesalers for transparent pricing, scheduled farm-gate pickups, bulk quotations, and end-to-end farm inventory management.

---

## 1. Product Overview

FarmGate Connect eliminates unnecessary middlemen by giving farmers a digital storefront and operations hub while providing buyers with fresh, traceable produce directly from the farm gate.

Key capabilities include:
- **Farmer Hub:** Farm profile & verification, produce listing management, harvest planning, batch-level inventory & stock ledger tracking, farm expense tracking, pickup slot scheduling, bulk quotation responses, and revenue analytics.
- **Buyer Marketplace:** Category & district-based produce discovery, side-by-side comparison, cart & wishlist management, farmer following, direct purchase requests, QR-verified pickup bookings, bulk purchase tenders, and price negotiation.
- **Admin Console:** Farmer verification review, flagged listing moderation, dispute resolution, support ticket handling, audit logging, and platform-wide system settings.

---

## 2. Problem Statement

Traditional agricultural supply chains suffer from several structural inefficiencies:
1. **High Middleman Margins & Price Opacity:** Farmers receive a small fraction of the final retail price while buyers pay inflated rates due to multi-tier brokers.
2. **Post-Harvest Wastage:** Without advance harvest planning, batch tracking, and direct buyer demand visibility, perishable produce spoils before reaching market.
3. **Unstructured Bulk Procurement:** Retailers and restaurants lack a standardized way to request bulk quotes, negotiate pricing, and lock in farm-gate pickup schedules.
4. **Lack of Trust & Traceability:** Buyers cannot easily verify farm authenticity, farming methods (e.g., organic, natural), or past fulfillment reliability, while farmers lack formal records of payments, stock movements, and farm expenses.

**FarmGate Connect** solves these challenges in a single unified platform with role-based access control (`farmer`, `buyer`, `admin`), verified farm profiles, structured order state machines, and QR-code pickup verification.

---

## 3. Technology Used

| Layer | Technology |
| :--- | :--- |
| **Framework (Frontend + Backend)** | Next.js 15 (`^15.3.2`, App Router, Server & Client Components, Route Handlers) |
| **Language** | TypeScript (`^5.8.3`) |
| **UI & Styling** | React 19 (`^19.1.0`), Tailwind CSS v4 (`^4.1.7`), Lucide React (`^0.511.0`), Sonner (`^2.0.8`) |
| **Charts & Data Visualization** | Recharts (`^2.15.3`) |
| **Database & ODM** | MongoDB + Mongoose (`^8.15.1`) |
| **Authentication & Security** | NextAuth v5 (`5.0.0-beta.28`), `bcryptjs` (`^2.4.3`), Role-Based Access Control (RBAC) |
| **Validation** | Zod (`^3.25.32`) |
| **Documents & QR Codes** | `jspdf` (`^4.2.1`) for PDF generation, `qrcode` (`^1.5.4`) for pickup verification QR codes |
| **Testing & Tooling** | Vitest (`^3.1.4`), React Testing Library (`^16.3.0`), Playwright (`^1.65.2`), ESLint 9, `tsx` (`^4.19.4`) |

---

## 4. Dependencies & Installation

### Prerequisites
- **Node.js** v20+ (recommended) and **npm**
- **MongoDB** (Local MongoDB instance or MongoDB Atlas cluster)

### Install All Dependencies
Run the following command in the project root:

```bash
npm install
```

### Installed Packages Reference (`package.json`)

**Production Dependencies:**
- `next`, `react`, `react-dom` — Full-stack React framework & UI runtime
- `mongoose` — MongoDB object modeling and schema validation
- `next-auth`, `bcryptjs` — Authentication, session management, and password hashing
- `zod` — Request payload and form schema validation
- `dotenv` — Environment variable loading for CLI scripts
- `lucide-react`, `recharts`, `sonner` — Icons, analytics charts, and toast notifications
- `jspdf`, `qrcode` — PDF receipts/reports and pickup QR code generation

**Development & Testing Dependencies:**
- `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/bcryptjs`, `@types/qrcode` — TypeScript compiler and type definitions
- `tailwindcss`, `@tailwindcss/postcss` — Utility-first CSS styling
- `eslint`, `eslint-config-next` — Linting
- `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `jsdom` — Unit and component testing
- `@playwright/test` — End-to-end (E2E) browser testing
- `tsx` — TypeScript execution for database seed and clear scripts

---

## 5. Environment Variables (`.env.local`)

Create a `.env.local` file in the root directory (you can copy from `.env.example`):

```env
# MongoDB Connection String (Atlas or Local)
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/farmgate_connect?retryWrites=true&w=majority
# For local MongoDB, you can use:
# MONGODB_URI=mongodb://127.0.0.1:27017/farmgate_connect

# Auth.js Secret (generate with: openssl rand -base64 32)
AUTH_SECRET=replace-with-a-secure-random-secret
AUTH_URL=http://localhost:3000

# Public App Name
NEXT_PUBLIC_APP_NAME=FarmGate Connect

# Optional: Override default bootstrapped Super Admin credentials
# DEFAULT_ADMIN_EMAIL=admin@gmail.com
# DEFAULT_ADMIN_PASSWORD=Admin@123
```

---

## 6. Important Modules & Database Models

The application is organized into modular feature domains across `src/app/`, `src/components/`, `src/lib/`, and **31 Mongoose models** in `src/models/`:

| Domain | Key Models | Purpose |
| :--- | :--- | :--- |
| **Users & Profiles** | `User`, `FarmerProfile`, `BuyerProfile`, `Farm`, `VerificationRequest` | Role-based accounts (`farmer`, `buyer`, `admin`), farm details, certifications, UPI/GST info, and KYC/farm verification workflow. |
| **Marketplace & Catalog** | `Category`, `ProduceListing`, `Cart`, `Wishlist`, `FarmerFollower` | Produce listings with grades/units, category filtering, shopping cart, restock/price-drop wishlists, and following favorite farmers. |
| **Farm Inventory & Ops** | `InventoryBatch`, `HarvestPlan`, `StockMovement`, `Expense` | Batch-level stock tracking, upcoming harvest schedules, immutable stock ledger (`harvest_in`, `reserved`, `sold`, `damaged`), and farm expense tracking. |
| **Orders & Pickup** | `BuyerRequest`, `Order`, `PickupSlot`, `PickupBooking`, `PaymentRecord` | Purchase requests, order lifecycle tracking, farmer time-slot management, 6-char/QR pickup codes, and payment verification/refunds. |
| **B2B Bulk & Quotes** | `BulkPurchaseRequest`, `Quotation`, `Negotiation` | Buyer bulk tenders, farmer quotations, and multi-round counteroffer negotiations. |
| **Communication & Trust** | `Conversation`, `Message`, `Review`, `Notification` | Direct buyer-farmer messaging, verified purchase ratings, and real-time notification feeds. |
| **Admin & Governance** | `Dispute`, `FlaggedListing`, `SupportTicket`, `AuditLog`, `SystemSettings` | Order dispute resolution, listing moderation, helpdesk tickets, immutable audit trails, and dynamic platform settings. |

---

## 7. System Workflows

```mermaid
flowchart LR
    A["Farmer: Create Farm & Listing"] --> B["Buyer: Browse / Add to Cart"]
    B --> C["Buyer: Submit Purchase Request"]
    C --> D{"Farmer Accepts?"}
    D -- "No" --> E["Request Rejected"]
    D -- "Yes" --> F["Order Created (Confirmed)"]
    F --> G["Preparing -> Ready + Pickup QR Code"]
    G --> H["Buyer Pickup & Payment Verification"]
    H --> I["Collected -> Completed + Review"]
```

### Core Workflows
1. **Direct Order Lifecycle:**
   - Buyer submits a `BuyerRequest` on an active `ProduceListing`.
   - Farmer accepts -> `Order` is created (`confirmed`) and a `PickupBooking` (with 6-character code + QR) and `PaymentRecord` are linked.
   - Farmer updates status: `confirmed` -> `preparing` -> `ready` -> `collected` -> `completed` (or `cancelled` with automatic stock restoration).
   - Once `collected` or `completed`, the buyer can submit a verified `Review`.
2. **B2B Bulk Purchase & Negotiation:**
   - Buyer posts a `BulkPurchaseRequest` specifying quantity, target price, and required date.
   - Farmers submit `Quotation` offers -> parties exchange counteroffers in `Negotiation` rounds until `accepted` or `rejected`.
3. **Farmer Verification:**
   - Farmer submits a `VerificationRequest` with ID proof, land records, and farm photos -> Admin reviews and updates status (`approved`, `rejected`, or `info_requested`), which updates `FarmerProfile.verificationStatus`.

---

## 8. Running Frontend & Backend

Because **FarmGate Connect** uses Next.js App Router, **both the Frontend UI (`src/app/`) and Backend REST APIs (`src/app/api/`) run together** on a single server (`http://localhost:3000`).

### Development Mode
```bash
npm run dev
```
- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Health Check API:** [http://localhost:3000/api/health](http://localhost:3000/api/health)

### Production Build & Start
```bash
npm run build
npm run start
```

### Code Quality & Testing
```bash
npm run typecheck   # Run TypeScript compiler check (tsc --noEmit)
npm run lint        # Run ESLint
npm test            # Run Vitest unit/component tests
npm run test:e2e    # Run Playwright E2E tests
```

---

## 9. Seeding & Clearing Database Data

Scripts are located in `src/scripts/seed.ts` and `src/scripts/clear-db.ts`.

| Command | Action |
| :--- | :--- |
| `npm run seed` | Seeds demonstration data across **all 31 Mongoose models** (safe to run on a fresh DB). |
| `npm run db:clear` | Clears all documents from every collection in MongoDB while preserving indexes. |
| `npx tsx src/scripts/clear-db.ts --drop` | Drops all collections completely from MongoDB. |
| `npm run db:reset` | Clears the entire database and immediately re-seeds all 31 models (`seed.ts --clear`). |

### Demo Login Credentials (Created by `npm run seed`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@gmail.com` | `Admin@123` |
| **Farmer (1–10)** | `farmer1@farmgate.local` ... `farmer10@farmgate.local` | `FarmGate@123` |
| **Buyer (1–15)** | `buyer1@farmgate.local` ... `buyer15@farmgate.local` | `FarmGate@123` |
