import type { ZodType } from "zod";

import type { EnvValidationIssue } from "./env-validation-error.js";
import type { EnvForOptions, EnvKeys, Options } from "./types.js";

import { EnvValidationError } from "./env-validation-error.js";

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

    const value = readValue(key, readRuntimeEnv);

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
  schema: ZodType,
  value: unknown,
  errorMode: Options["errorMode"],
  issues: EnvValidationIssue[]
) {
  try {
    if (errorMode !== "all") {
      return schema.parse(value);
    }

    const result = schema.safeParse(value);

    if (result.success) {
      return result.data;
    }

    issues.push(
      ...result.error.issues.map(({ code, message, path }) => ({
        key,
        code,
        path,
        message,
      }))
    );

    return undefined;
  } catch (error) {
    throw new Error(
      value === undefined
        ? `Environment variable "${key}" is not defined`
        : `Environment variable "${key}" failed validation: ${error}`,
      { cause: error }
    );
  }
}
