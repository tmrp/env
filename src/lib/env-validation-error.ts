import type { StandardIssue } from "./standard-schema.js";

/** A validation issue for one environment variable, without its input value. */
export type EnvValidationIssue = {
  /** The validator's code for the issue. Not every validator has one. */
  code?: string | undefined;
  key: string;
  message: string;
  /** The path within the variable's value; the variable name is in `key`. */
  path: readonly PropertyKey[];
};

/** All schema or refinement issues collected with `errorMode: "all"`. */
export class EnvValidationError extends Error {
  readonly issues: readonly EnvValidationIssue[];

  constructor(issues: readonly EnvValidationIssue[]) {
    super(
      [
        "Invalid environment configuration:",
        ...issues.map((issue) => {
          const location = [issue.key, ...issue.path].map(String).join(".");

          return `  ${location} — ${issue.message}`;
        }),
      ].join("\n")
    );
    this.name = "EnvValidationError";
    this.issues = issues;
  }
}

/** Keeps only known fields, because validators can attach the raw input. */
export function toEnvValidationIssue(
  key: string,
  issue: StandardIssue
): EnvValidationIssue {
  return {
    key,
    code:
      "code" in issue && typeof issue.code === "string"
        ? issue.code
        : undefined,
    path: Array.from(issue.path ?? [], (segment) =>
      typeof segment === "object" ? segment.key : segment
    ),
    message: issue.message,
  };
}

export function redactedIssue(key: string): EnvValidationIssue {
  return { key, path: [], message: "Failed validation" };
}

export function createParseError(
  key: string,
  missing: boolean,
  details?: { cause: unknown; reason?: string }
) {
  const suffix = details ? `: ${details.reason ?? String(details.cause)}` : "";

  return new Error(
    missing
      ? `Environment variable "${key}" is not defined`
      : `Environment variable "${key}" failed validation${suffix}`,
    details
  );
}
