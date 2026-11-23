Operon

A production-style multi-tenant SaaS platform.

Operon is built with Next.js, TypeScript, Supabase, and Stripe, focusing on role-based access control (RBAC), organization isolation, operational workflows, subscriptions, and scalable system architecture.

Core Capabilities

- Authentication: User registration, login, and invitation acceptance.
- Multi-tenancy: Organization-based workspaces with isolated organizational data.
- RBAC: Organization membership, role management, and permission-based operations.
- Project Management: Organization-scoped project creation and management.
- Team Management: Member invitations, role changes, and membership administration.
- Analytics: Organization-specific project, task, and team metrics.
- Subscription Billing: Stripe Checkout integration.

Technology Stack

Category| Technology
Framework| Next.js 16
Language| TypeScript
Frontend| React 19
Styling| Tailwind CSS 4
Authentication and Database| Supabase
Payments| Stripe
Package Manager| Bun

Project Structure

src/
├── app/
│   ├── accept-invitation/
│   ├── api/
│   ├── dashboard/
│   │   ├── analytics/
│   │   ├── billing/
│   │   ├── members/
│   │   └── projects/
│   ├── login/
│   ├── onboarding/
│   └── signup/
├── components/
├── context/
├── hooks/
├── lib/
└── types/

Getting Started

Prerequisites

- Bun
- Supabase project
- Stripe account

Installation

Clone the repository:

git clone https://github.com/zaararasheed/operon.git
cd operon

Install dependencies:

bun install

Create a ".env.local" file and configure the environment variables required by the application.

Start the development server:

bun run dev

Open "http://localhost:3000" (http://localhost:3000).

Available Scripts

Command| Description
"bun run dev"| Start development server
"bun run build"| Create optimized production build
"bun run start"| Start production server
"bun run lint"| Run ESLint

Architecture

Operon uses the Next.js App Router and separates application responsibilities into dedicated modules.

- "src/app/" — Application routes and API endpoints.
- "src/components/" — Reusable interface components.
- "src/context/" — Shared application state.
- "src/hooks/" — Custom React hooks.
- "src/lib/" — Application utilities and service integrations.
- "src/types/" — TypeScript definitions.

Project Status

The core application has been implemented, and its production build and local production server have been tested successfully.