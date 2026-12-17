# Tests
Run `npm test`.

| File | Coverage |
|---|---|
| `src/lib/engine.test.ts` | Base input/output token arithmetic |
| `src/lib/engine.test.ts` | Cached input price lowers cost |
| `src/lib/engine.test.ts` | Batch discount does not increase cost |
| `src/lib/engine.test.ts` | Zero traffic produces zero cost |
| `src/lib/engine.test.ts` | Optimized cost cannot be negative |
| `src/lib/engine.test.ts` | Quality policy restricts candidate tier |
| `src/lib/engine.test.ts` | Annual savings equals twelve months |
| `src/lib/engine.test.ts` | Sequential lever accounting avoids double counting |

Add tests for malformed LLM payloads and unsupported model IDs before submission. The current route performs Zod validation, but its integration tests are not yet included.
