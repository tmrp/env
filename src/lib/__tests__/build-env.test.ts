import { describe, expect, it } from "vitest";
import z, { ZodError } from "zod";

import { buildEnv } from "../build-env.js";
import { EnvValidationError } from "../env-validation-error.js";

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

  describe("emptyStringAsUndefined", () => {
    const read = (record: Record<string, unknown>) => (key: string) =>
      record[key];

    it("passes empty strings to schemas by default", () => {
      expect(
        buildEnv(
          { PORT: z.coerce.number(), HOST: z.string().default("localhost") },
          () => ""
        )
      ).toEqual({ PORT: 0, HOST: "" });
    });

    it("lets schemas handle empty strings as missing values", () => {
      expect(
        buildEnv(
          {
            HOST: z.string().default("localhost"),
            PORT: z.coerce.number().default(3000),
            TOKEN: z.string().optional(),
          },
          () => "",
          { emptyStringAsUndefined: true }
        )
      ).toEqual({ HOST: "localhost", PORT: 3000, TOKEN: undefined });
    });

    it("reports required empty values as not defined", () => {
      const schemas = { NAME: z.string(), PORT: z.coerce.number() };

      expect(() =>
        buildEnv({ PORT: z.coerce.number() }, () => "", {
          emptyStringAsUndefined: true,
        })
      ).toThrow('Environment variable "PORT" is not defined');

      const error = thrownError(() =>
        buildEnv(schemas, () => "", {
          emptyStringAsUndefined: true,
          errorMode: "all",
        })
      );

      expect(error).toBeInstanceOf(EnvValidationError);
      expect(
        (error as EnvValidationError).issues.map((issue) => issue.key)
      ).toEqual(["NAME", "PORT"]);
    });

    it("keeps whitespace and other falsy values", () => {
      const values = { SPACE: " ", ZERO: 0, OFF: false, NULL: null };

      expect(
        buildEnv(
          {
            SPACE: z.string(),
            ZERO: z.number(),
            OFF: z.boolean(),
            NULL: z.null(),
          },
          read(values),
          { emptyStringAsUndefined: true }
        )
      ).toEqual(values);
    });

    it("applies when validation is skipped", () => {
      expect(
        buildEnv({ PORT: z.coerce.number() }, () => "", {
          emptyStringAsUndefined: true,
          skipValidation: true,
        })
      ).toEqual({ PORT: undefined });
    });
  });
});
