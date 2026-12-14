# shared/

Reserved for code shared between the two applications in a future, separately
reviewed stage. **Currently intentionally empty.**

Candidate extractions identified in the Stage 1 audit (duplicated across both
apps today — do not extract without explicit approval):

- `measurementMappings.ts`
- `utils/imageCompression.ts`
- the axios API client / auth-interceptor pattern (`api/client.ts`)

Until then, each app keeps its own copy and remains fully independent.
