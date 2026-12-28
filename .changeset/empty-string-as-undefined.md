---
"@tmrp/env": minor
---

Add an `emptyStringAsUndefined` option to every environment creator. It treats
empty strings, such as `PORT=` in a `.env` file, as missing, so defaults and
optional schemas apply instead of `z.coerce.number()` returning `0`. It is off
by default and does not change the env object you pass in.
