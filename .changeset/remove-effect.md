---
"@tmrp/env": patch
---

Remove the `effect` dependency, and import Zod in a way that bundlers can
tree-shake. Installs, bundles, and startup are smaller and faster. Runtime
behavior and error messages are unchanged.
