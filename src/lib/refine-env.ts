import type { EnvValidationIssue } from "./env-validation-error.js";
import type { Refinement } from "./types.js";

import {
  createParseError,
  EnvValidationError,
  redactedIssue,
} from "./env-validation-error.js";

/** Only run after every schema has produced a value and inheritance is complete. */
export function refineEnv<TEnv>(
  env: TEnv,
  refine: Refinement<TEnv>,
  sensitive: ReadonlySet<string> | undefined,
  issues?: EnvValidationIssue[]
) {
  let firstError: Error | undefined;

  function addIssue(key: string, message: string) {
    const descriptor = Object.getOwnPropertyDescriptor(env, key);
    if (!descriptor) {
      throw new TypeError("addIssue expects an environment variable name");
    }

    // Server-only variables have a non-enumerable getter on the client.
    if (!descriptor.enumerable) return;

    const redact = sensitive?.has(key);
    if (redact && issues?.some((issue) => issue.key === key)) return;

    const issue = redact
      ? redactedIssue(key)
      : { key, path: [], code: "custom", message };

    if (issues) {
      issues.push(issue);
      return;
    }

    firstError ??= createParseError(
      key,
      false,
      redact
        ? undefined
        : { cause: new EnvValidationError([issue]), reason: message }
    );
    throw firstError;
  }

  let result: unknown;

  try {
    result = refine(env, addIssue);
  } catch (error) {
    // An exception from the callback itself could contain any variable's value.
    if (!firstError) {
      if (!sensitive?.size) throw error;
      firstError = new Error("Environment refinement failed");
    }
  }

  if (result instanceof Promise) {
    result.catch(() => undefined);
    throw new Error("refine must run synchronously");
  }

  if (firstError) throw firstError;
  if (issues?.length) throw new EnvValidationError(issues);
}
