# @tmrp/env

## 0.10.0

### Minor Changes

- [#168](https://github.com/tmrp/env/pull/168)
  [`0425bd2`](https://github.com/tmrp/env/commit/0425bd2645ff664bbf09e18e051eef34afc8779e)
  Thanks [@tmrp](https://github.com/tmrp)! - Add a typed `refine(env, addIssue)`
  option to every environment creator. Use parsed values to check rules such as
  requiring `SMTP_HOST` when `EMAIL_ENABLED` is true. Report failures with
  `addIssue("SMTP_HOST", "Required when email is enabled")`. The callback
  respects `errorMode`, `sensitive`, client access and `extends`. It is skipped
  when validation is disabled or an individual schema fails.

## 0.9.0

### Minor Changes

- [#166](https://github.com/tmrp/env/pull/166)
  [`6ea0f8f`](https://github.com/tmrp/env/commit/6ea0f8ff8cc500ccb4bafef90366c48dcd66e201)
  Thanks [@tmrp](https://github.com/tmrp)! - Add a `sensitive` option to every
  environment creator. Pass `{ sensitive: ["DATABASE_URL", "API_TOKEN"] }` to
  omit reader and validator messages, paths, codes and causes for those
  variables. With `errorMode: "all"`, each invalid sensitive variable produces
  one `Failed validation` issue. Parsed values and client access are unchanged.

## 0.8.0

### Minor Changes

- [#155](https://github.com/tmrp/env/pull/155)
  [`098b94a`](https://github.com/tmrp/env/commit/098b94ab6986b87cf1c71aaf83e59ce139f4060f)
  Thanks [@tmrp](https://github.com/tmrp)! - Correct the return types of
  environment creators:

  - `createEnv` without options now returns parsed types. Every value was
    previously typed as `unknown`.
  - A conditional `skipValidation`, such as `process.env.CI === "true"`, now
    keeps the parsed types. Only a literal `true` types values as `unknown`. The
    parsed types are not accurate while validation is skipped.

  The README now recommends `z.stringbool()` instead of `z.coerce.boolean()`,
  which turns `"false"` into `true`.

- [#159](https://github.com/tmrp/env/pull/159)
  [`f0161a6`](https://github.com/tmrp/env/commit/f0161a6daa74692510767fb1fe94b633e54aecb3)
  Thanks [@tmrp](https://github.com/tmrp)! - Control which variables client code
  can read:

  - **Changed:** with `clientPrefix`, reading a server-only variable on the
    client now throws instead of returning `undefined`. With `skipValidation` it
    still returns `undefined`.
  - Because of that, server-only variables now have their parsed type. They were
    typed as `undefined`, even on the server. With the literal
    `isServer: false`, they are left out of the type.
  - `clientPrefix` also accepts a list of prefixes.
  - The new `shared` option lists variables without a prefix that client code
    can also read, such as `NODE_ENV`. It can be used without `clientPrefix`.

- [#158](https://github.com/tmrp/env/pull/158)
  [`c84ade1`](https://github.com/tmrp/env/commit/c84ade11a09d80b7003c8a01069b09bbec37aabc)
  Thanks [@tmrp](https://github.com/tmrp)! - Add an `emptyStringAsUndefined`
  option to every environment creator. It treats empty strings, such as `PORT=`
  in a `.env` file, as missing, so defaults and optional schemas apply instead
  of `z.coerce.number()` returning `0`. It does not change the env object you
  pass in.

- [#162](https://github.com/tmrp/env/pull/162)
  [`3359b24`](https://github.com/tmrp/env/commit/3359b24996d300e5029ef6332269ac471b6955b0)
  Thanks [@tmrp](https://github.com/tmrp)! - **Changed:** empty strings, such as
  `PORT=` in a `.env` file, now count as missing by default, in every
  environment creator:

  - Defaults and optional schemas apply. Before, `z.string().default("a")`
    returned `""` and `z.url().optional()` failed.
  - Required variables that are empty fail as not defined. Before, `z.string()`
    accepted them and `z.coerce.number()` returned `0`.
  - `z.coerce.string()` turns every missing value into the text `"undefined"`,
    now including empty ones. Use `z.string()` instead.

  To keep the old behavior, pass `emptyStringAsUndefined: false`.

- [#161](https://github.com/tmrp/env/pull/161)
  [`fcbebbf`](https://github.com/tmrp/env/commit/fcbebbf6ebf991a73a13fbe72ff733a4caac1247)
  Thanks [@tmrp](https://github.com/tmrp)! - Reuse variables from platforms and
  other packages:

  - `@tmrp/env/presets` has schemas for the variables set by Coolify, Fly.io,
    Netlify, Railway, Render, Vercel and Vite. Spread them into your own
    schemas: `createEnv({ ...vercel, DATABASE_URL: z.url() })`. They work with
    every validator, and you can override each variable.
  - The new `extends` option adds the variables of env objects that other
    packages created. It works in every environment creator. Variables that are
    server-only in an extended env still throw when client code reads them.

- [#160](https://github.com/tmrp/env/pull/160)
  [`d178e09`](https://github.com/tmrp/env/commit/d178e093b3525d76531051ec1ca67089c654a50a)
  Thanks [@tmrp](https://github.com/tmrp)! - Add `createNextEnv` in
  `@tmrp/env/next`, for env modules that Next.js server and client code share.
  You list a `process.env` reference for each `NEXT_PUBLIC_` and `shared`
  variable, and TypeScript reports the ones you forget. Before, a forgotten
  variable was only missing in the browser. All other variables are read from
  `process.env` on the server.

- [#156](https://github.com/tmrp/env/pull/156)
  [`1f82c6f`](https://github.com/tmrp/env/commit/1f82c6fc3a5ea5bb188d446bf23c011de02b58ad)
  Thanks [@tmrp](https://github.com/tmrp)! - Accept schemas from any
  [Standard Schema](https://standardschema.dev) library, such as Valibot,
  ArkType, Zod 3.24+ and Zod Mini, in every environment creator.

  - Zod is now an optional peer dependency, so list it in your own
    `package.json` if you use it. The package no longer imports it, so it can be
    used without Zod.
  - `code` on `EnvValidationIssue` is now `string | undefined` instead of Zod's
    issue codes, because not every validator has them.
  - Detecting the runtime no longer uses Zod, which makes `createEnv` much
    faster with many variables.
  - The README examples import Zod as a namespace, so bundlers can tree-shake
    it.

  Zod 4 schemas behave as before, with the same results and error messages.

### Patch Changes

- [#155](https://github.com/tmrp/env/pull/155)
  [`098b94a`](https://github.com/tmrp/env/commit/098b94ab6986b87cf1c71aaf83e59ce139f4060f)
  Thanks [@tmrp](https://github.com/tmrp)! - Remove the `effect` dependency.
  Installs, bundles, and startup are smaller and faster. Runtime behavior and
  error messages are unchanged.

## 0.7.10

### Patch Changes

- [#151](https://github.com/tmrp/env/pull/151)
  [`39127c3`](https://github.com/tmrp/env/commit/39127c35c90969d61e598e5aa7148e011ddd67a9)
  Thanks [@tmrp](https://github.com/tmrp)! - Bump effect from 4.0.5 to 4.2.1.
  Development tooling is also updated to patch known vulnerabilities in vite,
  cross-spawn, minimatch and semver, and the repository now develops and
  releases on Node 26 LTS. The supported Node range is unchanged.

## 0.7.9

### Patch Changes

- [#140](https://github.com/tmrp/env/pull/140)
  [`ade859a`](https://github.com/tmrp/env/commit/ade859a1b61c2ed787d7ba8f5c78e58af044d42b)
  Thanks [@tmrp](https://github.com/tmrp)! - Update npm dependencies to patch
  known vulnerabilities in zod (GHSA-mrhx-c7xc-m3w5) and vitest
  (GHSA-qxg6-89mg-rqv8, GHSA-xp26-3454-mjgp), and bump effect from 4.0.2 to
  4.0.5.

## 0.7.8

### Patch Changes

- [#110](https://github.com/tmrp/env/pull/110)
  [`365dadb`](https://github.com/tmrp/env/commit/365dadb866bff9ce4e9f1ca8942e77fe8fbd6b60)
  Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps-dev):
  bump dotenv from 17.4.2 to 18.0.0

## 0.7.7

### Patch Changes

- [#132](https://github.com/tmrp/env/pull/132)
  [`6c7412c`](https://github.com/tmrp/env/commit/6c7412cff70dbacaccf6a67c703530dde3ebf46a)
  Thanks [@tmrp](https://github.com/tmrp)! - Update dependencies

## 0.7.6

### Patch Changes

- [#124](https://github.com/tmrp/env/pull/124)
  [`98388d0`](https://github.com/tmrp/env/commit/98388d0235c474de2780bee38d1e4c7c865688b4)
  Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps-dev):
  bump the minor-updates group across 1 directory with 5 updates

## 0.7.5

### Patch Changes

- [#125](https://github.com/tmrp/env/pull/125)
  [`fd580c8`](https://github.com/tmrp/env/commit/fd580c8509e13a237a429008305b8b937e206808)
  Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps-dev):
  bump the patch-updates group across 1 directory with 5 updates

## 0.7.4

### Patch Changes

- [#122](https://github.com/tmrp/env/pull/122)
  [`7506c76`](https://github.com/tmrp/env/commit/7506c763251200a567be365fe07fb18a7b89ab78)
  Thanks [@tmrp](https://github.com/tmrp)! - Update dependencies to resolve
  security advisories

## 0.7.3

### Patch Changes

- [#119](https://github.com/tmrp/env/pull/119)
  [`78b6622`](https://github.com/tmrp/env/commit/78b662277e0e67c1806ff0ed2a095f8f7c3e5ace)
  Thanks [@tmrp](https://github.com/tmrp)! - Update node to lts

## 0.7.2

### Patch Changes

- [#113](https://github.com/tmrp/env/pull/113)
  [`8c0feed`](https://github.com/tmrp/env/commit/8c0feeda940da25bc93ccabc7816d78ba525c9d3)
  Thanks [@tmrp](https://github.com/tmrp)! - Add security-gated Dependabot
  changesets, dependency update merging, and automated dependency-only releases.

## 0.7.1

### Patch Changes

- [#103](https://github.com/tmrp/env/pull/103)
  [`deb3fb7`](https://github.com/tmrp/env/commit/deb3fb7860a4c3f7bc55af8b19bbac35866ab7bf)
  Thanks [@dependabot](https://github.com/apps/dependabot)! - Update
  dependencies

## 0.7.0

### Minor Changes

- [#104](https://github.com/tmrp/env/pull/104)
  [`d800192`](https://github.com/tmrp/env/commit/d80019228a4cb0a66702a15b242532c7ec370e01)
  Thanks [@tmrp](https://github.com/tmrp)! - Add opt-in `errorMode: "all"` to
  every environment creator to report all schema validation failures together.
  Export `EnvValidationError` and its `EnvValidationIssue` type for inspecting
  variable names, issue codes, nested paths, and messages without attaching raw
  input values. The default continues to stop at the first failure.

## 0.6.0

### Minor Changes

- [#99](https://github.com/tmrp/env/pull/99)
  [`23fcae5`](https://github.com/tmrp/env/commit/23fcae5d57ebfda6b36ab3dd60c1ce0b05165c4f)
  Thanks [@tmrp](https://github.com/tmrp)! - Delegate missing and null value
  semantics to Zod. Missing values now reach the configured schema as
  `undefined`, enabling optional and defaulted schemas, while explicit `null`
  values work with nullable schemas in record-based runtimes.

## 0.5.4

### Patch Changes

- [`13701ec`](https://github.com/tmrp/env/commit/13701ec3b6787549b848f3042fefc45e5437466c)
  Thanks [@tmrp](https://github.com/tmrp)! - Update internal dependencies

## 0.5.3

### Patch Changes

- [`c41c44f`](https://github.com/tmrp/env/commit/c41c44f9b4f44d2abbe921a847c10df2f5ad6404)
  Thanks [@tmrp](https://github.com/tmrp)! - Update internal dependencies

## 0.5.2

### Patch Changes

- [`bdb8081`](https://github.com/tmrp/env/commit/bdb80810484e5e6ccd12d0d4e9165753669c7ad6)
  Thanks [@tmrp](https://github.com/tmrp)! - Update internal dependencies

## 0.5.1

### Patch Changes

- [#81](https://github.com/tmrp/env/pull/81)
  [`2423f19`](https://github.com/tmrp/env/commit/2423f19305a86422d7f8d205db9a972cb5e3883d)
  Thanks [@tmrp](https://github.com/tmrp)! - Remove the fixed-scope repair offer
  from the package documentation.

## 0.5.0

### Minor Changes

- [#79](https://github.com/tmrp/env/pull/79)
  [`83ac2c0`](https://github.com/tmrp/env/commit/83ac2c07239683339ef84bb7c63f403caeff71ab)
  Thanks [@tmrp](https://github.com/tmrp)! - Correct return types so they match
  runtime behavior. Values returned while validation is skipped are now typed as
  `unknown`, because parsing, coercion, defaults, and transforms do not run.
  Client-prefix filtering now types exposed keys as parsed values and filtered
  server-only keys as `undefined`.

## 0.4.3

### Patch Changes

- [#74](https://github.com/tmrp/env/pull/74)
  [`c107898`](https://github.com/tmrp/env/commit/c1078988e6c1d7348f350dbbf8ef0a14405c2aec)
  Thanks [@tmrp](https://github.com/tmrp)! - Client prefix types now return as
  schema value or undefined

## 0.4.2

### Patch Changes

- [`3d14938`](https://github.com/tmrp/env/commit/3d1493885bf53193f868e1f6652062043efd5159)
  Thanks [@tmrp](https://github.com/tmrp)! - Update internal dependencies

## 0.4.1

### Patch Changes

- [`ab4a1c2`](https://github.com/tmrp/env/commit/ab4a1c2f87cc0ae9b2049915239648af846aef18)
  Thanks [@tmrp](https://github.com/tmrp)! - update jsdoc

## 0.4.0

### Minor Changes

- [#67](https://github.com/tmrp/env/pull/67)
  [`1aba18d`](https://github.com/tmrp/env/commit/1aba18d21bd6587c95b5c6c8bb061f2407c06e0f)
  Thanks [@tmrp](https://github.com/tmrp)! - refactor validation

## 0.3.0

### Minor Changes

- [#64](https://github.com/tmrp/env/pull/64)
  [`3aad125`](https://github.com/tmrp/env/commit/3aad125675f7c7e4160e38d2ad6654c5dea024cf)
  Thanks [@tmrp](https://github.com/tmrp)! - Avoid trimming value for variables
  that contain deliberate spaces.

## 0.2.1

### Patch Changes

- [`d3b69d3`](https://github.com/tmrp/env/commit/d3b69d3db015b650030f7e10314bfdfeb3ad4139)
  Thanks [@tmrp](https://github.com/tmrp)! - Bump minor and patch internal
  dependency versions

## 0.2.0

### Minor Changes

- [#59](https://github.com/tmrp/env/pull/59)
  [`529b9a6`](https://github.com/tmrp/env/commit/529b9a6db1f353d946889b47858fc2855b31d874)
  Thanks [@tmrp](https://github.com/tmrp)! - Make skipped-validation and
  client-filtered return types reflect their runtime values, isolate automatic
  runtime detection from malformed unrelated globals, and ignore inherited
  properties in explicit environment records.

## 0.1.9

### Patch Changes

- [#53](https://github.com/tmrp/env/pull/53)
  [`5929236`](https://github.com/tmrp/env/commit/5929236fbc17301ffcee49274a9549fd6e1d7348)
  Thanks [@dependabot](https://github.com/apps/dependabot)! - patch dependency
  versions

## 0.1.8

### Patch Changes

- [#52](https://github.com/tmrp/env/pull/52)
  [`a5baacd`](https://github.com/tmrp/env/commit/a5baacd47b393a61da54c795767553818bbb9f14)
  Thanks [@tmrp](https://github.com/tmrp)! - update project dependencies

## 0.1.7

### Patch Changes

- [#43](https://github.com/tmrp/env/pull/43)
  [`0a02479`](https://github.com/tmrp/env/commit/0a02479db54e55b77dd83ae377a6dce7a9fe719c)
  Thanks [@tmrp](https://github.com/tmrp)! - update dependencies

## 0.1.6

### Patch Changes

- [#34](https://github.com/tmrp/env/pull/34)
  [`f927339`](https://github.com/tmrp/env/commit/f9273395d0c87f097a133e9ad1e5fdd7e9b507f2)
  Thanks [@tmrp](https://github.com/tmrp)! - Internal maintenance: dependency
  updates, move to the Node.js LTS baseline, and adopt the automated Changesets
  release flow. No changes to the public API or runtime behavior.

## 0.1.4

### Patch Changes

- Move to Node.js LTS; CI updates. (Released manually; backfilled for history.)

## 0.1.3

### Patch Changes

- Dependency updates and CI updates; add SECURITY.md. (Released manually;
  backfilled for history.)

## 0.1.2

### Minor Changes

- Allow client-exposed variables via `clientPrefix`. (Released manually;
  backfilled for history.)

## 0.1.1

### Patch Changes

- 7f085f4: minor changes made to the repo

## 0.1.0

### Minor Changes

- Adds functionality for skipping zod validation
