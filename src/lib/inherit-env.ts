import type { EnvKeys, EnvRecord } from "./types.js";

// Keep redaction settings out of the env object's own keys and values.
const sensitiveByEnv = new WeakMap<object, ReadonlySet<string>>();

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
  envs: readonly EnvRecord[],
  sensitive?: Set<string>
) {
  const inherited = new Map<string, PropertyDescriptor>();
  for (const other of envs) {
    const otherSensitive = sensitiveByEnv.get(other);
    for (const [key, descriptor] of Object.entries(
      Object.getOwnPropertyDescriptors(other)
    )) {
      if (Object.hasOwn(envKeys, key)) continue;
      if (isSchema(descriptor.value)) {
        throw new Error(
          `"extends" takes env objects, but "${key}" is a schema. Spread schemas and presets into the first argument instead`
        );
      }

      inherited.set(key, descriptor);
      if (otherSensitive?.has(key)) {
        (sensitive ??= new Set()).add(key);
      } else {
        sensitive?.delete(key);
      }
    }
  }

  Object.defineProperties(env, Object.fromEntries(inherited));
  if (sensitive?.size) sensitiveByEnv.set(env, sensitive);
  return sensitive;
}

function isSchema(value: unknown) {
  return Object(value) === value && "~standard" in (value as object);
}
