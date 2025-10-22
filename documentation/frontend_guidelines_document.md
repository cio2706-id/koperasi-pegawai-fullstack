# Frontend Guidelines for the koperasi-pegawai-fullstack Project

This document outlines how the frontend of the `koperasi-pegawai-fullstack` application is built, the guiding design principles, and the technologies in use. It’s intended for anyone—developer or stakeholder—to understand how the UI is structured, themed, and maintained.

## Frontend Architecture

**Core Frameworks and Libraries**
- **Next.js (App Router)**: Drives page routing, layouts, and server-side logic. Offers file-based routing and built-in optimizations like image handling and code splitting.  
- **TypeScript**: Provides type safety across components, API routes, and utility functions.  
- **Tailwind CSS v4 & shadcn/ui**: Utility-first styling plus a ready-made component library for rapid, consistent UI development.  
- **next-themes**: Enables easy light/dark mode toggling.
- **Supabase (Auth, Database, Storage)**: Replaces the original Drizzle ORM and Better Auth. Handles user management, real-time data, and file uploads.  
- **Docker & Vercel**: Docker for local consistency; Vercel for seamless production deployment.

**Scalability, Maintainability & Performance**
- File-based routing and modular API routes keep features isolated and easy to extend.  
- Component-driven UI (via shadcn/ui and Tailwind) promotes reuse and consistency.  
- Built-in Next.js optimizations—image compression, code splitting, and server components—ensure fast load times.  
- Environment variables and `.env.local` guard secrets, while Docker ensures parity across environments.

## Design Principles

1. **Usability**
   - Simple, clear forms with inline feedback.  
   - Consistent button styles and spacing guide users through tasks.  
2. **Accessibility**
   - Semantic HTML (headings, labels, roles).  
   - Keyboard navigation and focus states.  
   - Color-contrast checks for text and UI elements.  
3. **Responsiveness**
   - Mobile-first layouts with Tailwind’s responsive utilities.  
   - Flexible grid and flexbox designs adapt to all screen sizes.  
4. **Consistency**
   - Shared components for buttons, inputs, dialogs, and tables.  
   - Centralized theming via Tailwind config and next-themes.

## Styling and Theming

**Styling Approach**
- **Tailwind CSS**: Utility-first classes eliminate custom CSS bloat.  
- **Component Variants**: shadcn/ui’s preconfigured variants keep styling predictable.  

**Theming**
- **next-themes** integrates dark/light modes. Theme toggle state persists in `localStorage`.  
- Tailwind config defines `theme.extend.colors` for primary, secondary, and neutral shades.

**Visual Style**
- **Modern Flat Design** with subtle shadows for depth.  
- Clean forms and tables, minimalistic icons, and micro-interactions for clarity.  

**Color Palette**
- Primary: `#3B82F6` (blue-500)  
- Secondary: `#10B981` (emerald-500)  
- Accent: `#F59E0B` (amber-500)  
- Neutral Light: `#F3F4F6` (gray-100)  
- Neutral Dark: `#111827` (gray-900)  
- Success: `#34D399` (green-400)  
- Error: `#EF4444` (red-500)

**Font**
- **Inter** (system-UI fallback): Modern, highly legible for both body text and headings.

## Component Structure

- **`components/ui/`**: Shared, styled primitives (buttons, inputs, dialogs, tables) provided by shadcn/ui.  
- **Feature Components**: Organized by feature folder under `components/`, e.g., `components/LoanApplicationForm.tsx`, `components/PaymentRequestForm.tsx`.  
- **Charts & Tables**: Reusable components like `ChartAreaInteractive` and `DataTable` for dashboards.  
- **lib/**: Utility modules (e.g., `lib/accurate.ts` for API calls) and Supabase client (`lib/supabase.ts`).  

**Benefits of Component-Based Architecture**
- Encourages reuse, reducing duplicate code.  
- Simplifies testing at the component level.  
- Makes visual and functional updates predictable and scoped.

## State Management

- **React State & react-hook-form**: Local form state and validation.  
- **Supabase Auth Client**: Holds user session state, available via React Context or Server Actions.  
- **Data Fetching**: Next.js server components or client-side fetch calls to API routes.  
- **Shared Context** (optional): For global UI state—theme, notifications, or modal visibility.

## Routing and Navigation

- **Next.js App Router**: File-based routes in the `app/` folder.  
- **Layouts**: Shared `layout.tsx` for dashboard vs. public pages.  
- **Dynamic Routes**: e.g., `app/dashboard/loans/[id]/page.tsx` for loan-detail pages.  
- **Linking**: `next/link` for client-side transitions.

## Performance Optimization

- **Code Splitting**: Next.js automatically splits code by page.  
- **Dynamic Imports**: Lazy-load large or rarely used components.  
- **Tailwind Purge**: Unused CSS stripped in production.  
- **Next/Image**: Optimized, responsive image delivery.  
- **Caching & ISR**: Incremental Static Regeneration for public pages needing occasional updates.

## Testing and Quality Assurance

- **Unit Tests**: Vitest or Jest with React Testing Library for component logic.  
- **Integration Tests**: Verify form submissions, API routes, and database interactions.  
- **End-to-End Tests**: Playwright or Cypress scripts for user flows—login, loan application, approval.  
- **Linting & Formatting**: ESLint with TypeScript rules and Prettier for consistent code style.  
- **Type Checking**: Strict `tsconfig.json` settings to catch errors early.

## Conclusion and Overall Frontend Summary

This frontend stack combines a modern framework (Next.js) with strong typing (TypeScript), utility-first styling (Tailwind CSS), and a component library (shadcn/ui) to create a scalable, maintainable, and high-performance UI. The architecture supports clear separation of concerns—layouts vs. components vs. API routes—while design principles like usability, accessibility, and responsiveness ensure a quality user experience. With integrated state management via Supabase Auth, robust theming, and a solid testing strategy, the `koperasi-pegawai-fullstack` frontend is well-equipped to handle your cooperative’s member and administrative workflows reliably and efficiently.