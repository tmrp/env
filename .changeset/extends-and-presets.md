---
"@tmrp/env": minor
---

Reuse variables from platforms and other packages:

- `@tmrp/env/presets` has schemas for the variables set by Coolify, Fly.io,
  Netlify, Railway, Render, Vercel and Vite. Spread them into your own schemas:
  `createEnv({ ...vercel, DATABASE_URL: z.url() })`. They work with every
  validator, and you can override each variable.
- The new `extends` option adds the variables of env objects that other packages
  created. It works in every environment creator. Variables that are server-only
  in an extended env still throw when client code reads them.
