import type {
  BaseOptions,
  CreatorOptions,
  EnvKeys,
  EnvRecord,
} from "../../lib/types.js";

import { createRecordEnv } from "../record/create-record-env.js";

/**
 * Creates a typed environment object from an explicit browser config object.
 *
 * Use this for client-side configuration that has already been made available
 * to browser code, such as `globalThis.__APP_CONFIG__`. Only pass values that
 * are safe to expose publicly.
 *
 * @example
 * ```ts
 * import { createBrowserEnv } from "@tmrp/env/browser";
 * import * as z from "zod";
 *
 * const env = createBrowserEnv(
 *   { PUBLIC_API_URL: z.url() },
 *   globalThis.__APP_CONFIG__ as Record<string, unknown>
 * );
 * ```
 *
 * @param envKeys Environment variable names mapped to schemas from Zod or any
 *   other Standard Schema validator.
 * @param env Browser config object to read values from.
 * @param options Parsing options. Set `skipValidation` to return raw values and
 *   `undefined` for unavailable values instead of throwing, such as during CI or
 *   build steps where runtime env vars are not present.
 * @returns A strongly typed object inferred from `envKeys`.
 * @throws When a schema or cross-variable rule fails, unless validation is skipped.
 */
export function createBrowserEnv<
  const TEnvKeys extends EnvKeys,
  const TOptions extends BaseOptions<TEnvKeys> = Record<never, never>,
>(
  envKeys: TEnvKeys,
  env: EnvRecord,
  options?: CreatorOptions<TEnvKeys, TOptions>
) {
  return createRecordEnv(envKeys, env, options);
}
