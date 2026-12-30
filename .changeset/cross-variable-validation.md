---
"@tmrp/env": minor
---

Add a typed `refine(env, addIssue)` option to every environment creator. Use
parsed values to check rules such as requiring `SMTP_HOST` when `EMAIL_ENABLED`
is true. Report failures with
`addIssue("SMTP_HOST", "Required when email is enabled")`. The callback respects
`errorMode`, `sensitive`, client access and `extends`. It is skipped when
validation is disabled or an individual schema fails.
