# FarmGate Connect — Complete Project Documentation

> **Document Type:** Final Year Academic & Engineering Blueprint  
> **Project Name:** FarmGate Connect (Direct Farm-to-Buyer Agricultural Produce Exchange)  
> **Academic Metadata:** `[NOT PROVIDED — Institution Name, Department, Student Name(s), Roll Number(s), and Project Guide Name to be filled before final submission]`

---

## Table of Contents

1. [Project Overview and Introduction](#1-project-overview-and-introduction)
2. [Problem Statement and Objectives](#2-problem-statement-and-objectives)
3. [Existing System and Proposed System](#3-existing-system-and-proposed-system)
4. [Project Scope and Applications](#4-project-scope-and-applications)
5. [Complete Functional and Non-Functional Requirements](#5-complete-functional-and-non-functional-requirements)
6. [Complete User Roles and Permissions](#6-complete-user-roles-and-permissions)
7. [All Modules and Submodules with Detailed Features](#7-all-modules-and-submodules-with-detailed-features)
8. [Module-Wise Functionalities and Business Logic](#8-module-wise-functionalities-and-business-logic)
9. [Complete End-to-End Project Workflow](#9-complete-end-to-end-project-workflow)
10. [User-Wise Workflows and System Process Flows](#10-user-wise-workflows-and-system-process-flows)
11. [Recommended Technology Stack with Technical Justification](#11-recommended-technology-stack-with-technical-justification)
12. [Complete System Architecture](#12-complete-system-architecture)
13. [Frontend Architecture and Folder Structure](#13-frontend-architecture-and-folder-structure)
14. [Backend Architecture and Folder Structure](#14-backend-architecture-and-folder-structure)
15. [Database Architecture and Complete Schema](#15-database-architecture-and-complete-schema)
16. [Entity Relationships and Data Dictionary](#16-entity-relationships-and-data-dictionary)
17. [Complete API Specification with Endpoints and Request/Response Examples](#17-complete-api-specification-with-endpoints-and-requestresponse-examples)
18. [Complete UI/UX Page and Screen Specifications](#18-complete-uiux-page-and-screen-specifications)
19. [Authentication, Authorization and Security Architecture](#19-authentication-authorization-and-security-architecture)
20. [Third-Party Integrations](#20-third-party-integrations)
21. [System Diagrams (Mermaid)](#21-system-diagrams-mermaid)
22. [Hardware and Software Requirements](#22-hardware-and-software-requirements)
23. [Complete Development and Implementation Methodology](#23-complete-development-and-implementation-methodology)
24. [Phase-Wise Implementation Roadmap & Priority Task Breakdown](#24-phase-wise-implementation-roadmap--priority-task-breakdown)
25. [Testing Strategy and Module-Wise Test Cases](#25-testing-strategy-and-module-wise-test-cases)
26. [Error Handling and Validation Strategy](#26-error-handling-and-validation-strategy)
27. [Performance and Security Optimization](#27-performance-and-security-optimization)
28. [Deployment and Production Configuration](#28-deployment-and-production-configuration)
29. [Expected Results and Outputs](#29-expected-results-and-outputs)
30. [Project Limitations](#30-project-limitations)
31. [Future Enhancements](#31-future-enhancements)
32. [Conclusion and References](#32-conclusion-and-references)
33. [Clarifications & Missing Information Checklist](#33-clarifications--missing-information-checklist)

---

## 1. Project Overview and Introduction

**FarmGate Connect** is a full-stack web application designed to digitize and streamline direct agricultural trade between local farmers and buyers (households, retailers, restaurants, and wholesalers). Built using **Next.js 15 (App Router)**, **React 19**, **TypeScript 5**, **Tailwind CSS v4**, and **MongoDB with Mongoose 8**, the platform replaces multi-tier agricultural intermediaries with a transparent, farm-gate pickup marketplace.

The platform provides three dedicated role-based portals:
1. **Farmer Hub (`/dashboard/farmer`)**: Farm profile & KYC verification, produce listing management, harvest planning, batch-level inventory & stock movement ledger, farm expense tracking, pickup slot scheduling, incoming purchase request acceptance with atomic stock reservation, B2B bulk quotation submission, sales analytics, and buyer messaging.
2. **Buyer Portal (`/dashboard/buyer`) & Public Marketplace (`/marketplace`)**: Multi-filter produce discovery, side-by-side listing comparison, shopping cart & wishlist, farmer following, direct purchase requests, QR/6-character pickup booking, manual/UPI/bank payment recording & PDF receipt download, B2B bulk purchase tenders with quotation acceptance, verified purchase reviews, disputes, and support tickets.
3. **Administrator Console (`/dashboard/admin`)**: Platform-wide KPI monitoring, user account moderation, farmer verification review, produce listing moderation, order oversight, financial payment verification & PDF export, dispute & support ticket resolution, multi-chart analytics & CSV export, and system settings & immutable audit logs.

---

## 2. Problem Statement and Objectives

### 2.1 Problem Statement
In conventional agricultural supply chains:
1. **Middleman Brokerage & Price Opacity:** Farmers lose significant margins to mandi agents and brokers, while end buyers pay inflated prices without knowing the farm origin or harvest date.
2. **Overselling & Perishable Wastage:** Without real-time inventory reservation and advance harvest planning, farmers face stock mismatches, order cancellations, and post-harvest spoilage.
3. **Unstructured Farm-Gate Logistics:** Coordinating pickup timings, verifying buyer identity at the farm gate, and tracking cash/UPI settlements are handled informally over phone calls without auditable records.
4. **Lack of B2B Bulk Procurement Channels:** Local restaurants and retailers lack a structured mechanism to broadcast bulk requirements, receive competing farm quotes, and negotiate terms transparently.

### 2.2 Objectives
- Eliminate intermediaries by enabling direct discovery, price transparency, and farm-gate pickup between verified farmers and buyers.
- Prevent overselling through **atomic conditional stock reservation** (`availableQuantity >= requestedQuantity`) and automatic stock restoration on eligible cancellations.
- Provide end-to-end **traceable order lifecycle management** (`confirmed` -> `preparing` -> `ready` -> `collected` -> `completed` / `cancelled`) backed by 6-character alphanumeric and QR-code pickup verification.
- Equip farmers with operational tools including **Harvest Plans**, **Inventory Batches**, **Stock Movement Ledgers**, **Expense Tracking**, and **Revenue Analytics**.
- Support **B2B Bulk Purchase Requests**, **Farmer Quotations**, and **Multi-Round Negotiations**.
- Enforce **Role-Based Access Control (RBAC)**, **Admin Verification Workflows**, **Dispute Resolution**, and **Immutable Audit Logging**.

---

## 3. Existing System and Proposed System

| Aspect | Existing System (Traditional Mandi / Informal Trade) | Proposed System (FarmGate Connect) |
| :--- | :--- | :--- |
| **Trade Channel** | Multi-tier brokers and commission agents | Direct farmer-to-buyer digital exchange |
| **Pricing** | Opaque daily auction/broker rates | Transparent asking price per unit (`kg`, `quintal`, `crate`, `bunch`, `dozen`, `litre`) & bulk quotations |
| **Inventory Control** | Manual estimation; frequent overselling | Atomic stock reservation, batch tracking, and stock movement ledger |
| **Pickup Coordination** | Unscheduled phone calls | Dedicated `PickupSlot` scheduling, `PickupBooking` with 6-char code & QR code |
| **Payment Tracking** | Unrecorded cash/UPI transfers | `PaymentRecord` tracking (`cash_on_pickup`, `upi`, `bank_transfer`), admin/farmer verification & PDF receipts |
| **Trust & Governance** | No formal verification or dispute trail | Admin `VerificationRequest` review, `FlaggedListing` moderation, `Dispute` resolution, and `AuditLog` |

---

## 4. Project Scope and Applications

### 4.1 Scope
- **Geographic & Market Scope:** Designed for regional agricultural clusters (demonstration dataset models Tamil Nadu districts such as Coimbatore, Madurai, Erode, Salem, Dindigul, and Thanjavur) and extensible to any district/state.
- **User Scope:** Supports individual consumers, households, retail stores, restaurants, wholesale buyers, small-to-medium farms, and platform administrators.
- **Functional Scope:** Covers catalog browsing, cart/checkout, direct purchase requests, bulk tenders & quotations, order fulfillment, pickup verification, manual payment verification, analytics/CSV/PDF exports, messaging, reviews, and governance.

### 4.2 Real-World Applications
- **Direct-to-Consumer (D2C) Farm Markets:** Urban/semi-urban buyers sourcing fresh, harvest-dated produce directly from nearby farms.
- **Farm-to-Table Hospitality (HoReCa):** Restaurants and caterers posting weekly bulk tenders (`BulkPurchaseRequest`) and comparing farmer quotations.
- **Agricultural Cooperatives & FPOs:** Farmer Producer Organizations managing multi-farm inventory, harvest plans, and verified buyer settlements.

---

## 5. Complete Functional and Non-Functional Requirements

### 5.1 Functional Requirements

| ID | Category | Requirement Description |
| :--- | :--- | :--- |
| **FR-01** | Authentication | Users can register as `farmer` or `buyer` with email/password (hashed via `bcryptjs`) and sign in via NextAuth Credentials. |
| **FR-02** | Marketplace | Public users can browse, search, filter (category, district, min/max price), sort, and paginate active `ProduceListing` items. |
| **FR-03** | Cart & Wishlist | Buyers can add/remove items in `Cart` and `Wishlist`, and convert cart items into purchase requests via checkout. |
| **FR-04** | Direct Orders | Buyers submit `BuyerRequest`; farmers accept (atomically reserving stock and creating an `Order`) or reject. |
| **FR-05** | Order Lifecycle | Orders follow strict role-based state transitions (`confirmed` -> `preparing` -> `ready` -> `collected` -> `completed`, or `cancelled` with stock restoration). |
| **FR-06** | Pickup Verification | Orders link to `PickupSlot` and `PickupBooking` with a 6-character code and QR code verified by the farmer at pickup. |
| **FR-07** | Farm Operations | Farmers manage `Farm` profiles, submit `VerificationRequest` documents, plan `HarvestPlan`, track `InventoryBatch` & `StockMovement`, and log `Expense`. |
| **FR-08** | B2B Bulk & Quotes | Buyers post `BulkPurchaseRequest`; farmers submit `Quotation` offers; buyers accept/reject quotes and negotiate rounds. |
| **FR-09** | Payments & Reviews | Buyers record manual/UPI/bank payments (`PaymentRecord`) once per active order; verified payments generate PDF receipts; buyers submit verified `Review` ratings. |
| **FR-10** | Messaging & Alerts | Buyers and farmers exchange order-linked messages (`Conversation`, `Message`) and receive `Notification` alerts. |
| **FR-11** | Admin Governance | Admins manage users (`active`, `pending_review`, `suspended`), review verifications, moderate flagged listings, verify payments, resolve disputes/tickets, configure `SystemSettings`, and inspect `AuditLog`. |
| **FR-12** | Analytics & Exports | Farmers, buyers, and admins view Recharts analytics and export CSV (`orders`, `stock`) and PDF (`finance`, `receipt`) reports. |

### 5.2 Non-Functional Requirements

| Category | Requirement |
| :--- | :--- |
| **Security** | Passwords hashed with `bcryptjs` (salt rounds: 10); JWT session strategy via NextAuth v5; server-side RBAC (`requireAuth`, `requireRole`) on every protected API route; Zod schema validation on all inputs. |
| **Data Integrity** | Atomic conditional stock updates (`availableQuantity: { $gte: qty }`); `runInTransaction` helper supporting MongoDB Atlas ACID transactions with automatic standalone MongoDB fallback. |
| **Performance** | Compound MongoDB indexes on `ProduceListing`, `Order`, `InventoryBatch`, `AuditLog`, `SupportTicket`, and `BulkPurchaseRequest`; singleton Mongoose connection caching (`globalThis.mongooseCache`). |
| **Usability** | Responsive Tailwind CSS v4 UI across mobile, tablet, and desktop; one-click Quick Demo Login for testing all 5 seeded accounts. |
| **Maintainability** | Strict TypeScript (`tsc --noEmit`), ESLint 9, modular `src/lib/` utilities, and automated Vitest + Playwright test suites. |

---

## 6. Complete User Roles and Permissions

| Role | Access Scope | Allowed Actions | Restricted Actions |
| :--- | :--- | :--- | :--- |
| **Guest (Unauthenticated)** | `/`, `/marketplace`, `/listings/[id]`, `/login`, `/register` | View active listings, categories, public stats; register or sign in | Cannot create requests, cart, orders, reviews, or access `/dashboard/*` |
| **Buyer (`buyer`)** | `/dashboard/buyer`, `/dashboard/profile`, `/marketplace` | Manage `Cart`, `Wishlist`, `FarmerFollower`; create `BuyerRequest`, `BulkPurchaseRequest`, `PaymentRecord`, `Review`, `Dispute`, `SupportTicket`, `FlaggedListing`; cancel `confirmed` requests/orders; accept/reject `Quotation` | Cannot publish listings, accept requests, verify pickups, or access `/dashboard/farmer` or `/dashboard/admin` |
| **Farmer (`farmer`)** | `/dashboard/farmer`, `/dashboard/profile`, `/marketplace` | Manage `Farm`, `VerificationRequest`, `ProduceListing`, `InventoryBatch`, `HarvestPlan`, `StockMovement`, `Expense`, `PickupSlot`; accept/reject `BuyerRequest`; update order status; verify pickup codes; submit `Quotation` | Cannot place buyer orders, approve own verification, or access `/dashboard/admin` |
| **Administrator (`admin`)** | `/dashboard/admin`, `/dashboard/profile`, `/marketplace` | Full platform oversight: manage user `accountStatus`, approve/reject/revoke `VerificationRequest`, hide/restore listings, resolve `FlaggedListing`, `Dispute`, `SupportTicket`, verify `PaymentRecord`, cancel orders, configure `SystemSettings`, view `AuditLog` & analytics | Cannot suspend own active admin account or the final active admin |

---

## 7. All Modules and Submodules with Detailed Features

1. **Authentication & Profile Module**: Login (`/login` with Quick Demo Login for Buyer 1, Buyer 2, Farmer 1, Farmer 2, Super Admin), Registration (`/register`), Profile Settings (`/dashboard/profile`), Default Admin Bootstrap (`bootstrap-admin.ts`).
2. **Public Marketplace & Discovery Module**: Home showcase (`/`), Marketplace (`/marketplace`) with search, category, district, price range, sort, grid/list toggle, quick cart/wishlist toggles, Listing Detail (`/listings/[id]`), Side-by-Side Compare.
3. **Farmer Operations Hub (`/dashboard/farmer`)**:
   - *Dashboard Overview*: KPIs, quick navigation.
   - *My Listings*: Publish new produce, pause/resume listings.
   - *Inventory & Harvest*: `InventoryBatch` management, `HarvestPlan` scheduling, `StockMovement` ledger, CSV stock export.
   - *Buyer Requests & Bulk Tenders*: Accept & Reserve / Reject incoming `BuyerRequest`; view open `BulkPurchaseRequest` and submit `Quotation`.
   - *Orders & Pickup*: Update status (`confirmed` -> `preparing` -> `ready` -> `collected` -> `completed`), schedule pickup slots, verify 6-char pickup codes.
   - *Farm Profile & Verification*: Multi-farm management, certifications, KYC document submission.
   - *Finance & Expenses*: Farm `Expense` logging, revenue summary.
   - *Sales Analytics & Messages*: Recharts charts, CSV exports, buyer-farmer chat.
4. **Buyer Portal (`/dashboard/buyer`)**:
   - *Dashboard Overview*: Total spending, active orders, pending requests, completed pickups, monthly spending & category charts, upcoming collections, quick reorder, followed farms, notifications.
   - *My Orders & Purchase Requests*: Track order timeline, cancel eligible requests.
   - *My Cart & Wishlist*: Manage items, one-click checkout.
   - *Payments & Pickup*: Submit manual/UPI/bank payment records (duplicate-protected), download verified Receipt PDFs, submit verified purchase reviews.
   - *Bulk Orders*: Post `BulkPurchaseRequest`, view received farmer `Quotation`s, accept/reject quotes.
   - *Spend Reports & Reviews/Support*: Analytics charts, disputes, support tickets.
5. **Administrator Console (`/dashboard/admin`)**:
   - *Dashboard Overview*: Platform KPIs, Operations Action Cards (Verifications, Disputes/Tickets, Verified Payments, Active Accounts), recent listings/orders, verification queue, disputes/flags, categories strip.
   - *Users*: Search, role filter, suspend/activate accounts.
   - *Verification*: Approve, reject, or revoke farmer verification requests.
   - *Listings & Categories*: Moderate listings (`Hide` / `Restore`), add/toggle categories.
   - *Orders*: Filter across all 6 statuses, `Cancel & Restore` stock.
   - *Financial*: Verify/reject submitted payments, export Financial PDF.
   - *Disputes & Support*: Resolve disputes (`resolved_mutual`) and support tickets.
   - *Analytics*: 4 Recharts visualizations + Orders/Stock CSV exports.
   - *Settings & Audit Logs*: Configure platform name, currency, cancellation window, announcement banner, maintenance mode; inspect `AuditLog`.

---

## 8. Module-Wise Functionalities and Business Logic

### 8.1 Atomic Stock Reservation & Order State Machine (`src/lib/order-state.ts`)
- **Stock Reservation:** When a farmer accepts a `BuyerRequest`, `ProduceListing.findOneAndUpdate` checks `{ _id, status: "active", availableQuantity: { $gte: requestedQuantity } }` and decrements `availableQuantity` atomically. If remaining quantity reaches `0`, status automatically transitions to `sold_out`.
- **Allowed Order Transitions:**
  - `confirmed` -> `preparing` (`farmer`, `admin`), `ready` (`farmer`, `admin`), `cancelled` (`farmer`, `buyer`, `admin`)
  - `preparing` -> `ready` (`farmer`, `admin`), `cancelled` (`farmer`, `admin`)
  - `ready` -> `collected` (`farmer`, `admin`), `completed` (`farmer`, `admin`), `cancelled` (`farmer`, `admin`)
  - `collected` -> `completed` (`farmer`, `admin`)
  - `completed` & `cancelled` -> terminal states (no further transitions)
- **Stock Restoration:** Cancelling an order from `confirmed`, `preparing`, or `ready` (when `stockRestored === false`) increments `ProduceListing.availableQuantity` back by `order.quantity` and restores `sold_out` listings to `active`.

### 8.2 Payment Duplicate Guard & Verification
- Buyers can submit payment (`cash_on_pickup`, `upi`, `bank_transfer`) once per active order.
- Backend (`POST /api/buyer/payments`) rejects duplicate submissions with `409 Conflict` if `paymentStatus` is already `submitted` or `verified`, and updates existing `pending`/`rejected` records cleanly.
- Verified payments (`paymentStatus === "verified"`) unlock PDF receipt generation (`GET /api/buyer/payments?receiptOrderId=...`).

### 8.3 Bulk Purchase & Quotation Workflow
- Buyers post a `BulkPurchaseRequest` (`open`).
- Farmers view `open` / `receiving_quotes` requests in their **Buyer Requests** tab and submit a `Quotation` (`sent`), automatically incrementing `receivedQuotations` and updating status to `receiving_quotes`.
- Buyers review all received quotations in **Bulk Orders** and click **Accept Quote** (marking the quotation `accepted` and the bulk request `completed` with `selectedQuotationId`) or **Reject**.

---

## 9. Complete End-to-End Project Workflow

1. **Onboarding & Verification:** Farmer registers -> creates `Farm` profile -> submits `VerificationRequest` -> Admin reviews and approves (`FarmerProfile.verificationStatus = "approved"`).
2. **Listing & Inventory:** Farmer publishes `ProduceListing` and optionally links `InventoryBatch` and `HarvestPlan`.
3. **Discovery & Request:** Buyer browses `/marketplace`, adds to `Cart`/`Wishlist`, or submits a `BuyerRequest` (or posts a `BulkPurchaseRequest`).
4. **Acceptance & Stock Lock:** Farmer accepts `BuyerRequest` -> `runInTransaction` decrements `ProduceListing.availableQuantity` and creates `Order` (`confirmed`).
5. **Preparation & Pickup:** Farmer marks order `preparing` -> `ready` (generating/confirming pickup slot & 6-char/QR code) -> verifies code at farm gate -> marks `collected` -> `completed`.
6. **Payment & Review:** Buyer records payment -> Farmer/Admin verifies payment -> Buyer downloads PDF receipt and submits verified `Review`.
7. **Governance:** Any listing flags, order disputes, or support tickets are resolved by Admin with immutable `AuditLog` entries.

---

## 10. User-Wise Workflows and System Process Flows

- **Farmer Flow:** Sign in -> Complete Farm Profile & Verification -> Publish Produce -> Monitor Buyer Requests & Open Bulk Tenders -> Accept Request (auto-creates Order) -> Prepare Order -> Mark Ready -> Verify Buyer Pickup Code -> Mark Collected/Completed -> Track Expenses & Analytics.
- **Buyer Flow:** Sign in -> Browse Marketplace / Compare Listings -> Add to Cart or Request Produce -> Track Order Status -> Submit Payment Record -> Pick up at Farm Gate with Pickup Code -> Download Verified Receipt PDF -> Leave Verified Review (or raise Dispute/Support Ticket).
- **Admin Flow:** Sign in -> Review Overview Action Cards -> Approve/Reject Farmer Verifications -> Moderate Flagged Listings & Users -> Verify Pending Payments -> Resolve Disputes & Support Tickets -> Monitor Analytics & Audit Logs -> Configure System Settings.

---

## 11. Recommended Technology Stack with Technical Justification

| Technology | Version (`package.json`) | Justification |
| :--- | :--- | :--- |
| **Next.js (App Router)** | `^15.3.2` | Unified full-stack framework combining React SSR/CSR frontend and serverless REST Route Handlers (`/api/*`) in one TypeScript codebase. |
| **React** | `^19.1.0` | Component-driven UI with hooks and Suspense boundaries for responsive dashboards. |
| **TypeScript** | `^5.8.3` | Compile-time type safety across Mongoose schemas, API payloads, and UI components. |
| **MongoDB + Mongoose** | `^8.15.1` | Flexible document model suited for nested farm locations, status histories, negotiation rounds, and compound indexing. |
| **NextAuth (Auth.js v5)** | `5.0.0-beta.28` | Secure JWT session management, Credentials provider, and Edge-compatible middleware route protection. |
| **Zod** | `^3.25.32` | Declarative runtime request validation with structured field-level error reporting. |
| **Tailwind CSS** | `^4.1.7` | Rapid, consistent utility-first styling with custom FarmGate palette (`#183C36`, `#E18B48`, `#F4F0E7`). |
| **Recharts** | `^2.15.3` | Responsive SVG charts (`BarChart`, `AreaChart`, `PieChart`) for sales, order status, and stock analytics. |
| **jsPDF & QRCode** | `^4.2.1` / `^1.5.4` | Client/server PDF report & receipt generation and farm-gate pickup QR code generation. |
| **Vitest & Playwright** | `^3.1.4` / `^1.65.2` | Fast unit/component testing (`vitest`) and automated end-to-end browser verification (`playwright`). |

---

## 12. Complete System Architecture

FarmGate Connect follows a **3-Tier Modular Monolith** architecture inside Next.js App Router:
1. **Presentation Tier (`src/app/**/*.tsx`, `src/components/**/*.tsx`)**: Client & Server Components, role-based `DashboardShell`, `Navbar`, and Recharts/Tailwind UI.
2. **Application / API Tier (`src/app/api/**/route.ts`, `src/middleware.ts`, `src/lib/*`)**: NextAuth middleware guards `/dashboard/*`; Route Handlers enforce `requireAuth()` / `requireRole()`, validate inputs with Zod, execute business logic (`order-state.ts`, `audit.ts`, `pdf.ts`, `csv.ts`), and normalize errors (`api-response.ts`).
3. **Data Tier (`src/models/*.ts`, `src/lib/db.ts`, MongoDB)**: 31 Mongoose models accessed via cached singleton connection (`connectDB`) and `runInTransaction`.

---

## 13. Frontend Architecture and Folder Structure

```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx          # Sign-in + Quick Demo Login (5 accounts)
│   │   └── register/page.tsx       # Farmer/Buyer registration
│   ├── dashboard/
│   │   ├── layout.tsx              # Shared DashboardShell wrapper
│   │   ├── admin/page.tsx          # Super Admin Console (9 tabs)
│   │   ├── buyer/page.tsx          # Buyer Portal (9 tabs)
│   │   ├── farmer/page.tsx         # Farmer Hub (9 tabs)
│   │   └── profile/page.tsx        # User Profile & Password settings
│   ├── listings/[id]/page.tsx      # Produce detail + request submission + flag
│   ├── marketplace/page.tsx        # Filterable produce catalog
│   ├── globals.css                 # Tailwind v4 theme & styles
│   ├── layout.tsx                  # Root layout + Providers + Navbar
│   └── page.tsx                    # Landing page (live DB stats & featured crops)
└── components/
    ├── admin/AdminAdvancedModules.tsx
    ├── auth/AuthShell.tsx
    ├── buyer/BuyerAdvancedModules.tsx
    ├── dashboard/DashboardShell.tsx
    ├── farmer/FarmProfileTab.tsx
    ├── farmer/FarmerAdvancedModules.tsx
    ├── home/HomeProductCard.tsx
    ├── orders/StatusTimeline.tsx
    ├── reports/AnalyticsPanel.tsx
    └── ui/ (ConfirmDialog, DataTable, EmptyState, KpiCard, LoadingSkeleton, PageHeader, StatusBadge)
```

---

## 14. Backend Architecture and Folder Structure

```text
src/
├── middleware.ts                   # NextAuth JWT route guard (/dashboard/*, /login, /register)
├── lib/
│   ├── api-response.ts             # ok(), fail(), AppError, handleApiError()
│   ├── audit.ts                    # recordAuditLog() helper
│   ├── auth.config.ts              # Edge-safe NextAuth JWT/session callbacks
│   ├── auth.ts                     # NextAuth Credentials provider + bcrypt verification
│   ├── bootstrap-admin.ts          # ensureDefaultAdmin() auto-seeder
│   ├── csv.ts                      # CSV export formatter
│   ├── db.ts                       # connectDB() singleton + runInTransaction()
│   ├── order-state.ts              # Order transition matrix + stock restoration eligibility
│   ├── pdf.ts                      # generateSimplePdfReport() via jsPDF
│   ├── rbac.ts                     # requireAuth(), requireRole()
│   └── validators/ (auth.ts, listing.ts, order.ts)
├── models/                         # 31 Mongoose schemas
├── scripts/
│   ├── clear-db.ts                 # clearDatabase() CLI (--drop supported)
│   └── seed.ts                     # Full 31-model seeder (--clear supported)
└── app/api/                        # 48 REST API Route Handlers
```

---

## 15. Database Architecture and Complete Schema

The database uses **MongoDB** with **31 Mongoose models** organized across 7 domains:

| # | Model (`src/models/`) | Collection | Key Fields & Indexes |
| :--- | :--- | :--- | :--- |
| 1 | `User` | `users` | `email` (unique), `passwordHash` (`select: false`), `role` (`farmer`/`buyer`/`admin`), `accountStatus`, `location` |
| 2 | `Category` | `categories` | `name` (unique), `slug` (unique), `description`, `isActive` |
| 3 | `FarmerProfile` | `farmerprofiles` | `userId` (unique), `farmingMethods`, `totalFarmArea`, `upiId`, `verificationStatus`, `avgRating` |
| 4 | `BuyerProfile` | `buyerprofiles` | `userId` (unique), `buyerType`, `businessName`, `gstNumber`, `preferredCategories`, `isVerifiedBusiness` |
| 5 | `Farm` | `farms` | `farmerId` (index), `farmName`, `district`, `postalCode`, `cropCategories`, `certifications`, `isPrimary` |
| 6 | `VerificationRequest` | `verificationrequests` | `farmerId`, `farmId`, `status` (`pending`/`under_review`/`approved`/`rejected`/`info_requested`), `submittedDocuments`, `statusHistory` |
| 7 | `ProduceListing` | `producelistings` | `farmerId`, `categoryId`, `title`, `sellingUnit`, `initialQuantity`, `availableQuantity`, `askingPrice`, `qualityGrade`, `status`, text index |
| 8 | `InventoryBatch` | `inventorybatches` | `batchNumber` (unique), `farmerId`, `listingId`, `batchSource`, `totalQuantity`, `availableQuantity`, `soldQuantity` |
| 9 | `HarvestPlan` | `harvestplans` | `farmerId`, `farmId`, `listingId`, `plannedHarvestDate`, `estimatedQuantity`, `status`, `hasBeenConvertedToInventory` |
| 10 | `StockMovement` | `stockmovements` | `farmerId`, `listingId`, `batchId`, `movementType`, `quantity`, `previousQuantity`, `newQuantity`, `referenceType` |
| 11 | `Expense` | `expenses` | `farmerId`, `listingId`, `expenseCategory`, `amount`, `currency`, `expenseDate`, `relatedHarvestPlan` |
| 12 | `PickupSlot` | `pickupslots` | `farmerId`, `slotDate`, `startTime`, `endTime`, `location`, `district`, `maxCapacity`, `bookedCount` |
| 13 | `BuyerRequest` | `buyerrequests` | `listingId`, `buyerId`, `farmerId`, `requestedQuantity`, `unitPriceSnapshot`, `quotedTotal`, `status` |
| 14 | `Order` | `orders` | `orderNumber` (unique), `requestId` (unique), `listingId`, `buyerId`, `farmerId`, `quantity`, `totalAmount`, `status`, `stockRestored`, `statusHistory` |
| 15 | `PickupBooking` | `pickupbookings` | `orderId` (unique), `pickupSlotId`, `buyerId`, `farmerId`, `pickupCode` (`[A-Z0-9]{6}`), `qrCodeData`, `status`, `isCodeUsed` |
| 16 | `PaymentRecord` | `paymentrecords` | `orderId`, `buyerId`, `farmerId`, `amount`, `paymentMethod`, `paymentStatus`, `referenceNumber`, `verifiedBy`, `refundAmount` |
| 17 | `Review` | `reviews` | `orderId` (unique), `listingId`, `farmerId`, `buyerId`, `overallRating` (1–5), `qualityRating`, `freshnessRating`, `isVerifiedPurchase` |
| 18 | `Cart` | `carts` | `buyerId` (unique), `items` (`listingId`, `farmerId`, `quantity`, `sellingUnit`, `priceAtAdd`), `totalItems` |
| 19 | `Wishlist` | `wishlists` | `buyerId` (unique), `items` (`listingId`, `notifyOnRestock`, `notifyOnPriceChange`) |
| 20 | `FarmerFollower` | `farmerfollowers` | Compound unique `(buyerId, farmerId)`, `notifyOnNewListing`, `notifyOnRestock` |
| 21 | `BulkPurchaseRequest` | `bulkpurchaserequests` | `buyerId`, `categoryId`, `productDescription`, `requiredQuantity`, `requiredUnit`, `targetPricePerUnit`, `status`, `expiresAt` |
| 22 | `Quotation` | `quotations` | `bulkRequestId`, `farmerId`, `buyerId`, `quotedQuantity`, `quotedUnit`, `unitPrice`, `totalPrice`, `validUntil`, `status` |
| 23 | `Negotiation` | `negotiations` | `quotationId`, `bulkRequestId`, `farmerId`, `buyerId`, `rounds` (array), `currentStatus`, `finalPrice` |
| 24 | `Conversation` | `conversations` | `participants` (length 2), `orderId`, `lastMessage`, `unreadCounts`, `conversationType` |
| 25 | `Message` | `messages` | `conversationId`, `senderId`, `senderRole`, `content`, `messageType`, `isRead` |
| 26 | `Dispute` | `disputes` | `disputeNumber` (unique), `orderId`, `raisedBy`, `againstUserId`, `disputeType`, `status`, `assignedTo`, `resolution` |
| 27 | `FlaggedListing` | `flaggedlistings` | `listingId`, `reportedBy`, `reason`, `resolutionStatus`, `reviewedBy` |
| 28 | `SupportTicket` | `supporttickets` | `ticketNumber` (unique), `createdBy`, `createdByRole`, `category`, `priority`, `status`, `responses` |
| 29 | `Notification` | `notifications` | `userId`, `notificationType`, `title`, `message`, `isRead`, `priority` |
| 30 | `AuditLog` | `auditlogs` | `actor`, `actorRole`, `actorEmail`, `action`, `entityType`, `entityId`, `entityIdentifier`, `severity` |
| 31 | `SystemSettings` | `systemsettings` | `key` (unique), `value` (`Mixed`), `category`, `label`, `isPublic` |

---

## 16. Entity Relationships and Data Dictionary

- **1-to-1 Relationships:** `User` <-> `FarmerProfile`, `User` <-> `BuyerProfile`, `User` <-> `Cart`, `User` <-> `Wishlist`, `BuyerRequest` <-> `Order`, `Order` <-> `PickupBooking`, `Order` <-> `Review`.
- **1-to-Many Relationships:** `User (farmer)` -> `Farm`, `ProduceListing`, `InventoryBatch`, `HarvestPlan`, `StockMovement`, `Expense`, `PickupSlot`; `Category` -> `ProduceListing`, `BulkPurchaseRequest`; `BulkPurchaseRequest` -> `Quotation`; `Quotation` -> `Negotiation`; `Conversation` -> `Message`.
- **Many-to-Many Relationships:** `User (buyer)` <-> `User (farmer)` via `FarmerFollower` and `Conversation`.

---

## 17. Complete API Specification with Endpoints and Request/Response Examples

All API responses follow a unified envelope from `src/lib/api-response.ts`:
- Success: `{ "ok": true, "data": ... }`
- Error: `{ "ok": false, "error": "Message", "details": ... }`

### 17.1 Endpoint Inventory (48 Route Handlers)

| Domain | Endpoints |
| :--- | :--- |
| **System & Auth** | `GET /api/health`, `GET /api/stats`, `POST /api/register`, `* /api/auth/[...nextauth]`, `GET/PATCH /api/profile`, `POST /api/upload` |
| **Marketplace & Catalog** | `GET/POST/PATCH /api/categories`, `GET/POST /api/listings`, `GET/PATCH/DELETE /api/listings/[id]`, `POST /api/listings/[id]/flag` |
| **Requests & Orders** | `GET/POST /api/requests`, `POST /api/requests/[id]/accept`, `POST /api/requests/[id]/reject`, `POST /api/requests/[id]/cancel`, `GET /api/orders`, `PATCH /api/orders/[id]/status`, `GET/POST /api/orders/[id]/pickup` |
| **Farmer Operations** | `GET /api/farmer/dashboard-stats`, `GET/POST/PATCH /api/farmer/farm`, `GET/POST /api/farmer/verification`, `GET/POST/PATCH /api/farmer/inventory`, `GET /api/farmer/inventory/export`, `GET/POST/PATCH /api/farmer/harvest-plans`, `GET/POST/PATCH /api/farmer/finance`, `GET/POST/PATCH /api/farmer/pickup-slots`, `POST /api/farmer/pickup-verify` |
| **Buyer Operations** | `GET /api/buyer/dashboard-stats`, `GET/POST/DELETE /api/buyer/cart`, `POST /api/buyer/checkout`, `GET/POST/DELETE /api/buyer/wishlist`, `GET/POST/DELETE /api/buyer/follows`, `GET /api/buyer/recommendations`, `GET/POST /api/buyer/payments`, `GET/POST/PATCH /api/buyer/bulk-requests` |
| **Communication & Support** | `GET/POST /api/messages`, `GET/PATCH /api/notifications`, `GET/POST /api/reviews`, `GET/POST /api/disputes`, `GET/POST /api/support` |
| **Admin & Reports** | `GET/PATCH /api/admin/users`, `GET/PATCH /api/admin/verifications`, `GET/PATCH /api/admin/listings`, `GET/PATCH /api/admin/flags`, `GET/PATCH /api/admin/finance`, `GET/PATCH /api/admin/disputes`, `GET/PATCH /api/admin/settings`, `GET /api/reports`, `GET /api/reports/export` |

### 17.2 Representative Request / Response Examples

**1. Accept Purchase Request (`POST /api/requests/[id]/accept`)**
```json
// Request Body
{
  "scheduledSlot": "Tomorrow 8 AM - 10 AM",
  "instructions": "Collect at main farm gate"
}

// Response (201 Created)
{
  "ok": true,
  "data": {
    "orderNumber": "FGC-20261207-4766",
    "status": "confirmed",
    "quantity": 5,
    "totalAmount": 160,
    "stockRestored": false
  }
}
```

**2. Submit Buyer Payment (`POST /api/buyer/payments`)**
```json
// Request Body
{
  "orderId": "6753...",
  "paymentMethod": "upi",
  "referenceNumber": "TXN900012"
}

// Response (201 Created)
{
  "ok": true,
  "data": {
    "paymentStatus": "submitted",
    "paymentMethod": "upi",
    "amount": 160
  }
}
```

---

## 18. Complete UI/UX Page and Screen Specifications

| Route | Role | Purpose & Key UI Elements |
| :--- | :--- | :--- |
| `/` | Public | Hero banner, live platform counters, featured produce cards (`HomeProductCard`), how-it-works flow |
| `/login` | Public | Email/password form + 5 one-click Quick Demo Login buttons (`Buyer 1`, `Buyer 2`, `Farmer 1`, `Farmer 2`, `Super Admin`) |
| `/register` | Public | Role selection (`farmer`/`buyer`), farm name (conditional), district/town, password |
| `/marketplace` | Public / Auth | Sidebar filters (search, category, district, price range), sort, grid/list view, cart & wishlist quick toggles |
| `/listings/[id]` | Public / Auth | Full produce specs, farmer details, purchase request form, flag listing modal |
| `/dashboard/farmer` | Farmer | 9 tabs: Dashboard, My Listings, Inventory, Buyer Requests (+ Open Bulk Requests), Orders & Pickup, Sales Analytics, Messages, Farm Profile, Finance |
| `/dashboard/buyer` | Buyer | 9 tabs: Dashboard, My Orders, Purchase Requests, My Cart & Wishlist, Payments & Pickup (+ Reviews), Bulk Orders (+ Received Quotations), Spend Reports, Compare, Reviews & Support |
| `/dashboard/admin` | Admin | 9+ tabs: Dashboard Overview, Users, Verification, Listings, Orders, Financial, Disputes, Analytics, Settings & Audit Logs, Flags, Categories |
| `/dashboard/profile` | Auth | Update name, phone, farmName, district, town, address |

---

## 19. Authentication, Authorization and Security Architecture

- **Password Security:** `bcryptjs` with 10 salt rounds; `passwordHash` has `select: false` in `UserSchema`.
- **Session Management:** NextAuth v5 JWT strategy (`src/lib/auth.config.ts`) storing `id`, `role`, and `accountStatus` in encrypted HTTP-only cookies.
- **Route Protection:**
  - **Edge Middleware (`src/middleware.ts`):** Redirects unauthenticated users from `/dashboard/*` to `/login?callbackUrl=...`, and enforces role-to-dashboard isolation (`/dashboard/farmer`, `/dashboard/buyer`, `/dashboard/admin`).
  - **API RBAC (`src/lib/rbac.ts`):** Every protected Route Handler calls `requireAuth()` or `requireRole([...])` and rejects `suspended` accounts with `403 Forbidden`.
- **Input Validation:** Zod schemas (`src/lib/validators/*`) sanitize and validate all request payloads before database writes.

---

## 20. Third-Party Integrations

- **MongoDB Atlas / MongoDB Server:** Cloud or local document database (`MONGODB_URI`).
- **AI/ML & IoT Integrations:** `[NOT PROVIDED — Current codebase does not include external AI/ML or IoT hardware integrations; listed under Future Enhancements.]`

---

## 21. System Diagrams (Mermaid)

### 21.1 Complete End-to-End Project Workflow
```mermaid
flowchart LR
    A["Farmer Registers & Verifies Farm"] --> B["Farmer Publishes Produce Listing"]
    B --> C["Buyer Browses Marketplace"]
    C --> D["Buyer Submits Purchase Request or Bulk Tender"]
    D --> E{"Farmer Accepts / Quotes?"}
    E -- "Rejected" --> F["Request Closed"]
    E -- "Accepted" --> G["Atomic Stock Reservation & Order Created"]
    G --> H["Preparing -> Ready with Pickup Code"]
    H --> I["Buyer Records Payment & Collects at Farm Gate"]
    I --> J["Verified Receipt PDF & Verified Review"]
```

### 21.2 System Architecture
```mermaid
flowchart TD
    U["Web Browser (Farmer / Buyer / Admin)"] --> MW["Next.js Middleware (JWT Role Guard)"]
    MW --> UI["Next.js App Router Pages & React Components"]
    MW --> API["Next.js API Route Handlers (/api/*)"]
    API --> VAL["Zod Validators & RBAC (requireRole)"]
    VAL --> SVC["Domain Services (order-state, audit, pdf, csv)"]
    SVC --> DB["Mongoose ODM (connectDB & runInTransaction)"]
    DB --> MONGO["MongoDB Database (31 Collections)"]
```

### 21.3 Order State Machine
```mermaid
stateDiagram-v2
    [*] --> confirmed: Farmer Accepts Request
    confirmed --> preparing: Farmer Prepares
    confirmed --> ready: Farmer Marks Ready
    confirmed --> cancelled: Cancelled (Stock Restored)
    preparing --> ready: Farmer Marks Ready
    preparing --> cancelled: Cancelled (Stock Restored)
    ready --> collected: Pickup Verified
    ready --> cancelled: Cancelled (Stock Restored)
    collected --> completed: Order Completed
    completed --> [*]
    cancelled --> [*]
```

### 21.4 Database Entity Relationships (Core)
```mermaid
erDiagram
    USER ||--o{ PRODUCE_LISTING : "publishes"
    CATEGORY ||--o{ PRODUCE_LISTING : "classifies"
    PRODUCE_LISTING ||--o{ BUYER_REQUEST : "receives"
    BUYER_REQUEST ||--o| ORDER : "generates"
    ORDER ||--o| PICKUP_BOOKING : "schedules"
    ORDER ||--o{ PAYMENT_RECORD : "tracks"
    ORDER ||--o| REVIEW : "receives"
    USER ||--o{ BULK_PURCHASE_REQUEST : "posts"
    BULK_PURCHASE_REQUEST ||--o{ QUOTATION : "receives"
```

### 21.5 Authentication & API Sequence
```mermaid
sequenceDiagram
    participant B as Browser
    participant M as Middleware
    participant A as NextAuth (/api/auth)
    participant D as MongoDB (User)
    B->>A: POST /api/auth/callback/credentials
    A->>D: findOne({ email }) + bcrypt.compare()
    D-->>A: Valid User (role, accountStatus)
    A-->>B: Set HTTP-Only JWT Cookie
    B->>M: GET /dashboard/admin
    M-->>B: Role == admin -> Allow Access
```

---

## 22. Hardware and Software Requirements

### 22.1 Software Requirements
- **Operating System:** Windows 10/11, macOS, or Linux
- **Runtime:** Node.js v20+ (`npm` v10+)
- **Database:** MongoDB Community Server (local) or MongoDB Atlas
- **Browser:** Chrome, Edge, or Firefox (latest)
- **IDE:** VS Code / Antigravity IDE

### 22.2 Hardware Requirements
- **Development Machine:** `[NOT PROVIDED — Recommended minimum: Intel i5 / Ryzen 5, 8 GB+ RAM (16 GB recommended for Next.js dev), 10 GB free disk space]`
- **Production Server:** `[NOT PROVIDED — Cloud Node.js hosting such as Vercel/Render/VPS + MongoDB Atlas]`

---

## 23. Complete Development and Implementation Methodology

The project follows an **Iterative & Incremental Agile Methodology**:
1. **Requirement & Schema Modeling:** Define 31 Mongoose schemas and Zod validators first.
2. **Security & Core APIs:** Build NextAuth v5 authentication, RBAC guards, and atomic order/stock APIs.
3. **Role-Based Portals:** Implement Marketplace, Farmer Hub, Buyer Portal, and Admin Console iteratively.
4. **Seeding & Verification:** Build full 31-model seed/clear scripts, run `tsc --noEmit`, Vitest unit tests, and Playwright E2E flows.

---

## 24. Phase-Wise Implementation Roadmap & Priority Task Breakdown

### Phase 1: Project Initialization & Database Foundation (`Critical`)
- **Objective:** Set up Next.js 15 TypeScript project, Tailwind CSS v4, environment config, and MongoDB connection layer.
- **Tasks:**
  - `PH01-T01`: Initialize Next.js 15 + TypeScript + Tailwind CSS v4 (`package.json`, `tsconfig.json`, `next.config.ts`). *(Mandatory, First)*
  - `PH01-T02`: Configure `.env.local` (`MONGODB_URI`, `AUTH_SECRET`, `AUTH_URL`). *(Mandatory, depends on PH01-T01)*
  - `PH01-T03`: Implement `src/lib/db.ts` (`connectDB` singleton + `runInTransaction` standalone fallback) and `src/lib/api-response.ts`. *(Mandatory, depends on PH01-T02)*
- **Testing & Completion Criteria:** `GET /api/health` returns `200 OK`; `npm run typecheck` passes.

### Phase 2: Authentication, RBAC & Core Models (`Critical`)
- **Objective:** Implement user accounts, password hashing, NextAuth JWT sessions, and role-based middleware.
- **Tasks:**
  - `PH02-T01`: Create `User`, `Category`, `FarmerProfile`, `BuyerProfile`, `Farm` models. *(Mandatory, depends on PH01-T03)*
  - `PH02-T02`: Implement `src/lib/auth.ts`, `src/lib/auth.config.ts`, `src/middleware.ts`, `src/lib/rbac.ts`, and `src/lib/bootstrap-admin.ts`. *(Mandatory, depends on PH02-T01)*
  - `PH02-T03`: Build `/api/register`, `/login` (with Quick Demo Login), and `/register` pages. *(Mandatory, depends on PH02-T02)*
- **Testing & Completion Criteria:** Farmer, Buyer, and Admin login redirects to respective `/dashboard/*` routes; unauthorized cross-role access returns `403`.

### Phase 3: Marketplace, Listings & Direct Order Engine (`Critical`)
- **Objective:** Build produce listing CRUD, marketplace discovery, purchase requests, atomic stock reservation, and order lifecycle.
- **Tasks:**
  - `PH03-T01`: Create `ProduceListing`, `BuyerRequest`, `Order`, `PickupSlot`, `PickupBooking` models. *(Mandatory, depends on PH02-T01)*
  - `PH03-T02`: Build `/api/listings`, `/api/requests`, `/api/requests/[id]/accept` (atomic stock decrement), `/reject`, `/cancel`, and `/api/orders/[id]/status`. *(Mandatory, depends on PH03-T01, PH02-T02)*
  - `PH03-T03`: Build `/`, `/marketplace`, and `/listings/[id]` UI pages. *(Parallel with PH03-T02 once API contracts exist)*
- **Testing & Completion Criteria:** Accepting a request decrements stock atomically; cancelling restores stock.

### Phase 4: Farmer Operations & Buyer Engagement Modules (`High`)
- **Objective:** Implement inventory batches, harvest plans, expenses, cart/wishlist, payments, reviews, and bulk tenders.
- **Tasks:**
  - `PH04-T01`: Create `InventoryBatch`, `HarvestPlan`, `StockMovement`, `Expense` models & `/api/farmer/*` routes. *(Parallelizable with PH04-T02)*
  - `PH04-T02`: Create `Cart`, `Wishlist`, `FarmerFollower`, `PaymentRecord`, `Review`, `BulkPurchaseRequest`, `Quotation`, `Negotiation` models & `/api/buyer/*` routes. *(Depends on PH03-T01)*
  - `PH04-T03`: Build `/dashboard/farmer` and `/dashboard/buyer` UI tabs. *(Depends on PH04-T01, PH04-T02)*
- **Testing & Completion Criteria:** Cart checkout, duplicate-safe payment submission, PDF receipt download, and buyer-farmer bulk quotation flow pass end-to-end.

### Phase 5: Admin Governance, Analytics & Messaging (`High`)
- **Objective:** Implement admin moderation, verifications, disputes, support tickets, charts, exports, and audit logging.
- **Tasks:**
  - `PH05-T01`: Create `VerificationRequest`, `Dispute`, `FlaggedListing`, `SupportTicket`, `Notification`, `Conversation`, `Message`, `AuditLog`, `SystemSettings`. *(Depends on PH02-T01)*
  - `PH05-T02`: Build `/api/admin/*`, `/api/reports`, `/api/reports/export`, `/api/messages`, `/api/notifications`. *(Depends on PH05-T01)*
  - `PH05-T03`: Build `/dashboard/admin` (Overview, Users, Verification, Listings, Orders, Financial, Disputes, Analytics, Settings). *(Depends on PH05-T02)*
- **Testing & Completion Criteria:** All 4 Recharts graphs render multi-day data; CSV/PDF exports download cleanly; audit logs persist.

### Phase 6: Database Seeding, Testing & Deployment (`Critical`)
- **Objective:** Finalize full-database seed/clear scripts, automated tests, memory optimization, and production build.
- **Tasks:**
  - `PH06-T01`: Implement `src/scripts/clear-db.ts` and `src/scripts/seed.ts` (2 Farmers, 2 Buyers, 1 Super Admin across all 31 models). *(Depends on PH05-T01)*
  - `PH06-T02`: Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e`, and `npm run build`. *(Mandatory before release)*
- **Deliverables:** Working application, `README.md`, `documentation/DOCUMENTATION.md`, `seed.ts`, `clear-db.ts`.

---

## 25. Testing Strategy and Module-Wise Test Cases

- **Static & Type Checking:** `npm run typecheck` (`tsc --noEmit`), `npm run lint` (`eslint`).
- **Unit & Integration Testing:** `npm test` (`vitest run`).
- **End-to-End Testing:** `npm run test:e2e` (`playwright test`).

| Test ID | Module | Test Scenario | Expected Result |
| :--- | :--- | :--- | :--- |
| **TC-01** | Auth | Click **Super Admin** / **Farmer 1** / **Buyer 1** Quick Demo Login | Redirects to `/dashboard/admin`, `/dashboard/farmer`, `/dashboard/buyer` |
| **TC-02** | Stock | Farmer clicks **Accept & Reserve** on pending `BuyerRequest` | Stock decrements atomically; `Order` created (`confirmed`) |
| **TC-03** | Order Cancel | Farmer/Admin clicks **Cancel & Restore** on `confirmed`/`preparing`/`ready` order | Order becomes `cancelled`; listing stock is restored |
| **TC-04** | Payments | Buyer submits payment for an order, then tries submitting again | First succeeds (`submitted`); order disappears from unpaid dropdown & API returns `409` on duplicate |
| **TC-05** | Bulk Quotes | Buyer posts `BulkPurchaseRequest` -> Farmer sends quote -> Buyer accepts | Bulk request updates from `open` -> `receiving_quotes` -> `completed` |
| **TC-06** | Admin | Admin approves `VerificationRequest` & resolves `Dispute` | Status updates in DB and creates `AuditLog` entry |

---

## 26. Error Handling and Validation Strategy

- All API Route Handlers wrap execution in `try / catch` and delegate to `handleApiError(error)` in `src/lib/api-response.ts`:
  - `AppError` -> custom HTTP status (`400`, `401`, `403`, `404`, `409`)
  - `ZodError` -> `422` with `error.flatten().fieldErrors`
  - MongoDB `11000` -> `409 Duplicate record already exists`
  - MongoDB `MongooseServerSelectionError` / `MongoNetworkError` -> `503 Database connection failed`
  - `CastError` -> `400 Invalid identifier format`

---

## 27. Performance and Security Optimization

- **Database:** `connectDB()` caches the Mongoose connection in `globalThis.mongooseCache` and resets `cached.promise = null` on failure.
- **Memory & Build:** `package.json` configures `--max-old-space-size=4096` for `dev` and `build`, and `next.config.ts` enables `experimental.webpackMemoryOptimizations: true`.
- **Security:** `OverwriteModelError` prevented across all 31 models via `mongoose.models.X || mongoose.model(...)`; `select: false` protects `passwordHash` and admin verification internal notes.

---

## 28. Deployment and Production Configuration

1. **Environment Variables (`.env.local` or host secrets):**
   - `MONGODB_URI` (MongoDB Atlas connection string with IP whitelist or VPC peering)
   - `AUTH_SECRET` (32+ byte random secret generated via `openssl rand -base64 32`)
   - `AUTH_URL` (Production HTTPS URL)
   - `NEXT_PUBLIC_APP_NAME=FarmGate Connect`
2. **Build & Start Commands:**
   ```bash
   npm install
   npm run typecheck
   npm run build
   npm run start
   ```
3. **Database Initialization:**
   ```bash
   npm run db:reset   # Clears & seeds 2 Farmers, 2 Buyers, 1 Super Admin across all 31 models
   ```

---

## 29. Expected Results and Outputs

- Fully functional multi-role agricultural marketplace with live MongoDB persistence.
- Verified `npm run typecheck` (`tsc --noEmit`) passing with exit code `0`.
- Verified `npm run db:reset` populating all 31 collections cleanly (`Users: 5`, `Categories: 8`, `ProduceListings: 16`, `Orders: 10`, etc.).
- `[NOT PROVIDED — Formal Vitest/Playwright execution logs and production deployment URL to be recorded after final test run.]`

---

## 30. Project Limitations

- **Manual Payment Verification:** Payments (`cash_on_pickup`, `upi`, `bank_transfer`) are recorded via reference numbers and verified manually rather than integrated with an automated payment gateway webhook (e.g., Razorpay/Stripe).
- **Local Media Storage:** Produce and verification images reference local/static paths rather than an external cloud object store (e.g., AWS S3 / Cloudinary).
- **No Automated SMS/Email Gateway:** Notifications are persisted in-app (`Notification` collection) without external SMS/email dispatch.

---

## 31. Future Enhancements

- **Payment Gateway Integration:** Integrate Razorpay/UPI Intent webhooks for instant automated settlement verification.
- **Cloud Media Storage:** Integrate Cloudinary or AWS S3 for farm photos, produce galleries, and KYC document uploads.
- **AI/ML Price & Yield Advisory:** Predict regional mandi price trends and optimal harvest windows using historical order data.
- **SMS / WhatsApp Alerts:** Notify farmers and buyers of pickup codes and order updates via WhatsApp/SMS.

---

## 32. Conclusion and References

**Conclusion:** FarmGate Connect delivers a complete, production-structured digital platform for direct farm-to-buyer agricultural commerce, combining atomic inventory safety, scheduled farm-gate logistics, B2B bulk tendering, and comprehensive admin governance.

**References:**
1. Next.js 15 Documentation — https://nextjs.org/docs
2. MongoDB & Mongoose ODM Documentation — https://mongoosejs.com/docs/
3. Auth.js (NextAuth v5) Documentation — https://authjs.dev/
4. Zod Schema Validation — https://zod.dev/
5. Recharts Documentation — https://recharts.org/

---

## 33. Clarifications & Missing Information Checklist

Please provide the following academic/institutional details if you want them inserted into the title header of `documentation/DOCUMENTATION.md`:
1. **Institution / College Name & Department** (`[NOT PROVIDED]`)
2. **Student Name(s), Register/Roll Number(s), & Project Guide Name** (`[NOT PROVIDED]`)
3. **Academic Year & Submission Date** (`[NOT PROVIDED]`)
4. **Target Production Hosting Platform** (e.g., Vercel, Render, AWS EC2) (`[NOT PROVIDED]`)
