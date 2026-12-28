---
"@tmrp/env": minor
---

Correct the return types of environment creators:

- `createEnv` without options now returns parsed types. Every value was
  previously typed as `unknown`.
- A conditional `skipValidation`, such as `process.env.CI === "true"`, now keeps
  the parsed types. Only a literal `true` types values as `unknown`. The parsed
  types are not accurate while validation is skipped.

The README now recommends `z.stringbool()` instead of `z.coerce.boolean()`,
which turns `"false"` into `true`.
