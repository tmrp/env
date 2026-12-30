import { type } from "arktype";
import * as v from "valibot";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import * as z from "zod";
import * as zm from "zod/mini";
import * as z3 from "zod/v3";

import { createEnv, EnvValidationError } from "../index.js";
import { createRecordEnv } from "../runtime/record/create-record-env.js";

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

const throwBoom = () => {
  throw new TypeError("boom");
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Standard Schema validators", () => {
  it.each([
    [
      "Valibot",
      {
        NAME: v.string(),
        PORT: v.pipe(v.string(), v.transform(Number), v.number()),
        MISSING: v.optional(v.string(), "fallback"),
      },
    ],
    [
      "ArkType",
      {
        NAME: type("string"),
        PORT: type("string.integer.parse"),
        MISSING: type("string | undefined").pipe(
          (value) => value ?? "fallback"
        ),
      },
    ],
    [
      "Zod 3",
      {
        NAME: z3.string(),
        PORT: z3.coerce.number(),
        MISSING: z3.string().default("fallback"),
      },
    ],
    [
      "Zod Mini",
      {
        NAME: zm.string(),
        PORT: zm.coerce.number(),
        MISSING: zm._default(zm.string(), "fallback"),
      },
    ],
  ])("parses values with %s", (_name, schemas) => {
    expect(createRecordEnv(schemas, { NAME: " api ", PORT: "3000" })).toEqual({
      NAME: " api ",
      PORT: 3000,
      MISSING: "fallback",
    });
  });

  it("infers outputs from every validator, also when they are mixed", () => {
    vi.stubEnv("ZOD", "1");
    vi.stubEnv("VALIBOT", "2");
    vi.stubEnv("ARKTYPE", "3");

    const env = createEnv({
      ZOD: z.coerce.number(),
      VALIBOT: v.pipe(v.string(), v.transform(Number)),
      ARKTYPE: type("string.integer.parse"),
    });

    expect(env).toEqual({ ZOD: 1, VALIBOT: 2, ARKTYPE: 3 });
    expectTypeOf(env.ZOD).toEqualTypeOf<number>();
    expectTypeOf(env.VALIBOT).toEqualTypeOf<number>();
    expectTypeOf(env.ARKTYPE).toEqualTypeOf<number>();
  });

  it("collects issues with plain paths and the code when there is one", () => {
    const error = thrownError(() =>
      createRecordEnv(
        {
          VALIBOT: v.object({ ports: v.array(v.number("Expected a number")) }),
          ARKTYPE: type({ ports: "number[]" }),
          ZOD: z.number({ error: "Expected a number" }),
        },
        { VALIBOT: { ports: ["x"] }, ARKTYPE: { ports: ["x"] }, ZOD: "x" },
        { errorMode: "all" }
      )
    );

    expect(error).toBeInstanceOf(EnvValidationError);
    expect((error as EnvValidationError).issues).toEqual([
      {
        key: "VALIBOT",
        code: undefined,
        path: ["ports", 0],
        message: "Expected a number",
      },
      {
        key: "ARKTYPE",
        code: "domain",
        path: ["ports", 0],
        message: expect.stringContaining("must be a number") as string,
      },
      {
        key: "ZOD",
        code: "invalid_type",
        path: [],
        message: "Expected a number",
      },
    ]);
  });

  it("does not attach the raw input that Valibot adds to issues", () => {
    const error = thrownError(() =>
      createRecordEnv(
        { TOKEN: v.object({ id: v.number("Expected a number") }) },
        { TOKEN: { id: "secret-token-value" } }
      )
    );

    expect(error.cause).toBeInstanceOf(EnvValidationError);
    expect(JSON.stringify(error.cause)).not.toContain("secret-token-value");
  });

  it("omits the validator message and cause for a sensitive variable", () => {
    const error = thrownError(() =>
      createRecordEnv(
        { DATABASE_URL: v.pipe(v.string(), v.url()) },
        { DATABASE_URL: "secret-token-value" },
        { sensitive: ["DATABASE_URL"] }
      )
    );

    expect(error.message).toBe(
      'Environment variable "DATABASE_URL" failed validation'
    );
    expect(error.cause).toBeUndefined();
  });

  it("reports the first invalid variable with its messages", () => {
    const schemas = {
      SETTINGS: v.object({
        name: v.pipe(v.string(), v.minLength(3, "Too short")),
        ports: v.array(v.number("Expected a number")),
      }),
      LATER: v.string(),
    };

    expect(
      thrownError(() =>
        createRecordEnv(schemas, { SETTINGS: { name: "a", ports: ["x"] } })
      ).message
    ).toBe(
      'Environment variable "SETTINGS" failed validation: name: Too short; ports.0: Expected a number'
    );
    expect(
      thrownError(() =>
        createRecordEnv({ PORT: v.number("Expected a number") }, { PORT: "x" })
      ).message
    ).toBe('Environment variable "PORT" failed validation: Expected a number');
    expect(thrownError(() => createRecordEnv(schemas, {})).message).toBe(
      'Environment variable "SETTINGS" is not defined'
    );
  });

  it.each([
    ["Zod", z.string().transform(throwBoom)],
    ["Zod 3", z3.string().transform(throwBoom)],
    ["Valibot", v.pipe(v.string(), v.transform(throwBoom))],
    ["ArkType", type("string").pipe(throwBoom)],
  ])("surfaces exceptions thrown inside a %s schema", (_name, schema) => {
    for (const errorMode of ["all", "first"] as const) {
      const error = thrownError(() =>
        createRecordEnv({ VALUE: schema }, { VALUE: "x" }, { errorMode })
      );

      expect(error.message).toBe(
        'Environment variable "VALUE" failed validation: TypeError: boom'
      );
      expect(error.cause).toBeInstanceOf(TypeError);
    }
  });

  it("rejects asynchronous schemas without an unhandled rejection", async () => {
    const onUnhandled = vi.fn();
    process.on("unhandledRejection", onUnhandled);

    const error = thrownError(() =>
      createRecordEnv(
        { VALUE: v.pipeAsync(v.string(), v.transformAsync(throwBoom)) },
        { VALUE: "x" }
      )
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off("unhandledRejection", onUnhandled);

    expect(error.message).toBe(
      'Environment variable "VALUE" failed validation: Error: Schemas must validate synchronously'
    );
    expect(onUnhandled).not.toHaveBeenCalled();
  });
});
