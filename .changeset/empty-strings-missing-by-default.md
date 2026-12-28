---
"@tmrp/env": minor
---

**Changed:** empty strings, such as `PORT=` in a `.env` file, now count as
missing by default, in every environment creator:

- Defaults and optional schemas apply. Before, `z.string().default("a")`
  returned `""` and `z.url().optional()` failed.
- Required variables that are empty fail as not defined. Before, `z.string()`
  accepted them and `z.coerce.number()` returned `0`.
- `z.coerce.string()` turns every missing value into the text `"undefined"`, now
  including empty ones. Use `z.string()` instead.

To keep the old behavior, pass `emptyStringAsUndefined: false`.
