import type { EnvValidationIssue } from "./env-validation-error.js";
import type { StandardSchemaV1 } from "./standard-schema.js";
import type { EnvForOptions, EnvKey, EnvKeys, Options } from "./types.js";

import {
  EnvValidationError,
  toEnvValidationIssue,
} from "./env-validation-error.js";
import { inheritEnv } from "./inherit-env.js";
import { validate } from "./validate.js";

/**
 * Reads and parses every configured variable with a runtime-specific reader.
 * All public creators go through this function.
 */
export function buildEnv<
  const TEnvKeys extends EnvKeys,
  const TOptions extends Options<EnvKey<TEnvKeys>> | undefined = undefined,
>(
  envKeys: TEnvKeys,
  readRuntimeEnv: (key: string) => unknown,
  options?: TOptions
) {
  const isReadable = createAccessCheck(options);
  const readableKeys = Object.entries(envKeys).filter(([key]) =>
    isReadable(key)
  );
  const issues: EnvValidationIssue[] = [];

  const entries = readableKeys.map(([key, schema]) => {
    const rawValue = readValue(key, readRuntimeEnv);
    const value =
      rawValue === "" && (options?.emptyStringAsUndefined ?? true)
        ? undefined
        : rawValue;

    return [
      key,
      options?.skipValidation
        ? value
        : parseValue(key, schema, value, options?.errorMode, issues),
    ] as const;
  });

  if (issues.length > 0) {
    throw new EnvValidationError(issues);
  }

  const env = Object.fromEntries(entries);

  if (!options?.skipValidation) {
    for (const key of Object.keys(envKeys)) {
      if (!isReadable(key)) {
        throwOnRead(env, key);
      }
    }
  }

  inheritEnv(env, envKeys, options?.extends ?? []);

  return env as EnvForOptions<TEnvKeys, TOptions>;
}

/** Decides which variables this side can read. The server can read them all. */
function createAccessCheck(options: Options | undefined) {
  const { clientPrefix, shared } = options ?? {};
  const isServer = options?.isServer ?? !("window" in globalThis);

  if (isServer || (clientPrefix === undefined && shared === undefined)) {
    return () => true;
  }

  const prefixes =
    typeof clientPrefix === "string" ? [clientPrefix] : (clientPrefix ?? []);

  return (key: string) =>
    prefixes.some((prefix) => key.startsWith(prefix)) ||
    (shared?.includes(key) ?? false);
}

/** Not enumerable, so that copying or printing `env` does not throw. */
function throwOnRead(env: object, key: string) {
  Object.defineProperty(env, key, {
    get() {
      throw new Error(
        `Environment variable "${key}" is only available on the server`
      );
    },
  });
}

function readValue(key: string, readRuntimeEnv: (key: string) => unknown) {
  try {
    return readRuntimeEnv(key);
  } catch (error) {
    throw new Error(`Environment variable "${key}" failed to read: ${error}`, {
      cause: error,
    });
  }
}

/** Adds to `issues` when `errorMode` is `"all"`; otherwise throws. */
function parseValue(
  key: string,
  schema: StandardSchemaV1,
  value: unknown,
  errorMode: Options["errorMode"],
  issues: EnvValidationIssue[]
) {
  const result = validateValue(key, schema, value);

  if (!result.issues) {
    return result.value;
  }

  const valueIssues = result.issues.map((issue) =>
    toEnvValidationIssue(key, issue)
  );

  if (errorMode === "all") {
    issues.push(...valueIssues);

    return undefined;
  }

  throw result.error
    ? createParseError(key, value, String(result.error), result.error)
    : createParseError(
        key,
        value,
        valueIssues.map(describeIssue).join("; "),
        new EnvValidationError(valueIssues)
      );
}

function validateValue(key: string, schema: StandardSchemaV1, value: unknown) {
  try {
    return validate(schema, value);
  } catch (error) {
    throw createParseError(key, value, String(error), error);
  }
}

function createParseError(
  key: string,
  value: unknown,
  reason: string,
  cause: unknown
) {
  return new Error(
    value === undefined
      ? `Environment variable "${key}" is not defined`
      : `Environment variable "${key}" failed validation: ${reason}`,
    { cause }
  );
}

function describeIssue({ message, path }: EnvValidationIssue) {
  return path.length > 0
    ? `${path.map(String).join(".")}: ${message}`
    : message;
}
