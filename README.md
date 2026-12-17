# TokenWise — LLM Cost Optimizer

TokenWise is a free cost-audit prototype for engineers and founders who want to understand the cost of their LLM API workloads. It models model selection, prompt caching, batch processing, routing and an illustrative committed-capacity discount using deterministic TypeScript calculations.

## Screenshots and demo
Add at least three genuine screenshots after running the app:
- `docs/screenshots/landing.png`
- `docs/screenshots/workload.png`
- `docs/screenshots/results.png`

Demo video: add your own recorded walkthrough URL here.

## Quick start
1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Run `npm run dev` and open http://localhost:3000.
5. Optional: configure `OPENAI_API_KEY` for plain-English intake; configure Supabase and Resend for persistent report saving and email.

## Deploy
Import the GitHub repository into Vercel. Set the environment variables from `.env.example` in Project Settings → Environment Variables, then deploy. Set `NEXT_PUBLIC_APP_URL` to the deployed origin.

## Decisions
1. Next.js App Router provides frontend routes and server-side API endpoints in one deployable project.
2. The cost engine is deterministic; AI is only used to extract workload fields.
3. Workload form state is stored in localStorage so users can reload without losing their work.
4. Supabase and Resend are optional integrations; calculation remains usable without them.
5. Public report pages query a report ID and display only workload and savings fields, never contact details.

## Limitations to resolve before production
- Re-check every model price and availability against linked provider rate cards on submission day. Model catalogs and prices change frequently.
- Validate tier mappings against task-specific benchmarks; current tiers are a first-pass judgment, not a quality guarantee.
- Routing savings use an explicit illustrative assumption (15% or 30% traffic, then a 35% cost reduction on that share).
- Configure a persistent rate limiter (Redis/Upstash) and a daily AI spend cap before public launch. The included in-memory limiter is only a local/demo safeguard.
- Add a database-backed report retrieval route and production Open Graph metadata for individual reports.

## Deployed URL
Add your Vercel URL after deployment.
