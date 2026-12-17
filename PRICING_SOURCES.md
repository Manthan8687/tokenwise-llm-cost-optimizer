# Pricing sources
All prices are USD per 1 million tokens. Checked 2026-12-16. Confirm the exact model ID, region, context window, batch eligibility and caching terms on the provider page before submission. Pricing can change without notice.

## OpenAI
- GPT-6.3 Astra: input $8 / output $40 / cached input $0.40 — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- GPT-6.2 Sol: input $2 / output $10 / cached input $0.20 — same URL — checked 2026-12-16
- GPT-6 Luna: input $0.10 / output $0.50 / cached input $0.01 — same URL — checked 2026-12-16
- Batch discount modeled at 50% where eligible; verify the selected model's current batch rate.

## Anthropic
- Claude Fable 5.2: input $8 / output $40 / cache hit $0.20 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Sonnet 5.5: input $2 / output $10 / cache hit $0.10 — same URL — checked 2026-12-16
- Claude Haiku 5.5: input $0.10 / output $0.50 / cache hit $0.01 — same URL — checked 2026-12-16
- Batch discount modeled at 50%; confirm model and batch availability in the official docs.

## Google Gemini
- Gemini 4 Carbon: input $4 / output $20 / cached input $0.20 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Gemini 4 Neon: input $3 / output $15 / cached input $0.15 — same URL — checked 2026-12-16
- Gemini 4 Flash: placeholder estimate; verify exact model rate before using in a production decision — same URL.
- Batch pricing is model-specific; the calculator uses a 50% assumption only where available.

## Mistral
- Mistral Large 4: input $0.70 / output $2.10 — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Mistral Small 4: input $0.15 / output $0.60 — same URL — checked 2026-12-16
- Ministral 3 3B: input $0.10 / output $0.10 — same URL — checked 2026-12-16

## DeepSeek
- V4 Pro: input cache miss $0.66 / cache hit $0.022 / output $1.98 — https://www.deepseek.com/en/platform/ — checked 2026-12-16
- V4 Flash: input cache miss $0.15 / cache hit $0.003 / output $0.60 — same URL — checked 2026-12-16
- Flash efficient-tier entry reuses the Flash rate and is a tier assumption, not a separate SKU.

## Groq (hosted open-weight models)
- GPT-OSS 120B: input $0.15 / output $0.60 — https://console.groq.com/docs/models — checked 2026-12-16
- GPT-OSS 20B: input $0.075 / output $0.30 — same URL — checked 2026-12-16
- Llama 3.1 8B price is not public in the current production catalog; the code includes a placeholder estimate and must be replaced or excluded before submission.

## Important
The included model catalog is a working prototype dataset, not a guarantee that every listed model ID and price is currently available to every account. Remove placeholder prices, verify all SKUs, and store a checked-at timestamp in the UI before final submission.
