import type {
  CreatorOptions,
  ElementOf,
  EnvForOptions,
  EnvKey,
  EnvKeys,
  Options,
  OptionValue,
} from "../../lib/types.js";

import { buildEnv } from "../../lib/build-env.js";
import { readNodeEnv } from "../node/lib/read-node-env.js";
import { readRecordEnv } from "../record/lib/read-record-env.js";

const CLIENT_PREFIX = "NEXT_PUBLIC_";

/** A value for every variable that client code can read, and for no others. */
type ClientValues<
  TEnvKeys extends EnvKeys,
  TOptions extends NextOptions<EnvKey<TEnvKeys>>,
> = Record<
  Extract<
    keyof TEnvKeys,
    | `${typeof CLIENT_PREFIX}${string}`
    | ElementOf<OptionValue<TOptions, "shared">>
  >,
  unknown
>;

type NextOptions<TKey extends string> = Omit<Options<TKey>, "clientPrefix"> & {
  /** Always `NEXT_PUBLIC_` in Next.js. */
  clientPrefix?: never;
};

/** Drops `clientPrefix` first, as `never` would turn the whole type into it. */
type WithClientPrefix<TOptions> = Omit<TOptions, "clientPrefix"> & {
  clientPrefix: typeof CLIENT_PREFIX;
};

/**
 * Creates a typed environment object for Next.js server and client code.
 *
 * Next.js only puts a variable in the client bundle when it finds a literal
 * reference to it, such as `process.env.NEXT_PUBLIC_API_URL`. List those
 * references in `clientEnv`. TypeScript reports variables that are missing from
 * the list. All other variables are read from `process.env` on the server.
 *
 * @example
 * ```ts
 * import { createNextEnv } from "@tmrp/env/next";
 * import * as z from "zod";
 *
 * export const env = createNextEnv(
 *   {
 *     DATABASE_URL: z.url(),
 *     NEXT_PUBLIC_API_URL: z.url(),
 *   },
 *   { NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL }
 * );
 * ```
 *
 * @param envKeys Environment variable names mapped to schemas from Zod or any
 *   other Standard Schema validator.
 * @param clientEnv A `process.env` reference for each `NEXT_PUBLIC_` variable
 *   and each variable in `options.shared`.
 * @param options Parsing options. Set `shared` to let client code read variables
 *   without the `NEXT_PUBLIC_` prefix, such as `NODE_ENV`.
 * @returns A strongly typed object inferred from `envKeys`. Reading a
 *   server-only variable on the client throws.
 * @throws When a schema or cross-variable rule fails, unless validation is skipped.
 */
export function createNextEnv<
  const TEnvKeys extends EnvKeys,
  const TOptions extends NextOptions<EnvKey<TEnvKeys>> = Record<never, never>,
>(
  envKeys: TEnvKeys,
  clientEnv: ClientValues<TEnvKeys, TOptions>,
  options?: CreatorOptions<
    TEnvKeys,
    TOptions,
    EnvForOptions<TEnvKeys, WithClientPrefix<TOptions>>
  >
): EnvForOptions<TEnvKeys, WithClientPrefix<TOptions>> {
  return buildEnv<TEnvKeys, WithClientPrefix<TOptions>>(
    envKeys,
    (key) =>
      Object.hasOwn(clientEnv, key)
        ? readRecordEnv(key, clientEnv)
        : readNodeEnv(key),
    { ...options, clientPrefix: CLIENT_PREFIX } as CreatorOptions<
      TEnvKeys,
      WithClientPrefix<TOptions>
    >
  );
}
