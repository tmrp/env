import type { EnvKey, EnvKeys, Options } from "../../lib/types.js";

import { buildEnv } from "../../lib/build-env.js";
import { readBunEnv } from "./lib/read-bun-env.js";

/**
 * Creates a typed environment object from Bun's `Bun.env`.
 *
 * Use this entry point when your application is expected to run in Bun and you
 * want runtime selection to be explicit.
 *
 * @example
 * ```ts
 * import { createBunEnv } from "@tmrp/env/bun";
 * import * as z from "zod";
 *
 * const env = createBunEnv({
 *   DATABASE_URL: z.url(),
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
 * @throws When a configured variable does not satisfy its schema, unless
 *   `options.skipValidation` is enabled.
 */
export function createBunEnv<
  const TEnvKeys extends EnvKeys,
  const TOptions extends Options<EnvKey<TEnvKeys>> | undefined = undefined,
>(envKeys: TEnvKeys, options?: TOptions) {
  return buildEnv(envKeys, (env) => readBunEnv(env), options);
}
