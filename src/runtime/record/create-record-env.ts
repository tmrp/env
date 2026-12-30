import type {
  BaseOptions,
  CreatorOptions,
  EnvKeys,
  EnvRecord,
} from "../../lib/types.js";

import { buildEnv } from "../../lib/build-env.js";
import { readRecordEnv } from "./lib/read-record-env.js";

/**
 * Creates a typed environment object from any explicit object.
 *
 * Use this when environment values are passed to your code rather than exposed
 * through a runtime global. Empty strings count as missing. Other values are
 * passed to the schema as-is: string values keep their surrounding whitespace,
 * and non-string values are passed directly.
 *
 * @example
 * ```ts
 * import { createRecordEnv } from "@tmrp/env/record";
 * import * as z from "zod";
 *
 * const env = createRecordEnv(
 *   {
 *     API_URL: z.url(),
 *     FEATURE_ENABLED: z.stringbool(),
 *   },
 *   runtimeEnv
 * );
 * ```
 *
 * @param envKeys Environment variable names mapped to schemas from Zod or any
 *   other Standard Schema validator.
 * @param record Object to read values from.
 * @param options Parsing options. Set `skipValidation` to return raw values and
 *   `undefined` for unavailable values instead of throwing, such as during CI or
 *   build steps where runtime env vars are not present.
 * @returns A strongly typed object inferred from `envKeys`.
 * @throws When a schema or cross-variable rule fails, unless validation is skipped.
 */
export function createRecordEnv<
  const TEnvKeys extends EnvKeys,
  const TOptions extends BaseOptions<TEnvKeys> = Record<never, never>,
>(
  envKeys: TEnvKeys,
  record: EnvRecord,
  options?: CreatorOptions<TEnvKeys, TOptions>
) {
  return buildEnv(envKeys, (key) => readRecordEnv(key, record), options);
}
