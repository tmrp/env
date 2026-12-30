---
"@tmrp/env": minor
---

Add a `sensitive` option to every environment creator. Pass
`{ sensitive: ["DATABASE_URL", "API_TOKEN"] }` to omit reader and validator
messages, paths, codes and causes for those variables. With `errorMode: "all"`,
each invalid sensitive variable produces one `Failed validation` issue. Parsed
values and client access are unchanged.
