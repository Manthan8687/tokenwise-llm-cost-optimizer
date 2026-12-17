# Architecture

```mermaid
flowchart TD
 A[Visitor] --> B[Next.js workload form]
 B --> C[localStorage]
 B --> D[POST /api/intake]
 D --> E[LLM extraction only]
 E --> F[Zod schema validation]
 F --> B
 B --> G[Deterministic TypeScript cost engine]
 G --> H[Results dashboard]
 H --> I[POST /api/reports]
 I --> J[Supabase reports table]
 I --> K[Resend transactional email]
 J --> L[Public report URL]
```

## Data flow
Plain-English text is sent to a server route. The route requests JSON from an OpenAI-compatible API, validates it with Zod, and returns structured workload lines. The visitor reviews and edits those fields. The browser then runs deterministic cost calculations. Results can be saved through a server route to Supabase; email is sent through Resend if configured.

## Stack choice
Next.js + TypeScript was chosen for a single React codebase, typed domain logic, server routes and Vercel deployment. Zod validates untrusted model output. Vitest tests the cost engine. Supabase and Resend are optional integrations.

## Cost and latency bounds
- Maximum intake length: 4,000 characters.
- Maximum 5 intake requests per IP per minute in the demo process.
- Request timeout: 12 seconds.
- JSON-only model output and schema validation.
- No AI call is made during cost calculation.
- Production must add a shared rate limiter and enforce a hard daily spend cap at the provider/project level (target $5/day per assignment). Do not deploy a public AI key until this is configured.

## At 10,000 reports/day
Move report generation and email to a queue, use a shared Redis rate limiter, add database indexes and retention policies, cache immutable pricing catalog versions, instrument route latency and provider spend, and separate report rendering from request handling. Use idempotency keys and retry-safe email delivery.
