<div align="center">

# @tmrp/env

### Type-safe environment variables for TypeScript — validated with [Zod](https://zod.dev/), [Valibot](https://valibot.dev/), [ArkType](https://arktype.io/) or any [Standard Schema](https://standardschema.dev/) library, everywhere your code runs.

[![npm version](https://img.shields.io/npm/v/@tmrp/env?color=%230b7285&label=npm)](https://www.npmjs.com/package/@tmrp/env)
[![npm downloads](https://img.shields.io/npm/dm/@tmrp/env?color=%230b7285)](https://www.npmjs.com/package/@tmrp/env)
[![CI](https://github.com/tmrp/env/actions/workflows/ci.yml/badge.svg)](https://github.com/tmrp/env/actions/workflows/ci.yml)
[![minzipped size](https://img.shields.io/bundlephobia/minzip/@tmrp/env?color=%230b7285)](https://bundlephobia.com/package/@tmrp/env)
[![License: MIT](https://img.shields.io/npm/l/@tmrp/env?color=%230b7285)](./LICENSE)
![Types included](https://img.shields.io/badge/types-included-%230b7285)

</div>

---

`@tmrp/env` reads environment variables from the current runtime or an explicit
env-like object, validates them with your schemas, and returns a strongly typed
object for application code. It supports **Node.js, Deno, Bun, Cloudflare
Workers, Vercel Edge, Netlify**, browser-injected config, and
`import.meta.env`-based toolchains.

```ts
import { createEnv } from "@tmrp/env";
import * as z from "zod";

export const env = createEnv({
  API_URL: z.url(),
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().int().positive(),
});

env.API_URL; // string  ✅ fully typed
env.PORT; //    number  ✅ validated at startup
```

## Contents

- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Runtime Entry Points](#runtime-entry-points)
- [Runtime Usage](#runtime-usage)
- [Defining Schemas](#defining-schemas)
- [Cross-Variable Validation](#cross-variable-validation)
- [Other Validators](#other-validators)
- [Presets](#presets)
- [Sharing Variables Between Packages](#sharing-variables-between-packages)
- [Required Values](#required-values)
- [Empty Strings](#empty-strings)
- [Skipping Validation](#skipping-validation)
- [Error Behavior](#error-behavior)
  - [Redacting Sensitive Variables](#redacting-sensitive-variables)
  - [Collecting All Validation Errors](#collecting-all-validation-errors)
- [Example `.env`](#example-env)
- [API Reference](#api-reference)
- [Development](#development)
- [Project Structure](#project-structure)
- [Notes And Limitations](#notes-and-limitations)
- [License](#license)

## Features

- ✅ Validate environment variables with Zod, Valibot, ArkType, or any other
  Standard Schema validator.
- 🧠 Infer TypeScript types directly from your schema definitions.
- 💥 Fail fast when required environment variables are missing.
- 🔗 Check rules that depend on several parsed variables with `refine`.
- 📋 Optionally report all schema validation issues together with structured
  errors.
- 🔒 Redact error details for variables that contain secrets.
- 🏗️ Skip validation for build or CI steps where runtime env vars are
  unavailable.
- 🌍 Support Node.js `process.env`, Deno `Deno.env.get`, Bun `Bun.env`, and
  known global env records.
- 🔌 Validate explicit env records for edge runtimes, serverless bindings,
  browser config, and `import.meta.env`.
- 📦 Use presets for Vercel, Netlify and other platforms, and share variables
  between packages.
- 🎯 Use runtime-specific entry points when you know the target runtime.

## Installation

```sh
pnpm add @tmrp/env zod
```

Zod is optional. To use another validator, install that instead; see
[Other Validators](#other-validators). This package has no dependencies.

Import Zod as a namespace (`import * as z from "zod"`), as the examples here do.
Bundlers can then leave out the parts you don't use, which `import z from "zod"`
prevents.

## Quick Start

```ts
import { createEnv } from "@tmrp/env";
import * as z from "zod";

export const env = createEnv({
  API_URL: z.url(),
  DATABASE_URL: z.url(),
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().int().positive(),
});

// Fully typed:
env.API_URL; // string
env.PORT; // number
```

If a value does not match its schema, `createEnv` throws during initialization.
Required variables therefore fail fast when missing, while optional and
defaulted schemas retain their normal behavior.

## Runtime Entry Points

| Entry point             | Export                | Runtime behavior                                                                  |
| ----------------------- | --------------------- | --------------------------------------------------------------------------------- |
| `@tmrp/env`             | `createEnv`           | Detects supported runtime globals and reads from the available runtime.           |
| `@tmrp/env/bun`         | `createBunEnv`        | Reads from Bun `Bun.env`.                                                         |
| `@tmrp/env/node`        | `createNodeEnv`       | Reads from Node.js `process.env`.                                                 |
| `@tmrp/env/deno`        | `createDenoEnv`       | Reads from Deno `Deno.env.get`.                                                   |
| `@tmrp/env/next`        | `createNextEnv`       | Reads from `process.env` in Next.js server and client code.                       |
| `@tmrp/env/record`      | `createRecordEnv`     | Reads from an explicit object.                                                    |
| `@tmrp/env/cloudflare`  | `createCloudflareEnv` | Reads from Cloudflare Worker bindings passed to a handler.                        |
| `@tmrp/env/vercel-edge` | `createVercelEdgeEnv` | Reads from an explicit env object in Vercel Edge code.                            |
| `@tmrp/env/netlify`     | `createNetlifyEnv`    | Reads from an explicit Netlify env object.                                        |
| `@tmrp/env/browser`     | `createBrowserEnv`    | Reads from an explicit browser config object.                                     |
| `@tmrp/env/import-meta` | `createImportMetaEnv` | Reads from `import.meta.env` for Vite, Astro, SvelteKit, Nuxt, and similar tools. |

## Runtime Usage

### Default Runtime Detection

Use `createEnv` when you want to read from whichever supported runtime globals
are available. It checks Bun, Vercel Edge, Netlify, Node, Deno, Cloudflare
global bindings, `import.meta.env` global shims, and browser config globals.

```ts
import { createEnv } from "@tmrp/env";
import * as z from "zod";

const env = createEnv({
  SERVICE_NAME: z.string().min(1),
});
```

For runtimes that do not expose env values through standard globals, prefer the
explicit record entry points. The default reader also supports these optional
global records when your application intentionally exposes them:

| Global                           | Used by                                            |
| -------------------------------- | -------------------------------------------------- |
| `globalThis.__CLOUDFLARE_ENV__`  | Cloudflare-style bindings                          |
| `globalThis.__IMPORT_META_ENV__` | `import.meta.env` values copied to a global record |
| `globalThis.__APP_CONFIG__`      | Browser application config                         |
| `globalThis.__ENV__`             | Browser application config fallback                |

### Bun

Use `createBunEnv` when your application runs in Bun.

```ts
import { createBunEnv } from "@tmrp/env/bun";
import * as z from "zod";

const env = createBunEnv({
  DATABASE_URL: z.url(),
  PORT: z.coerce.number().int().positive(),
});
```

Values are read from `Bun.env`.

### Node.js

Use `createNodeEnv` when your application runs in Node and you want the runtime
expectation to be explicit.

```ts
import { createNodeEnv } from "@tmrp/env/node";
import * as z from "zod";

const env = createNodeEnv({
  DATABASE_URL: z.url(),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]),
});
```

Node values are read from `process.env`. If you use a local `.env` file, load it
before creating the environment object:

```ts
import "dotenv/config";

import { createNodeEnv } from "@tmrp/env/node";
import * as z from "zod";

const env = createNodeEnv({
  TEST_ENV: z.string(),
});
```

### Next.js

Use `createNextEnv` for an env module that both server and client code can
import.

```ts
import { createNextEnv } from "@tmrp/env/next";
import * as z from "zod";

export const env = createNextEnv(
  {
    DATABASE_URL: z.url(), // Server-only
    NEXT_PUBLIC_API_URL: z.url(),
    NODE_ENV: z.enum(["development", "test", "production"]),
  },
  {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NODE_ENV: process.env.NODE_ENV,
  },
  { shared: ["NODE_ENV"] }
);
```

Next.js only puts a variable in the client bundle when it finds a literal
reference to it, so the second argument lists one for every `NEXT_PUBLIC_` and
`shared` variable. TypeScript reports an error when one is missing, or when a
server-only variable is listed. Server-only variables are read from
`process.env`.

To fail the build when a variable is missing or invalid, import the env module
in your Next.js config:

```ts
// next.config.ts
import "./env";
```

Reading a server-only variable on the client throws. See
[Client Access](#client-access) for `shared` and the other details.

### Deno

Use `createDenoEnv` when your application runs in Deno.

```ts
import { createDenoEnv } from "@tmrp/env/deno";
import * as z from "zod";

const env = createDenoEnv({
  API_TOKEN: z.string().min(1),
});
```

Deno environment access requires the appropriate permission, such as
`--allow-env`:

```sh
deno run --allow-env src/main.ts
```

### Records And Passed Bindings

Use `createRecordEnv` for env-like objects that are passed to your code instead
of exposed globally.

```ts
import { createRecordEnv } from "@tmrp/env/record";
import * as z from "zod";

const env = createRecordEnv(
  {
    API_URL: z.url(),
    FEATURE_ENABLED: z.stringbool(),
  },
  runtimeEnv
);
```

[Empty strings](#empty-strings) count as missing. Other values are passed to the
schema as-is: string values keep their surrounding whitespace, and non-string
values are passed directly, which is useful for framework-provided booleans or
platform bindings.

### Cloudflare Workers

Cloudflare Workers pass bindings into handlers instead of exposing them on
`globalThis`.

```ts
import { createCloudflareEnv } from "@tmrp/env/cloudflare";
import * as z from "zod";

export default {
  fetch(request: Request, bindings: Record<string, unknown>) {
    const env = createCloudflareEnv(
      {
        API_URL: z.url(),
        API_TOKEN: z.string().min(1),
      },
      bindings
    );

    return fetch(env.API_URL, {
      headers: { Authorization: `Bearer ${env.API_TOKEN}` },
    });
  },
};
```

### Vercel Edge

Use `createVercelEdgeEnv` with the env object available to your edge code.

```ts
import { createVercelEdgeEnv } from "@tmrp/env/vercel-edge";
import * as z from "zod";

const env = createVercelEdgeEnv(
  {
    API_URL: z.url(),
  },
  process.env
);
```

### Netlify

Use `createNetlifyEnv` with the env object available to your Netlify function or
edge function.

```ts
import { createNetlifyEnv } from "@tmrp/env/netlify";
import * as z from "zod";

const env = createNetlifyEnv(
  {
    API_URL: z.url(),
  },
  process.env
);
```

### Browser Config

Use `createBrowserEnv` for explicit browser configuration objects. This avoids
reading secrets from a client bundle by accident; only pass values that are safe
to expose publicly.

```ts
import { createBrowserEnv } from "@tmrp/env/browser";
import * as z from "zod";

const env = createBrowserEnv(
  {
    PUBLIC_API_URL: z.url(),
  },
  globalThis.__APP_CONFIG__ as Record<string, unknown>
);
```

### `import.meta.env`

Use `createImportMetaEnv` for Vite, Astro, SvelteKit, Nuxt, and other tools that
expose environment values through `import.meta.env`.

```ts
import { createImportMetaEnv } from "@tmrp/env/import-meta";
import * as z from "zod";

const env = createImportMetaEnv(
  {
    VITE_API_URL: z.url(),
    DEV: z.boolean(),
  },
  import.meta.env
);
```

### Client Access

When the same env module runs on both the server and the client, server-only
variables are not available on the client. Say which variables client code can
read, with one or both of these options:

- `clientPrefix`: one or more prefixes, such as `"NEXT_PUBLIC_"` or
  `["NEXT_PUBLIC_", "EXPO_PUBLIC_"]`.
- `shared`: variables without a prefix that both sides can read, such as
  `NODE_ENV`.

In Next.js, use [`createNextEnv`](#nextjs), which sets the prefix for you.
Elsewhere, pass the options to any other creator:

```ts
import { createRecordEnv } from "@tmrp/env/record";
import * as z from "zod";

export const env = createRecordEnv(
  {
    DATABASE_URL: z.string(), // Server-only
    PUBLIC_API_URL: z.url(),
    NODE_ENV: z.enum(["development", "test", "production"]),
  },
  {
    DATABASE_URL: process.env.DATABASE_URL,
    PUBLIC_API_URL: process.env.PUBLIC_API_URL,
    NODE_ENV: process.env.NODE_ENV,
  },
  { clientPrefix: "PUBLIC_", shared: ["NODE_ENV"] }
);

env.DATABASE_URL; // string on the server, throws on the client
env.PUBLIC_API_URL; // string on both sides
```

On the client, all other variables are neither read nor validated, and reading
one throws
`Environment variable "DATABASE_URL" is only available on the server`. They are
left out when you spread, serialize, or print `env`.

These options do not make a value available to the client. Your bundler does
that, usually by replacing literal references like `process.env.PUBLIC_API_URL`,
so list the values explicitly with `createRecordEnv`. `createEnv` and
`createNodeEnv` look keys up by name, which bundlers cannot replace, so the
variables would be missing in the browser.

The client is detected by the presence of `window` on `globalThis`. Pass
`isServer` to override this, for example in server tests that run in jsdom. With
the literal `isServer: false`, server-only variables are also left out of the
type.

## Defining Schemas

Pass an object whose keys are environment variable names and whose values are
schemas.

```ts
const env = createEnv({
  FEATURE_ENABLED: z.stringbool(),
  MAX_RETRIES: z.coerce.number().int().nonnegative(),
  PUBLIC_URL: z.url(),
  SECRET_KEY: z.string().min(32),
});
```

The returned object is inferred from the schema object:

```ts
env.FEATURE_ENABLED; // boolean
env.MAX_RETRIES; // number
env.PUBLIC_URL; // string
env.SECRET_KEY; // string
```

Runtime global values are usually strings. Use Zod coercion or transforms when
you need booleans, numbers, dates, JSON parsing, or custom formats. Explicit
record-based entry points can also pass non-string values directly to the
schema.

For booleans, use `z.stringbool()`. `z.coerce.boolean()` treats every non-empty
string as `true`, including `"false"` and `"0"`.

## Cross-Variable Validation

Use `refine(env, addIssue)` when the validity of one variable depends on
another. For example, an app that sends email needs an SMTP host only when email
is enabled.

```ts
import { createEnv } from "@tmrp/env";
import * as z from "zod";

export const env = createEnv(
  {
    EMAIL_ENABLED: z.stringbool().default(false),
    SMTP_HOST: z.string().optional(),
  },
  {
    refine(env, addIssue) {
      if (env.EMAIL_ENABLED && !env.SMTP_HOST) {
        addIssue("SMTP_HOST", "Required when email is enabled");
      }
    },
  }
);
```

With `EMAIL_ENABLED=true` and no host, creation fails with
`Environment variable "SMTP_HOST" failed validation: Required when email is enabled`.
With `EMAIL_ENABLED=false`, the callback receives the boolean `false` and the
host can be omitted. Its type remains `string | undefined`.

Every creator runs `refine` synchronously once all readable variables pass their
schemas. It sees parsed values, defaults and variables from
[`extends`](#sharing-variables-between-packages). A schema failure or
`skipValidation: true` skips the callback.

- TypeScript treats the callback's `env` as read-only and checks the key in
  `addIssue(key, message)`. Use `addIssue` to report a failure. Returning
  `false` has no effect.
- By default, the first issue stops validation. With
  [`errorMode: "all"`](#collecting-all-validation-errors), issues appear in
  callback order with code `"custom"` and an empty path.
- [Client access](#client-access) still applies. Reading a server-only key on
  the client throws, and `addIssue` ignores issues for those keys.
- [Redaction](#redacting-sensitive-variables) follows the key you pass to
  `addIssue`. Avoid including secrets in messages for other keys. If the
  callback itself throws and the env has sensitive keys, the error is replaced
  with `Environment refinement failed` without the original cause.

## Other Validators

Every creator accepts any library that implements
[Standard Schema](https://standardschema.dev/), including Zod 3.24+ and Zod
Mini. Types are inferred from the schemas in the same way.

With Valibot:

```ts
import { createEnv } from "@tmrp/env";
import * as v from "valibot";

const env = createEnv({
  API_URL: v.pipe(v.string(), v.url()),
  PORT: v.pipe(v.string(), v.transform(Number), v.integer()),
});

env.PORT; // number
```

With ArkType:

```ts
import { createEnv } from "@tmrp/env";
import { type } from "arktype";

const env = createEnv({
  API_URL: type("string.url"),
  PORT: type("string.integer.parse"),
});

env.PORT; // number
```

## Presets

`@tmrp/env/presets` has schemas for the variables that platforms set for you.
Spread them into your own:

```ts
import { createEnv } from "@tmrp/env";
import { vercel } from "@tmrp/env/presets";
import * as z from "zod";

export const env = createEnv({
  ...vercel,
  DATABASE_URL: z.url(),
});

env.VERCEL_GIT_COMMIT_SHA; // string | undefined
env.VERCEL; // boolean | undefined
```

| Preset    | Variables                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| `coolify` | [Coolify](https://coolify.io/docs/applications/configuration/environment-variables)                                 |
| `fly`     | [Fly.io Machines](https://fly.io/docs/machines/runtime-environment/)                                                |
| `netlify` | [Netlify builds](https://docs.netlify.com/build/configure-builds/environment-variables/#read-only-variables)        |
| `railway` | [Railway](https://docs.railway.com/variables/reference#railway-provided-variables)                                  |
| `render`  | [Render](https://render.com/docs/environment-variables)                                                             |
| `vercel`  | [Vercel](https://vercel.com/docs/environment-variables/system-environment-variables)                                |
| `vite`    | [Vite's built-in values](https://vite.dev/guide/env-and-mode#built-in-constants), to use with `createImportMetaEnv` |

Presets work with every validator, and never fail:

- Every variable is optional, and an empty string counts as missing.
- Flags, such as `CI` and Render's `IS_PULL_REQUEST`, are booleans. The text
  `"false"` or `"0"` is `false`, and any other text is `true`.
- Other variables are strings. Your editor suggests the documented values of
  variables like `VERCEL_ENV`, but other values are allowed.

To be stricter about a variable, list it after the preset:

```ts
const env = createEnv({
  ...vercel,
  VERCEL_ENV: z
    .enum(["development", "preview", "production"])
    .default("development"),
});
```

## Sharing Variables Between Packages

To use the variables of another package in a monorepo, export its schemas and
spread them. They are then validated together, with one set of options:

```ts
// packages/database/env.ts
export const databaseSchemas = {
  DATABASE_URL: z.url(),
};
```

```ts
// apps/web/env.ts
export const env = createEnv({
  ...databaseSchemas,
  SESSION_SECRET: z.string().min(32),
});
```

If the package exports an env object instead, pass it to `extends`:

```ts
export const env = createEnv(
  { SESSION_SECRET: z.string().min(32) },
  { extends: [databaseEnv] }
);

env.DATABASE_URL; // string
```

- When several define the same variable, the last one in the list is used. Your
  own variables override them all.
- An extended env was already created with its own options. Options like
  `skipValidation` do not change it.
- It also keeps its own [client access](#client-access). If client code imports
  it, set `clientPrefix` or `shared` on it too. Use `shared: []` when all its
  variables are server-only.

## Required Values

Missing variables are passed to the schema as `undefined`, so the schema
determines whether each value is required, optional, or defaulted.

```ts
const env = createEnv({
  REQUIRED_TOKEN: z.string().min(1),
  OPTIONAL_TOKEN: z.string().optional(),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});
```

If `REQUIRED_TOKEN` is missing, creation fails immediately. The other two
variables can be omitted: `OPTIONAL_TOKEN` becomes `undefined` and `LOG_LEVEL`
becomes `"info"`.

Use `z.string()` rather than `z.coerce.string()`, which turns a missing value
into the text `"undefined"`.

Explicit record-based runtimes also pass `null` through to the schema, allowing
schemas such as `z.string().nullable()` to handle it.

## Empty Strings

A line like `PORT=` in a `.env` file sets the variable to an empty string.
Creators treat it as missing, so defaults and optional schemas apply:

```ts
import { createEnv } from "@tmrp/env";
import * as z from "zod";

const env = createEnv({
  PORT: z.coerce.number().default(3000),
  SENTRY_DSN: z.url().optional(),
});
```

With `PORT=` and `SENTRY_DSN=`, `env.PORT` is `3000` and `env.SENTRY_DSN` is
`undefined`. A required variable that is empty fails as not defined.

Only exact empty strings count, so values with whitespace are kept. The original
env object is not changed. This also applies when `skipValidation` is enabled.

To give empty strings to your schemas instead, turn `emptyStringAsUndefined`
off:

```ts
import { createEnv } from "@tmrp/env";
import * as z from "zod";

const env = createEnv(
  { BASE_PATH: z.string() },
  { emptyStringAsUndefined: false }
);
```

## Skipping Validation

Use `skipValidation` when code needs to import or initialize an env module in a
context where runtime environment variables are not available, such as CI,
documentation builds, static analysis, or framework build steps.

```ts
import { createEnv } from "@tmrp/env";
import * as z from "zod";

export const env = createEnv(
  {
    API_URL: z.url(),
    DATABASE_URL: z.url(),
    PORT: z.coerce.number().int().positive(),
  },
  { skipValidation: process.env.CI === "true" }
);
```

When `skipValidation` is enabled, missing variables are returned as `undefined`
instead of throwing, and existing values are returned raw. Server-only variables
are `undefined` on the client instead of throwing. Parsing, validation,
coercion, transforms, and defaults are not applied.

When `skipValidation` is a condition, as above, values keep their parsed types
so the rest of your application stays typed. Those types are only accurate when
validation runs. When `skipValidation` is the literal `true`, values are typed
as `unknown`:

```ts
const env = createEnv(
  {
    PORT: z.coerce.number(),
    SECRET_KEY: z.string().min(32),
  },
  { skipValidation: true }
);

env.PORT; // raw string value, or undefined when unavailable
env.SECRET_KEY; // raw string value, or undefined when unavailable
```

This option is intended for non-runtime code paths. Do not use it for
application startup if the returned values will be used as validated
configuration.

## Error Behavior

All creators run synchronously and throw on failure. By default (or with
`errorMode: "first"`), validation stops at the first failing variable.

Missing required variable error:

```txt
Environment variable "DATABASE_URL" is not defined
```

Validation error:

```txt
Environment variable "PORT" failed validation: ...
```

Configuration that does not satisfy its schema fails application startup.
Missing optional or defaulted variables are valid, according to their schemas.
When `skipValidation` is enabled, missing and invalid values do not throw.

### Redacting Sensitive Variables

Some validators include the input in their error messages. Pass `sensitive` to
any creator to keep those details out of errors for the keys you list.
TypeScript checks the names against your schemas.

```ts
import { createEnv } from "@tmrp/env";
import * as z from "zod";

const env = createEnv(
  {
    DATABASE_URL: z.url(),
    API_TOKEN: z.string().min(32),
    PORT: z.coerce.number().positive({ error: "Expected a positive number" }),
  },
  { sensitive: ["DATABASE_URL", "API_TOKEN"], errorMode: "all" }
);
```

With `errorMode: "all"`, each invalid sensitive variable produces one issue with
an empty path and no validator code. Other variables keep their details.

```txt
Invalid environment configuration:
  DATABASE_URL — Failed validation
  API_TOKEN — Failed validation
  PORT — Expected a positive number
```

In the default mode, an invalid value produces
`Environment variable "API_TOKEN" failed validation`. Missing required values
still report `is not defined`. In either mode, read failures and exceptions
thrown by schema callbacks still stop creation immediately. Errors for sensitive
keys omit the original message and cause.

`sensitive` only affects errors. The returned `env` still contains the parsed
values, so avoid logging it. Use [client access](#client-access) to control
which variables the browser can read. For an extended env, set `sensitive` where
that env is created.

### Collecting All Validation Errors

Pass `errorMode: "all"` to any creator to collect schema validation issues
across all configured variables and throw one `EnvValidationError`:

```ts
import { EnvValidationError } from "@tmrp/env";
import { createRecordEnv } from "@tmrp/env/record";
import * as z from "zod";

try {
  createRecordEnv(
    {
      DATABASE_URL: z.url({ error: "Required URL" }),
      PORT: z.coerce.number().positive({ error: "Expected a positive number" }),
    },
    { PORT: "-1" },
    { errorMode: "all" }
  );
} catch (error) {
  if (error instanceof EnvValidationError) {
    console.error(error.message);
    // Each issue has key, code, path, and message fields:
    // error.issues[0].key === "DATABASE_URL"
  } else {
    throw error;
  }
}
```

```txt
Invalid environment configuration:
  DATABASE_URL — Required URL
  PORT — Expected a positive number
```

Schema issues follow schema-key order and retain the validator's issue order
within each variable. `key` is the environment variable name; `path` is the path
within its value (for example, `["ports", 0]` for a nested record binding). The
message includes this path as `SETTINGS.ports.0`. The `EnvValidationIssue` type
is also exported from `@tmrp/env`.

Generated issues contain only `key`, `code`, `path`, and `message`; raw input
values and the validator's own error are not attached. `code` is `undefined` for
validators without issue codes, such as Valibot. Messages and paths are
preserved unless you
[mark the variable as sensitive](#redacting-sensitive-variables).

Optional values, defaults, coercion, and transforms retain their normal
behavior. [Client access](#client-access) is decided before reading or
validating a variable, and `skipValidation: true` bypasses parsing and
aggregation. Read failures and exceptions thrown by schema callbacks still stop
creation immediately using the existing error behavior; they are not collected
as validation issues.

## Example `.env`

```dotenv
TEST_ENV="this-is-a-test-value"
DATABASE_URL="https://example.com/database"
PORT="3000"
NODE_ENV="development"
```

## API Reference

### `createEnv(envKeys, options?)`

Reads variables from the detected supported runtime and validates them.

```ts
type Options = {
  clientPrefix?: string | readonly string[];
  emptyStringAsUndefined?: boolean; // Default: true
  errorMode?: "all" | "first";
  extends?: readonly object[]; // Env objects from other creators
  isServer?: boolean;
  sensitive?: readonly string[]; // Keys of `envKeys` whose error details are redacted
  shared?: readonly string[]; // Keys of `envKeys`
  skipValidation?: boolean;
};

type CreatorOptions<
  TEnvKeys,
  TOptions,
  TEnv = EnvForOptions<TEnvKeys, TOptions>,
> = TOptions & {
  refine?: (
    env: Readonly<TEnv>,
    addIssue: (key: Extract<keyof TEnv, string>, message: string) => void
  ) => void;
};

function createEnv<
  const TEnvKeys extends Record<string, StandardSchemaV1>,
  const TOptions extends Options | undefined = Record<never, never>,
>(
  envKeys: TEnvKeys,
  options?: CreatorOptions<TEnvKeys, TOptions>
): EnvForOptions<TEnvKeys, TOptions>;
```

`TEnv` in [`refine`](#cross-variable-validation) is the inferred environment
after parsing, client access checks and inheritance. `EnvForOptions` returns
parsed schema outputs, or `unknown` raw values when `skipValidation` is the
literal `true`. With the literal `isServer: false`, it leaves out the variables
that client code cannot read. The variables of the envs in `extends` keep their
types.

Use this from `@tmrp/env`.

### `createBunEnv(envKeys, options?)`

Reads variables from Bun `Bun.env` and validates them.

```ts
function createBunEnv<
  const TEnvKeys extends Record<string, StandardSchemaV1>,
  const TOptions extends Options | undefined = Record<never, never>,
>(
  envKeys: TEnvKeys,
  options?: CreatorOptions<TEnvKeys, TOptions>
): EnvForOptions<TEnvKeys, TOptions>;
```

Use this from `@tmrp/env/bun`.

### `createNodeEnv(envKeys, options?)`

Reads variables from Node.js `process.env` and validates them.

```ts
function createNodeEnv<
  const TEnvKeys extends Record<string, StandardSchemaV1>,
  const TOptions extends Options | undefined = Record<never, never>,
>(
  envKeys: TEnvKeys,
  options?: CreatorOptions<TEnvKeys, TOptions>
): EnvForOptions<TEnvKeys, TOptions>;
```

Use this from `@tmrp/env/node`.

### `createNextEnv(envKeys, clientEnv, options?)`

Reads variables from the `clientEnv` list, and all others from `process.env`,
and validates them.

```ts
function createNextEnv<
  const TEnvKeys extends Record<string, StandardSchemaV1>,
  const TOptions extends Omit<Options, "clientPrefix"> = {},
>(
  envKeys: TEnvKeys,
  clientEnv: Record<ClientKey, unknown>, // NEXT_PUBLIC_* and shared keys
  options?: CreatorOptions<
    TEnvKeys,
    TOptions,
    EnvForOptions<TEnvKeys, TOptions & { clientPrefix: "NEXT_PUBLIC_" }>
  >
): EnvForOptions<TEnvKeys, TOptions & { clientPrefix: "NEXT_PUBLIC_" }>;
```

Use this from `@tmrp/env/next`.

### `createDenoEnv(envKeys, options?)`

Reads variables from Deno `Deno.env.get` and validates them.

```ts
function createDenoEnv<
  const TEnvKeys extends Record<string, StandardSchemaV1>,
  const TOptions extends Options | undefined = Record<never, never>,
>(
  envKeys: TEnvKeys,
  options?: CreatorOptions<TEnvKeys, TOptions>
): EnvForOptions<TEnvKeys, TOptions>;
```

Use this from `@tmrp/env/deno`.

### `createRecordEnv(envKeys, record, options?)`

Reads variables from an explicit object and validates them.

```ts
function createRecordEnv<
  const TEnvKeys extends Record<string, StandardSchemaV1>,
  const TOptions extends Options | undefined = Record<never, never>,
>(
  envKeys: TEnvKeys,
  record: Record<string, unknown>,
  options?: CreatorOptions<TEnvKeys, TOptions>
): EnvForOptions<TEnvKeys, TOptions>;
```

Use this from `@tmrp/env/record`.

### Platform Record Creators

These entry points all use the same explicit-record validation model, but expose
runtime-specific names for clearer application code:

| Entry point             | Function                                                |
| ----------------------- | ------------------------------------------------------- |
| `@tmrp/env/cloudflare`  | `createCloudflareEnv(envKeys, bindings, options?)`      |
| `@tmrp/env/vercel-edge` | `createVercelEdgeEnv(envKeys, env, options?)`           |
| `@tmrp/env/netlify`     | `createNetlifyEnv(envKeys, env, options?)`              |
| `@tmrp/env/browser`     | `createBrowserEnv(envKeys, env, options?)`              |
| `@tmrp/env/import-meta` | `createImportMetaEnv(envKeys, importMetaEnv, options?)` |

All creators accept the same `Options` object. Set `errorMode: "all"` to collect
schema validation issues in an `EnvValidationError`. Set `skipValidation: true`
to return raw values and `undefined` for unavailable variables instead of
throwing.

## Development

This repository uses pnpm and TypeScript.

### Requirements

- Node.js 26.x (current LTS)
- pnpm

The repository includes `.nvmrc` and `.npmrc` files for local Node version
alignment.

### Install Dependencies

```sh
pnpm install
```

### Typecheck

```sh
pnpm typecheck
```

### Lint

```sh
pnpm lint
```

### Test

```sh
pnpm test
pnpm test:coverage
```

Coverage thresholds are 100% for statements, branches, functions, and lines.

### Build

```sh
pnpm build
```

### Releasing

This package uses [Changesets](https://github.com/changesets/changesets).
Versioning and npm publishing are automated — include a changeset with your PR
(`pnpm changeset`) and the release flow handles the rest. See
[CONTRIBUTING.md](CONTRIBUTING.md) for the full workflow.

## Project Structure

```txt
src/
  create-env.ts                         Default runtime-aware environment creator
  index.ts                              Default public export
  presets.ts                            Schemas for the variables of hosting platforms
  lib/                                  Shared read and parse logic, types, and runtime reader
  runtime/
    browser/                            Browser config entry point
    bun/                                Bun-specific entry point and reader
    cloudflare/                         Cloudflare bindings entry point
    deno/                               Deno-specific entry point and reader
    import-meta/                        import.meta.env entry point
    netlify/                            Netlify env object entry point
    next/                               Next.js entry point
    node/                               Node-specific entry point and reader
    record/                             Generic record/object entry point
    vercel/                             Vercel Edge env object entry point
```

## Notes And Limitations

- Empty strings count as missing by default. Other string values are passed to
  the schema as-is; surrounding whitespace is not trimmed.
- Reads and validation are synchronous. Asynchronous schemas throw.
- The package validates configuration at creation time, not lazily.
- Runtime global values are usually strings; explicit records can also pass
  non-string values to the schema.
- Missing environment variables are passed to the schema as `undefined`,
  allowing optional and defaulted schemas to handle them.
- Browser and build-tool entry points validate values you explicitly pass to
  them. The default reader can also use the documented global records when your
  application intentionally exposes them.

## License

[MIT](./LICENSE)
