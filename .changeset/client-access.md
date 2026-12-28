---
"@tmrp/env": minor
---

Control which variables client code can read:

- **Changed:** with `clientPrefix`, reading a server-only variable on the client
  now throws instead of returning `undefined`. With `skipValidation` it still
  returns `undefined`.
- Because of that, server-only variables now have their parsed type. They were
  typed as `undefined`, even on the server. With the literal `isServer: false`,
  they are left out of the type.
- `clientPrefix` also accepts a list of prefixes.
- The new `shared` option lists variables without a prefix that client code can
  also read, such as `NODE_ENV`. It can be used without `clientPrefix`.
