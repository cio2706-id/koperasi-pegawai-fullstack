# Project Requirements Document (PRD)

## 1. Project Overview

Koperasi Pegawai Fullstack is a web application designed to streamline the operations of an employee cooperative. It provides two distinct portals—one for cooperative members (to view savings, request payments, and apply for loans) and one for administrative staff (Pengurus) to review, approve, and track those requests. By integrating with Accurate.id’s API, it automates data synchronization for employee records and journal entries, replacing error-prone manual spreadsheets and improving operational accuracy.

This application is being built to reduce administrative overhead, ensure data consistency, and give members and staff a modern, responsive interface. Key objectives include: 1) providing secure, role-based access for members and Pengurus; 2) implementing a multi-level approval workflow for loan and payment requests; and 3) automating journal voucher postings to Accurate.id once approvals are finalized. Success will be measured by achieving under-2-second page loads, zero manual data re-entry between the cooperative system and Accurate.id, and positive user feedback on ease of use.

## 2. In-Scope vs. Out-of-Scope

**In-Scope (Version 1.0):**
- Member login/registration and Pengurus login via Supabase Auth
- Role-Based Access Control (Member vs. Staff/Manager/Treasurer/Chair)
- Home page with a Payment Request Form (amount, date picker, file upload)
- Member Dashboard: view savings data, loan history, request new loan
- Loan Application Form: loan amount simulation, repayment schedule, document uploads
- Multi-Level Approval Workflow: staff → manager → treasurer → chair
- Integration with Accurate.id API: sync employee profiles, post journal vouchers
- Excel upload of monthly savings data (parse via `xlsx` library)
- Dashboards with data tables and interactive charts (savings trends, pending requests)
- Real-time updates (Supabase Realtime Subscriptions)
- Input validation (Zod schemas) and error handling in all API routes
- Containerized development environment (Docker) and deployment on Vercel

**Out-of-Scope (Planned Later):**
- Native mobile applications (iOS/Android)
- Integration with external payment gateways or third-party financial services
- Offline mode or Progressive Web App (PWA) support
- Advanced reporting beyond built-in dashboards (export to PDF, CSV)
- Custom theming beyond light/dark mode toggle
- AI-powered features (chatbots, recommendations)

## 3. User Flow

A typical cooperative member lands on the public Home page, browses informational content, and can initiate a payment request directly from the homepage form. If not already authenticated, they sign up or log in via Supabase Auth, then land on their Member Dashboard. Here they see a summary of their savings (imported via monthly Excel uploads) and loan history (including accurate.id journal vouchers). To apply for a loan, the member clicks “New Loan,” completes a form with amount simulations, repayment options, and document uploads, then submits. A confirmation toast appears, and the loan status changes to “Pending Staff Approval.”

A Pengurus user logs in and lands on the Admin Dashboard, where two tables list pending payment and loan requests. They click into a request to view details in a modal, then either “Approve” or “Reject.” Approvals advance the request through staff → manager → treasurer → chair levels. Once the chairperson gives final approval, the system automatically calls the Accurate.id API to post a journal voucher and updates the request status to “Approved & Posted.” Real-time updates ensure both members and other admins see status changes without refreshing the page.

## 4. Core Features

- **Authentication & Role Management**: Supabase Auth with roles (`MEMBER`, `STAFF`, `MANAGER`, `TREASURER`, `CHAIR`) stored in `profiles` table; Row Level Security policies.
- **Public Home Page**: Informational content plus a Payment Request Form with date picker and file upload.
- **Member Dashboard**: Data tables showing savings records and past loan requests; buttons to start new requests.
- **Loan Application Form**: Loan amount simulator, repayment schedule preview, required document uploads (Supabase Storage).
- **Multi-Level Approval Workflow**: State machine status transitions (`pending_staff`, `pending_manager`, `pending_treasurer`, `pending_chair`, `approved_and_posted`, `rejected`).
- **Admin Dashboard**: Tables and charts for pending requests; approval/reject modals.
- **Data Visualization**: Interactive charts (savings trends, loan distribution) using `chart-area-interactive` component.
- **Accurate.id Integration**: `lib/accurate.ts` service to fetch employee profiles and post journal vouchers; secure server-side API routes.
- **Excel Upload & Parsing**: Secure API route using `xlsx` to parse uploaded .xlsx file and bulk insert into `savings_records`.
- **Real-Time Updates**: Supabase Realtime for live UI updates without full page reloads.
- **Input Validation & Error Handling**: Zod schemas and try-catch blocks in all server actions; user-friendly error messages.

## 5. Tech Stack & Tools

- **Frontend**: Next.js (App Router) with TypeScript
- **Styling/UI**: Tailwind CSS v4, shadcn/ui component library, next-themes for dark mode
- **State & Forms**: React Hook Form for complex forms; Zod for schema validation
- **Backend**: Next.js API Routes and Server Actions, Supabase client (`@supabase/supabase-js`)
- **Database & Auth**: Supabase PostgreSQL, Supabase Auth, Row Level Security
- **Storage**: Supabase Storage for document uploads
- **Real-Time**: Supabase Realtime Subscriptions
- **External API**: Accurate.id API via custom `lib/accurate.ts`
- **File Parsing**: `xlsx` library for Excel uploads
- **Deployment & Dev**: Docker for local dev; Vercel for production
- **IDE & Plugins**: VSCode with Next.js and Supabase extensions; optional Cursor/Windsurf for AI-assisted coding

## 6. Non-Functional Requirements

- **Performance**: Page loads < 2 seconds; API response < 500ms under normal load
- **Security**: All API keys in environment variables; enforce HTTPS; use CSP headers; sanitize inputs; implement Supabase RLS
- **Usability**: WCAG 2.1 AA accessibility standards; mobile-responsive design; clear form validation feedback
- **Scalability**: Support up to 1,000 concurrent users; easy to add new roles/workflows
- **Reliability**: 99.9% uptime SLA on Vercel/Supabase; retry logic for external API calls

## 7. Constraints & Assumptions

- Accurate.id API credentials are available and stable
- Supabase features (Auth, RLS, Realtime) remain free or within usage limits
- Users access the app on modern browsers (Chrome, Firefox, Edge, Safari)
- No offline or PWA behavior is required
- Network latency is reasonable for real-time updates
- Hosting on Vercel and Supabase is acceptable for data residency

## 8. Known Issues & Potential Pitfalls

- **Accurate.id Rate Limits**: Implement exponential backoff and request batching to avoid throttling
- **Large Excel Files**: For very large uploads, implement chunked parsing or file size limits to prevent timeouts
- **RLS Misconfiguration**: Thoroughly test Supabase Row Level Security policies to avoid unauthorized data access
- **Concurrent Approvals**: Race conditions if two admins act on the same request simultaneously; use database transactions or status locks
- **Time Zone Handling**: Ensure date pickers and API calls consistently use UTC or a specified zone to avoid off-by-one errors
- **Environment Drift**: Keep `.env.example` updated; document all required variables to avoid missing configs in deployment

---

This PRD captures all major requirements and guides the AI model toward subsequent Technical Stack, Frontend Guidelines, Backend Structure, and App Flow documents without ambiguity.