import type { EnvKey, EnvKeys, EnvRecord, Options } from "../../lib/types.js";

import { createRecordEnv } from "../record/create-record-env.js";

/**
 * Creates a typed environment object from Cloudflare Worker bindings.
 *
 * Cloudflare passes bindings to handlers instead of exposing them as normal
 * process environment variables. Pass the handler's bindings object as the
 * second argument.
 *
 * @example
 * ```ts
 * import { createCloudflareEnv } from "@tmrp/env/cloudflare";
 * import * as z from "zod";
 *
 * export default {
 *   fetch(request: Request, bindings: Record<string, unknown>) {
 *     const env = createCloudflareEnv(
 *       { API_TOKEN: z.string().min(1) },
 *       bindings
 *     );
 *
 *     return new Response(env.API_TOKEN);
 *   },
 * };
 * ```
 *
 * @param envKeys Binding names mapped to schemas from Zod or any
 *   other Standard Schema validator.
 * @param bindings Cloudflare Worker bindings object.
 * @param options Parsing options. Set `skipValidation` to return raw values and
 *   `undefined` for unavailable bindings instead of throwing, such as during CI
 *   or build steps where runtime env vars are not present.
 * @returns A strongly typed object inferred from `envKeys`.
 * @throws When a configured binding does not satisfy its schema, unless
 *   `options.skipValidation` is enabled.
 */
export function createCloudflareEnv<
  const TEnvKeys extends EnvKeys,
  const TOptions extends Options<EnvKey<TEnvKeys>> | undefined = undefined,
>(envKeys: TEnvKeys, bindings: EnvRecord, options?: TOptions) {
  return createRecordEnv(envKeys, bindings, options);
}
