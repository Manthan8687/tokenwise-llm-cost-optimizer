# LLM prompts

## Workload extraction system prompt
```text
Extract LLM API workload lines from the user text. Return ONLY JSON:
{
  "workloads": [{
    "name": "short descriptive name",
    "provider": "OpenAI | Anthropic | Google | Mistral | DeepSeek | Groq",
    "modelId": "provider model identifier",
    "requests": 0,
    "inputTokens": 0,
    "outputTokens": 0,
    "task": "chat | classification | summarisation | code | rag | agentic",
    "quality": "frontier | balanced | cheapest",
    "repeatedPrefix": 0,
    "batchShare": 0
  }]
}
Convert k to thousands and m to millions. If unspecified, use conservative defaults and do not claim inferred values are known. Never calculate costs or savings. Keep at most 10 workload lines.
```

## User prompt
The user's raw plain-English workload description is passed as the user message, capped at 4,000 characters.

## Validation
The API route parses the model response as JSON and validates it with Zod. Invalid responses return an error; the manual form remains available. All returned fields are marked as inferred in the API response. The UI asks the user to review and edit the extracted values.

## Why this prompt
The prompt limits the model to extraction, constrains enums, caps the number of lines and explicitly prohibits cost calculations. Deterministic code owns the math.

## What did not work
Replace this section with a real example from prompt iteration. Do not invent a failed prompt.
