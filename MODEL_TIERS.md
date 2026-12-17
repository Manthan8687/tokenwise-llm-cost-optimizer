# Model quality tiers by task
These tiers are first-pass product assumptions, not claims of universal model equivalence. Model choice must be validated on the target workload's own evaluation set.

| Task | Frontier candidates | Balanced candidates | Efficient candidates | Evidence / judgment |
|---|---|---|---|---|
| Chat | OpenAI Astra, Claude Fable, Gemini Carbon | OpenAI Sol, Claude Sonnet, Gemini Neon, Mistral Small | GPT-6 Luna, Claude Haiku, Gemini Flash, Ministral, DeepSeek Flash | Provider model descriptions and public pricing; actual task quality needs evals |
| Classification / extraction | Frontier models | Sonnet, Gemini Neon, Mistral Small, GPT-OSS 20B | Haiku, Luna, DeepSeek Flash, Ministral | Small models are often suitable for constrained extraction; validate schema accuracy |
| Summarisation | Frontier models | Sonnet, Gemini Neon, Mistral Small | Haiku, Luna, DeepSeek Flash | Long-context quality and factuality must be measured on representative documents |
| Code generation | Astra, Fable, Carbon | Sol, Sonnet, Mistral Large | Efficient tier not recommended by default | Benchmark on repository-specific tests; no universal equivalence claim |
| RAG / Q&A | Frontier models | Sol, Sonnet, Gemini Neon, Mistral Large | Haiku, Luna, DeepSeek Flash | Measure grounded answer accuracy and citation correctness |
| Agentic / multi-step | Frontier models only | Candidate-specific evaluation required | Not recommended by default | Tool-use reliability and long-horizon performance need task-specific benchmarks |

## Sources
- OpenAI pricing and model documentation: https://developers.openai.com/api/docs/pricing
- Anthropic model descriptions and pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Gemini pricing and model docs: https://ai.google.dev/gemini-api/docs/pricing
- Mistral API pricing: https://docs.mistral.ai/inference/pricing
- DeepSeek official rate card: https://www.deepseek.com/en/platform/
- Groq supported model catalog: https://console.groq.com/docs/models

Judgment note: provider tiers are not directly comparable. Before claiming a cheaper model “meets quality needs”, run a blind evaluation with representative production prompts, a scoring rubric and human review for failure cases.
