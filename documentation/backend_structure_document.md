# Backend Structure Document for koperasi-pegawai-fullstack

This document explains the backend architecture and infrastructure for the Koperasi Pegawai application. It’s written in plain language so anyone can understand how the pieces fit together and why they were chosen.

## 1. Backend Architecture

### Overall Design
- We’re using Next.js (App Router) as our backend framework, which lets us write server-side logic alongside frontend pages.
- TypeScript ensures we catch errors early by enforcing types throughout the code.
- We follow a **modular pattern**:
  - **`app/api/`** holds all our API routes.
  - **`lib/`** contains utility modules (for example, a client for the accurate.id API).
  - **`components/`** holds reusable UI pieces, even though they run on the server side or client side.
- We use a **service layer** approach for business rules (loan simulations, approval workflows) so that logic is not mixed in our route handlers.

### Scalability
- Next.js API routes are serverless functions (on Vercel), which automatically scale with demand.
- Supabase (built on PostgreSQL) scales vertically and horizontally for your growing user base.
- Containerization with Docker ensures consistent behavior across development, testing, and production.

### Maintainability and Performance
- Clear folder structure makes it easy to find and update code.
- Shared modules in `lib/` and `services/` reduce duplicate code.
- Caching headers and Vercel’s global CDN speed up responses.
- Real-time updates from Supabase keep dashboards in sync without manual refresh.

## 2. Database Management

### Technologies Used
- Database type: **SQL**
- Database system: **PostgreSQL**, managed by **Supabase**
- Database client: **@supabase/supabase-js**
- Authentication & Authorization: **Supabase Auth** with Row Level Security (RLS)
- File storage: **Supabase Storage** for document uploads

### Data Structure and Practices
- Data is organized in four main tables: `profiles`, `loan_requests`, `payment_requests`, and `savings_records`.
- Role-based access is enforced using RLS policies in Supabase, so members only see their own data and staff see what they’re allowed to.
- We use migrations in Supabase or SQL scripts to version-control schema changes.
- All sensitive configurations (API keys, database URL) are stored as environment variables.

## 3. Database Schema

Below is a human-readable overview of our tables, followed by SQL definitions.

### Tables Overview
- **profiles**: holds user info and roles (member, staff, manager, treasurer, chair).
- **loan_requests**: stores loan applications, amounts, terms, status, and document URLs.
- **payment_requests**: stores withdrawal/payment requests, amounts, descriptions, and status.
- **savings_records**: stores monthly savings entries imported from Excel, linked to each member.

### SQL Schema (PostgreSQL)
```sql
-- Profiles
CREATE TABLE profiles (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email        text UNIQUE NOT NULL,
  full_name    text NOT NULL,
  role         text NOT NULL CHECK (role IN ('MEMBER','STAFF','MANAGER','TREASURER','CHAIR')),
  created_at   timestamptz DEFAULT now(),
  updated_at   timestamptz DEFAULT now()
);

-- Loan Requests
CREATE TABLE loan_requests (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id           uuid REFERENCES profiles(id),
  amount              numeric(12,2) NOT NULL,
  term_months         integer NOT NULL,
  status              text NOT NULL,
  document_url        text,
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
);

-- Payment Requests
CREATE TABLE payment_requests (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id           uuid REFERENCES profiles(id),
  amount              numeric(12,2) NOT NULL,
  description         text,
  status              text NOT NULL,
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
);

-- Savings Records
CREATE TABLE savings_records (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id           uuid REFERENCES profiles(id),
  month               integer NOT NULL,
  year                integer NOT NULL,
  amount              numeric(12,2) NOT NULL,
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
);
```

## 4. API Design and Endpoints

We’re using RESTful endpoints built as Next.js API routes. All endpoints live under `app/api/`.

### Key Endpoints

**Authentication (handled by Supabase Auth)**
- `/api/auth/signup`  (POST): Create new user
- `/api/auth/login`   (POST): User login

**Profiles & Sync**
- `/api/accurate/employees` (GET): Fetch and sync employee list from accurate.id
- `/api/profiles`          (GET): List current user’s profile

**Loan Workflow**
- `/api/loans/submit`       (POST): Member submits a new loan
- `/api/loans/[id]/approve` (PUT): Approve or reject at each role level
- `/api/loans/[id]`         (GET): Get details and status of one loan

**Payment Workflow**
- `/api/payments/submit`       (POST): Member submits a new payment request
- `/api/payments/[id]/approve` (PUT): Staff actions on the request
- `/api/payments/[id]`         (GET): Fetch one payment request

**Savings Upload**
- `/api/savings/upload`      (POST): Admin uploads Excel file for monthly savings

**Accurate.id Integration**
- `/api/accurate/journal`    (POST): Post final journal voucher after approval

Each route has validation (using Zod), error handling, and checks user roles on the server.

## 5. Hosting Solutions

- **Vercel** hosts our Next.js application and serverless API routes.
  - Global CDN for static assets
  - Auto-scaling serverless functions for APIs
  - Easy environment variable management
- **Supabase** hosts the PostgreSQL database, Auth, and Storage.
  - Built-in database backups and metrics
  - Scales with growing data and traffic
- Local development is containerized with **Docker** for consistency.

## 6. Infrastructure Components

- **Load Balancer**: Vercel’s edge network automatically distributes traffic.
- **CDN & Caching**: Static files and SSR pages cached at edge locations for fast delivery.
- **Real-Time Layer**: Supabase’s real-time subscriptions push updates to dashboards instantly.
- **Storage**: Supabase Storage holds uploaded documents securely.
- **Environment Variables**: Keys for Supabase and accurate.id are stored securely in Vercel and local `.env`.

## 7. Security Measures

- **Authentication & Authorization**
  - Supabase Auth issues JWTs for secure API access.
  - Row Level Security in PostgreSQL ensures data isolation by role.
- **Encryption**
  - HTTPS everywhere (Vercel and Supabase enforce TLS).
  - Data-at-rest encryption in Supabase’s managed database.
- **Input Validation**
  - Zod schemas on every API route to block invalid data.
- **Secrets Management**
  - All API keys in environment variables (never checked into source control).
- **Error Handling & Logging**
  - Try-catch around external calls (Supabase, accurate.id) with clear error messages.

## 8. Monitoring and Maintenance

- **Monitoring Tools**
  - Vercel Analytics for request volumes and errors
  - Supabase’s dashboard for database performance and logs
- **Error Tracking**
  - Integrate Sentry or a similar tool to catch uncaught exceptions in API routes
- **Backups & Updates**
  - Supabase daily backups of the database
  - Use migrations or SQL scripts to version schema updates
- **Maintenance Practices**
  - Automated tests (Vitest/Jest for unit, Cypress for end-to-end)
  - CI/CD via GitHub → Vercel for smooth deployments
  - Scheduled sync job (cron) to refresh employee data from accurate.id if needed

## 9. Conclusion and Overall Backend Summary

Our backend is built around Next.js API routes, a Supabase-managed PostgreSQL database, and secure integration with the accurate.id API. It’s designed to:

- Scale automatically with serverless functions and a managed database.
- Keep things maintainable with a clear folder structure, shared services, and type safety.
- Deliver fast responses through CDN caching and real-time subscriptions.
- Stay secure with JWTs, RLS, encrypted connections, and strict validation.

This setup aligns perfectly with the project’s goals: easy member logins, robust multi-level approvals, seamless data sync with accurate.id, and reliable reporting and uploads—all while keeping operations smooth for both members and cooperative staff.