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
  const sensitiveKeys =
    options?.sensitive && new Set<string>(options.sensitive);
  const issues: EnvValidationIssue[] | undefined =
    options?.errorMode === "all" ? [] : undefined;

  const entries = readableKeys.map(([key, schema]) => {
    const sensitive = sensitiveKeys?.has(key) ?? false;
    const rawValue = readValue(key, readRuntimeEnv, sensitive);
    const value =
      rawValue === "" && (options?.emptyStringAsUndefined ?? true)
        ? undefined
        : rawValue;

    return [
      key,
      options?.skipValidation
        ? value
        : parseValue(key, schema, value, sensitive, issues),
    ] as const;
  });

  if (issues?.length) {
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

function readValue(
  key: string,
  readRuntimeEnv: (key: string) => unknown,
  sensitive: boolean
) {
  try {
    return readRuntimeEnv(key);
  } catch (error) {
    const message = `Environment variable "${key}" failed to read`;

    throw sensitive
      ? new Error(message)
      : new Error(`${message}: ${error}`, { cause: error });
  }
}

/** Collects validation failures when given an issue list. Otherwise throws. */
function parseValue(
  key: string,
  schema: StandardSchemaV1,
  value: unknown,
  sensitive: boolean,
  issues?: EnvValidationIssue[]
) {
  let result;

  try {
    result = validate(schema, value);

    if (!result.issues) {
      return result.value;
    }
  } catch (error) {
    throw createParseError(
      key,
      value,
      sensitive ? undefined : { cause: error }
    );
  }

  // Even the validator's issue paths and codes can contain input values.
  if (sensitive) {
    if (!issues) {
      throw createParseError(key, value);
    }

    issues.push({ key, path: [], message: "Failed validation" });

    return undefined;
  }

  const valueIssues = result.issues.map((issue) =>
    toEnvValidationIssue(key, issue)
  );

  if (issues) {
    issues.push(...valueIssues);

    return undefined;
  }

  if (result.error) {
    throw createParseError(key, value, { cause: result.error });
  }

  throw createParseError(key, value, {
    cause: new EnvValidationError(valueIssues),
    reason: valueIssues.map(describeIssue).join("; "),
  });
}

function createParseError(
  key: string,
  value: unknown,
  details?: { cause: unknown; reason?: string }
) {
  const suffix = details ? `: ${details.reason ?? String(details.cause)}` : "";

  return new Error(
    value === undefined
      ? `Environment variable "${key}" is not defined`
      : `Environment variable "${key}" failed validation${suffix}`,
    details
  );
}

function describeIssue({ message, path }: EnvValidationIssue) {
  return path.length > 0
    ? `${path.map(String).join(".")}: ${message}`
    : message;
}
