---
"@tmrp/env": minor
---

Add `createNextEnv` in `@tmrp/env/next`, for env modules that Next.js server and
client code share. You list a `process.env` reference for each `NEXT_PUBLIC_`
and `shared` variable, and TypeScript reports the ones you forget. Before, a
forgotten variable was only missing in the browser. All other variables are read
from `process.env` on the server.
