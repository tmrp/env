# Security Policy

## Supported Versions

Security fixes are released only for the latest version of `@tmrp/env` on
[npm](https://www.npmjs.com/package/@tmrp/env). Older versions don't get
backported fixes, so please update to the latest version first.

## Reporting a Vulnerability

Please don't open a public issue, discussion or pull request for a security
problem.

Report it privately through GitHub instead:
[**Report a vulnerability**](https://github.com/tmrp/env/security/advisories/new).
Only you and the maintainer can see the report.

Please include:

- the version of `@tmrp/env` and the runtime (Node.js, Bun, Deno, browser, edge)
- what an attacker could do
- steps or a small example that reproduces it

You'll get replies in the same private report. If the problem is confirmed, the
fix is released to npm and published as a GitHub security advisory, which
credits you unless you'd rather not be named.

If the problem is in a dependency, such as `zod` or `effect`, please report it
to that project. Known vulnerabilities in this repository's own dependencies are
checked daily and tracked in a public issue.
