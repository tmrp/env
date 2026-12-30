import type { BaseOptions, CreatorOptions, EnvKeys } from "./lib/types.js";

import { buildEnv } from "./lib/build-env.js";
import { readRuntimeEnv } from "./lib/read-runtime-env.js";

/**
 * Creates a typed environment object from the currently available runtime.
 *
 * Use this entry point when your code can run across multiple supported
 * runtimes, or when you do not want to bind the call site to a runtime-specific
 * reader. The default reader detects supported globals such as Bun, Node, Deno,
 * Vercel Edge, Netlify, Cloudflare-style global bindings, import-meta global
 * shims, and browser config globals.
 *
 * For runtimes that pass env values directly to handlers, prefer the explicit
 * record-based runtime helpers when possible.
 *
 * @example
 * ```ts
 * import { createEnv } from "@tmrp/env";
 * import * as z from "zod";
 *
 * const env = createEnv({
 *   API_URL: z.url(),
 *   NODE_ENV: z.enum(["development", "test", "production"]),
 *   PORT: z.coerce.number().int().positive(),
 * });
 * ```
 *
 * @param envKeys Environment variable names mapped to schemas from Zod or any
 *   other Standard Schema validator.
 * @param options Parsing options. Set `skipValidation` to return raw values and
 *   `undefined` for unavailable variables instead of throwing, such as during CI
 *   or build steps where runtime env vars are not present.
 * @returns A strongly typed object inferred from `envKeys`.
 * @throws When a schema or cross-variable rule fails, unless validation is skipped.
 */
export function createEnv<
  const TEnvKeys extends EnvKeys,
  const TOptions extends BaseOptions<TEnvKeys> = Record<never, never>,
>(envKeys: TEnvKeys, options?: CreatorOptions<TEnvKeys, TOptions>) {
  return buildEnv(envKeys, readRuntimeEnv, options);
}
