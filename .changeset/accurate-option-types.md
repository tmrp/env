---
"@tmrp/env": minor
---

Correct the return types of environment creators:

- `createEnv` without options now returns parsed types. Every value was
  previously typed as `unknown`.
- With `clientPrefix` and no literal `isServer`, keys without the prefix are now
  typed as `T | undefined`. They were typed as `undefined`, even on the server.
- A conditional `skipValidation`, such as `process.env.CI === "true"`, now keeps
  the parsed types. Only a literal `true` types values as `unknown`. The parsed
  types are not accurate while validation is skipped.

The README now shows a `clientPrefix` setup that works in Next.js client
bundles, and recommends `z.stringbool()` instead of `z.coerce.boolean()`, which
turns `"false"` into `true`.
