# Tech Stack Document for Koperasi-Pegawai-Fullstack

This document explains the technology choices behind the Koperasi Pegawai web application in simple, everyday language. It covers the tools and services used on the front end, back end, infrastructure, third-party integrations, and the steps we’ve taken to make the app secure and fast.

---

## 1. Frontend Technologies

The frontend is everything the user sees and interacts with in their browser. Here’s what we chose and why:

- **Next.js (App Router)**
  - A popular framework for building fast, modern web apps.
  - Lets us create pages and server-powered routes in a single project.
  - Improves loading speed, which means users see content quickly.

- **TypeScript**
  - A version of JavaScript that adds helpful checks as you write your code.
  - Catches mistakes early, making the app more reliable.

- **Tailwind CSS v4**
  - A styling tool that provides ready-to-use building blocks for layouts, buttons, forms, and more.
  - Speeds up design work and keeps the look consistent across pages.

- **shadcn/ui**
  - A library of pre-built user interface pieces (forms, tables, dialogs, etc.).
  - Helps us quickly assemble clean, professional-looking screens.

- **react-hook-form**
  - Manages form state and validation in a simple way.
  - Ensures users fill out forms correctly before submitting.

- **next-themes**
  - Enables easy switching between light and dark mode.
  - Improves user comfort based on their preference or device settings.

- **Interactive Charts & Tables**
  - We use pre-built components (like `chart-area-interactive`) to show savings trends and loan distributions.
  - Updates in real time so users always see the latest information.

- **File Upload Components**
  - Built with shadcn/ui and integrated with react-hook-form for uploading documents or Excel files.

These tools work together to give users a fast, responsive, and visually appealing experience.

---

## 2. Backend Technologies

The backend powers the application behind the scenes—handling data, business rules, and integrations.

- **Next.js API Routes**
  - Allow us to write server-side code in the same project as the frontend.
  - Handle tasks like form submissions, approvals, file parsing, and talking to other services.

- **Supabase (PostgreSQL Database & Auth)**
  - A hosted service based on PostgreSQL, our choice for storing users, loan requests, payments, and savings records.
  - **Supabase Auth** replaces the old authentication system to manage sign-up, log-in, and user roles (Member vs. Pengurus).
  - Provides **Row Level Security (RLS)** so each user only sees and changes what they’re allowed to.
  - Includes file storage for handling uploads (e.g., required loan documents).

- **Supabase JavaScript Client** (`@supabase/supabase-js`)
  - The code library we use to talk to Supabase from our API routes and pages.
  - Handles data queries, real-time subscriptions (live updates), and storage operations.

- **Zod**
  - A library for checking that data coming into our server is valid (for example, form fields have the right values).
  - Helps prevent bad data or malicious inputs.

- **xlsx**
  - Parses Excel files uploaded by admins for monthly savings data.
  - Converts spreadsheet rows into records in the database.

All these pieces work together to keep data safe, consistent, and readily available for both members and staff.

---

## 3. Infrastructure and Deployment

This section covers where our app runs, how we manage code changes, and how we deliver updates without downtime.

- **Version Control: Git & GitHub**
  - All code is stored in Git, a system that tracks every change.
  - GitHub hosts our repository and lets multiple developers collaborate.

- **Containerization: Docker**
  - Provides a consistent development environment on every machine.
  - Ensures "it works on my computer" means it will work for everyone.

- **Hosting & Deployment: Vercel**
  - We deploy the app to Vercel, a platform that integrates seamlessly with Next.js.
  - Automatic builds and deployments on every code change (CI/CD), so new features and fixes go live quickly.

- **Environment Variables**
  - Store sensitive keys (Supabase, accurate.id API) securely.
  - Never expose these secrets in our public code.

These choices make the application reliable, easy to update, and ready to scale as more users join.

---

## 4. Third-Party Integrations

To add specialized features without reinventing the wheel, we connect to these external services:

- **accurate.id API**
  - Fetches up-to-date employee data.
  - Posts journal vouchers when loans are fully approved.
  - All calls go through server-side code to keep API keys safe.

- **Supabase** (as mentioned)
  - Provides database, authentication, real-time updates, and file storage in one service.

- **Library for Excel Parsing: xlsx**
  - Reads and processes uploaded spreadsheets for savings data.

These integrations speed up development and give you reliable, professional features.

---

## 5. Security and Performance Considerations

We’ve put several measures in place to keep data safe and the user experience smooth:

Security:

- **Role-Based Access Control**
  - Members and Pengurus can only access the pages and data their role allows.
  - Enforced both in the client code and with Supabase’s Row Level Security.

- **Server-Side API Routes**
  - Sensitive operations (auth, database updates, accurate.id calls) run on the server, away from prying eyes.

- **Environment Variables**
  - All secret keys and credentials are stored outside the code, so they never appear in your browser.

- **Input Validation (Zod)**
  - All incoming data is checked for correctness and safety before processing.

Performance:

- **Real-Time Updates**
  - Supabase subscriptions push changes instantly to connected users (no page refresh needed).

- **Next.js Optimizations**
  - Automatic code splitting and caching to reduce load times.

- **Tailwind & shadcn/ui**
  - Utility-based styling generates only the CSS you need, keeping file sizes small.

These steps ensure the app remains fast, reliable, and secure under load.

---

## 6. Conclusion and Overall Tech Stack Summary

Our technology choices aim to deliver a modern, responsive, and secure cooperative management system. Here’s a quick recap:

- Frontend: Next.js, TypeScript, Tailwind CSS, shadcn/ui, react-hook-form, next-themes.
- Backend: Next.js API Routes, Supabase (PostgreSQL, Auth, Storage), Zod, xlsx.
- Infrastructure: GitHub, Docker, Vercel CI/CD, Environment Variables.
- Integrations: accurate.id API, Supabase real-time features.
- Security & Performance: Role-based access, server-side logic, real-time updates, optimized builds.

By combining these tools, we achieve a balance of rapid development, easy maintenance, and a smooth user experience for both cooperative members and administrative staff. If you have any questions about these choices or how they fit your goals, please let us know!