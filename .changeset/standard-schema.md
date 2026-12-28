---
"@tmrp/env": minor
---

Accept schemas from any [Standard Schema](https://standardschema.dev) library,
such as Valibot, ArkType, Zod 3.24+ and Zod Mini, in every environment creator.

- Zod is now an optional peer dependency, so list it in your own `package.json`
  if you use it. The package no longer imports it, so it can be used without
  Zod.
- `code` on `EnvValidationIssue` is now `string | undefined` instead of Zod's
  issue codes, because not every validator has them.
- Detecting the runtime no longer uses Zod, which makes `createEnv` much faster
  with many variables.
- The README examples import Zod as a namespace, so bundlers can tree-shake it.

Zod 4 schemas behave as before, with the same results and error messages.
