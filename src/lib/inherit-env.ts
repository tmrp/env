import type { EnvKeys, EnvRecord } from "./types.js";

/**
 * Adds the variables of other env objects to `env`. Later ones override earlier
 * ones, and nothing overrides the variables in `envKeys`.
 *
 * Copies property descriptors, because reading a server-only variable throws on
 * the client.
 */
export function inheritEnv(
  env: object,
  envKeys: EnvKeys,
  envs: readonly EnvRecord[]
) {
  const inherited = envs
    .flatMap((other) => Object.entries(Object.getOwnPropertyDescriptors(other)))
    .filter(([key]) => !Object.hasOwn(envKeys, key));

  for (const [key, { value }] of inherited) {
    if (isSchema(value)) {
      throw new Error(
        `"extends" takes env objects, but "${key}" is a schema. Spread schemas and presets into the first argument instead`
      );
    }
  }

  Object.defineProperties(env, Object.fromEntries(inherited));
}

function isSchema(value: unknown) {
  return Object(value) === value && "~standard" in (value as object);
}
