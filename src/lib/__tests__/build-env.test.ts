import { describe, expect, it } from "vitest";
import z, { ZodError } from "zod";

import { buildEnv } from "../build-env.js";

function thrownError(run: () => unknown): Error {
  try {
    run();
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }
  }

  throw new Error("Expected an Error");
}

describe("buildEnv", () => {
  it("creates env objects with custom runtime readers", () => {
    expect(
      buildEnv({ NAME: z.string() }, (key) => ` ${key.toLowerCase()} `)
    ).toEqual({ NAME: " name " });
  });

  it("lets schemas handle values missing from the runtime", () => {
    expect(
      buildEnv(
        {
          OPTIONAL: z.string().optional(),
          WITH_DEFAULT: z.string().default("fallback"),
        },
        () => undefined
      )
    ).toEqual({ OPTIONAL: undefined, WITH_DEFAULT: "fallback" });
  });

  it("passes null to schemas unchanged", () => {
    expect(buildEnv({ NAME: z.string().nullable() }, () => null)).toEqual({
      NAME: null,
    });
  });

  it("returns raw values when validation is skipped", () => {
    expect(
      buildEnv({ PORT: z.coerce.number() }, () => "not-a-number", {
        skipValidation: true,
      })
    ).toEqual({ PORT: "not-a-number" });
  });

  it("wraps parse failures and keeps the Zod error as the cause", () => {
    const error = thrownError(() => buildEnv({ PORT: z.number() }, () => "42"));

    expect(error.message).toMatch(
      /^Environment variable "PORT" failed validation: /
    );
    expect(error.cause).toBeInstanceOf(ZodError);
  });

  it("reports missing required values as not defined", () => {
    const error = thrownError(() =>
      buildEnv({ REQUIRED: z.string() }, () => undefined)
    );

    expect(error.message).toBe(
      'Environment variable "REQUIRED" is not defined'
    );
    expect(error.cause).toBeInstanceOf(ZodError);
  });

  it("wraps errors thrown while reading and keeps them as the cause", () => {
    const cause = new Error("PermissionDenied");
    const error = thrownError(() =>
      buildEnv({ NAME: z.string() }, () => {
        throw cause;
      })
    );

    expect(error.message).toBe(
      'Environment variable "NAME" failed to read: Error: PermissionDenied'
    );
    expect(error.cause).toBe(cause);
  });
});
