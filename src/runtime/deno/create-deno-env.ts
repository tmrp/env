import type { BaseOptions, CreatorOptions, EnvKeys } from "../../lib/types.js";

import { buildEnv } from "../../lib/build-env.js";
import { readDenoEnv } from "./lib/read-deno-env.js";

/**
 * Creates a typed environment object from Deno's `Deno.env.get`.
 *
 * Use this entry point when your application is expected to run in Deno. Deno
 * requires env access permission, such as `--allow-env`.
 *
 * @example
 * ```ts
 * import { createDenoEnv } from "@tmrp/env/deno";
 * import * as z from "zod";
 *
 * const env = createDenoEnv({
 *   API_TOKEN: z.string().min(1),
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
export function createDenoEnv<
  const TEnvKeys extends EnvKeys,
  const TOptions extends BaseOptions<TEnvKeys> = Record<never, never>,
>(envKeys: TEnvKeys, options?: CreatorOptions<TEnvKeys, TOptions>) {
  return buildEnv(envKeys, readDenoEnv, options);
}
