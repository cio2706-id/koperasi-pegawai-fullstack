# Security Guidelines for koperasi-pegawai-fullstack

This document provides actionable security guidelines tailored to the _koperasi-pegawai-fullstack_ full-stack application. It integrates core security principles into the design, implementation, and deployment of the Member and Pengurus Portals, Supabase backend, Next.js App Router, and Accurate.id API integration.

## 1. Security by Design
- Embed security checks into every feature: authentication, loan workflows, payment requests, and Excel uploads.
- Apply threat modeling to identify risks (e.g., unauthorized data exposure, injection, business logic abuse).
- Conduct security peer reviews and automated scanning (SAST/DAST) after each major change.

## 2. Authentication & Access Control

### 2.1 Supabase Auth Configuration
- Enforce strong password policies: minimum length 12, complexity requirements, history enforcement.
- Enable MFA (email + TOTP) for Pengurus roles, especially Manager, Treasurer, and Chair.
- Rotate and revoke session tokens on logout; use HTTP-only, Secure, SameSite=Strict cookies.

### 2.2 Role-Based Access Control (RBAC)
- Store `role` in the Supabase `profiles` table (e.g., MEMBER, STAFF, MANAGER, TRESURER, CHAIR).
- Enforce server-side role checks in Next.js middleware and API routes:
  - `/app/dashboard/member/*` only accessible by MEMBER.
  - `/app/dashboard/admin/*` only accessible by STAFF or higher.
- Leverage Supabase Row Level Security (RLS):
  - Create policies restricting SELECT, INSERT, UPDATE based on `auth.uid()` and `role`.
  - Example: only STAFF can UPDATE `loan_requests` where status = ‘pending_staff_approval’.  

## 3. Input Handling & Processing
- Use Zod or a similar schema library to validate all incoming JSON/form payloads on the server.
- Apply server-side validation for:  
  - Loan amount (numeric range, no negative values).  
  - File uploads (Excel) – whitelist extensions `.xlsx`, `.xls`, maximum size 5 MB.  
- Prevent injection attacks by using the Supabase client’s parameterized queries; never concatenate raw user input.
- Sanitize any rich text or file names; remove path separators to prevent directory traversal.

## 4. Data Protection & Privacy

### 4.1 Encryption
- Enforce TLS 1.2+ for all front-end ↔ backend communication (Vercel default with HSTS enabled).
- Ensure Supabase storage buckets use server-side encryption for at-rest files (loan docs, Excel uploads).

### 4.2 Secrets Management
- Store Supabase and Accurate.id API keys only in environment variables (`NEXT_PUBLIC_` only for non-sensitive public settings).
- Use Vercel’s Environment Secrets feature; never commit `.env.local` to version control.
- Rotate API keys periodically and immediately revoke compromised keys.

## 5. API & Service Security

### 5.1 Next.js API Routes
- Prefix routes with `/api/*`; require authentication middleware on all business endpoints.
- Validate JWT in `Authorization` header; verify signature, issuer, and expiration.

### 5.2 Rate Limiting & Throttling
- Implement rate limiting (e.g., 100 requests/min per IP) on login, loan submission, and Accurate.id proxy endpoints.
- Use a Redis or in-memory store to track request counts.

### 5.3 CORS and CSRF
- Configure CORS to allow only the official domain (e.g., `https://app.yourdomain.com`).
- Protect state-changing POST/PUT/DELETE endpoints with CSRF tokens (synchronizer token pattern).

## 6. Web Application Security Hygiene
- Set HTTP security headers via Next.js `headers()` API:
  - `Content-Security-Policy` to restrict scripts/styles to self and approved CDNs.
  - `X-Frame-Options: SAMEORIGIN`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- Secure cookies: `HttpOnly; Secure; SameSite=Strict`.
- Avoid storing PII in `localStorage` or `sessionStorage`.
- Use Subresource Integrity (SRI) for any third-party scripts.

## 7. Infrastructure & Configuration Management
- Harden Docker container images: use minimal base images (e.g., `node:18-alpine`), remove build tools after installation.
- Disable Next.js React Developer Tools and verbose error frames in production.
- Restrict open ports in your cloud environment: only 443 (HTTPS) and 80 (redirect) should be exposed.
- Automate dependency updates and security patches using Dependabot or Renovate.

## 8. Dependency Management
- Use `package-lock.json` or `yarn.lock` to pin all versions.
- Regularly scan `node_modules` for known vulnerabilities (e.g., via Snyk, npm audit).
- Remove unused dependencies; minimize the inclusion of large UI or utility libraries.

## 9. File Upload & Excel Processing
- Parse Excel files (`xlsx`) within a secure Next.js API route; do not parse on the client.
- Validate each record against a Zod schema before database insertion.
- Store uploads in a dedicated private Supabase storage bucket, with RLS restricting read/write to authorized roles.

## 10. Accurate.id API Integration
- Encapsulate all Accurate.id calls in `lib/accurate.ts`; centralize OAuth/token refresh logic.
- Wrap external HTTP calls in `try-catch`; log errors without exposing stack traces to users.
- Validate responses against expected schemas to detect tampering or API contract changes.

## 11. Logging & Monitoring
- Log all authentication events, approval actions, failures, and critical business events (loan approvals) to a centralized log service.
- Mask sensitive fields in logs (PII, API keys).
- Configure alerts for suspicious activity patterns (e.g., repeated failed logins, unusual API volume).

## 12. Incident Response & Recovery
- Maintain a runbook for key incident scenarios: compromised key, data breach, availability outage.
- Regularly back up Supabase database and storage; verify restoration procedure quarterly.
- Enforce disaster recovery testing in staging before production.

---
By following these guidelines, the _koperasi-pegawai-fullstack_ application will be resilient against common threats, maintain data privacy, and deliver secure cooperative management workflows for both members and Pengurus.