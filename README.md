# Money Mind AI

A personal finance dashboard for tracking transactions, setting budgets, reviewing spending insights, and building savings goals.

## Stack
- Frontend: HTML, CSS, JavaScript, Chart.js, and Supabase JavaScript client
- Static server: Node.js and Express
- Authentication and database: Supabase Auth and Postgres

Supabase stores and secures user data. Express serves the website; it does not host the database or run the Supabase service.

## Supabase setup
1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql). It creates the tables, indexes, Row Level Security policies, and savings contribution function.
3. In Project Settings → API Keys, copy the **Project URL** and **Publishable key** into [`public/config.js`](./public/config.js).
   - The publishable key is intended for browser use. Never put a `service_role` or secret key in this file.
4. In Authentication → URL Configuration, set the local Site URL to `http://localhost:5000`. Add the production site URL when deploying.
5. Email/password sign-in is used. If email confirmation is enabled, users must confirm their email before logging in.

All application tables enforce per-user access with RLS. Keep those policies enabled; do not grant anonymous access to finance records.

## Run locally
Requirements: Node.js 18 or later.

1. Run `npm.cmd install` in PowerShell.
2. Optionally copy `.env.example` to `.env` to set the Express port.
3. Run `npm.cmd start`.
4. Open `http://localhost:5000` and create an account.

The app's frontend loads Supabase JS and Chart.js from CDNs, so internet access is required.

## Deployment
Deploy the Express static server to a Node.js host, then set the Supabase Auth Site URL and allowed redirect URLs to that host. Supabase provides the database and authentication; this project does not deploy the Express server to Supabase.

## Data migration
The Supabase project starts with empty tables. Existing SQLite records are not automatically copied; export and import them only if you need to preserve local data.

## Finance note
Insights are rule-based educational observations, not professional financial advice or a live generative AI service.
