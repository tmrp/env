import type { StandardIssue, StandardSchemaV1 } from "./standard-schema.js";

type Failure = {
  /** The validator's own error, when it has one. */
  error?: Error;
  issues: readonly StandardIssue[];
};

type Success = { issues?: undefined; value: unknown };

type ZodSchema = StandardSchemaV1 & {
  safeParse: (
    value: unknown
  ) =>
    | { data: unknown; success: true }
    | { error: Error & Failure; success: false };
};

/** Validates a value synchronously. Exceptions thrown by the schema propagate. */
export function validate(
  schema: StandardSchemaV1,
  value: unknown
): Failure | Success {
  if (isZodSchema(schema)) {
    const result = schema.safeParse(value);

    return result.success
      ? { value: result.data }
      : { error: result.error, issues: result.error.issues };
  }

  const result = schema["~standard"].validate(value);

  if (result instanceof Promise) {
    // The error below replaces the outcome, so a rejection must not escape.
    result.catch(() => undefined);

    throw new Error("Schemas must validate synchronously");
  }

  return result;
}

/**
 * Zod's Standard Schema method validates again asynchronously when a callback
 * throws, which hides the exception. `safeParse` lets it through.
 */
function isZodSchema(schema: StandardSchemaV1): schema is ZodSchema {
  return schema["~standard"].vendor === "zod" && "safeParse" in schema;
}
