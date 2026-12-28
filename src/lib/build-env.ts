import type { EnvValidationIssue } from "./env-validation-error.js";
import type { StandardSchemaV1 } from "./standard-schema.js";
import type { EnvForOptions, EnvKeys, Options } from "./types.js";

import {
  EnvValidationError,
  toEnvValidationIssue,
} from "./env-validation-error.js";
import { validate } from "./validate.js";

/**
 * Reads and parses every configured variable with a runtime-specific reader.
 * All public creators go through this function.
 */
export function buildEnv<
  const TEnvKeys extends EnvKeys,
  const TOptions extends Options | undefined = undefined,
>(
  envKeys: TEnvKeys,
  readRuntimeEnv: (key: string) => unknown,
  options?: TOptions
) {
  const isServer = options?.isServer ?? !("window" in globalThis);
  const clientPrefix = options?.clientPrefix;
  const issues: EnvValidationIssue[] = [];

  const entries = Object.entries(envKeys).map(([key, schema]) => {
    if (
      !isServer &&
      clientPrefix !== undefined &&
      !key.startsWith(clientPrefix)
    ) {
      return [key, undefined] as const;
    }

    const rawValue = readValue(key, readRuntimeEnv);
    const value =
      options?.emptyStringAsUndefined && rawValue === "" ? undefined : rawValue;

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

  return Object.fromEntries(entries) as EnvForOptions<TEnvKeys, TOptions>;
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
