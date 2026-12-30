import {
  afterEach,
  assert,
  describe,
  expect,
  expectTypeOf,
  it,
  vi,
} from "vitest";
import * as z from "zod";

import { createEnv, EnvValidationError } from "../index.js";
import { createNextEnv } from "../runtime/next/create-next-env.js";
import { createRecordEnv } from "../runtime/record/create-record-env.js";

function thrownError(run: () => unknown) {
  try {
    run();
  } catch (error) {
    assert.instanceOf(error, Error);
    return error;
  }
  throw new Error("Expected validation to fail");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("refine", () => {
  it("can require a variable based on another parsed value", () => {
    const create = (enabled: string, host?: string) =>
      createRecordEnv(
        { EMAIL_ENABLED: z.stringbool(), SMTP_HOST: z.string().optional() },
        { EMAIL_ENABLED: enabled, SMTP_HOST: host },
        {
          refine(env, addIssue) {
            expectTypeOf(env.EMAIL_ENABLED).toEqualTypeOf<boolean>();
            expectTypeOf(env.SMTP_HOST).toEqualTypeOf<string | undefined>();
            if (env.EMAIL_ENABLED && !env.SMTP_HOST) {
              addIssue("SMTP_HOST", "Required when email is enabled");
            }
          },
        }
      );

    expect(() => create("true", "")).toThrow(
      'Environment variable "SMTP_HOST" failed validation: Required when email is enabled'
    );
    expect(create("false")).toEqual({
      EMAIL_ENABLED: false,
      SMTP_HOST: undefined,
    });
    expect(create("true", "smtp.example.com")).toEqual({
      EMAIL_ENABLED: true,
      SMTP_HOST: "smtp.example.com",
    });
  });

  it("reports all issues in callback order with the parsed defaults", () => {
    vi.stubEnv("TMRP_MIN", undefined);
    vi.stubEnv("TMRP_MAX", undefined);
    const error = thrownError(() =>
      createEnv(
        {
          TMRP_MIN: z.coerce.number().default(10),
          TMRP_MAX: z.coerce.number().default(2),
        },
        {
          errorMode: "all",
          refine(env, addIssue) {
            if (env.TMRP_MIN > env.TMRP_MAX) {
              addIssue("TMRP_MAX", "Must be at least the minimum");
              addIssue("TMRP_MIN", "Must be at most the maximum");
            }
          },
        }
      )
    );
    assert.instanceOf(error, EnvValidationError);
    expect(error.issues).toEqual([
      {
        key: "TMRP_MAX",
        path: [],
        code: "custom",
        message: "Must be at least the minimum",
      },
      {
        key: "TMRP_MIN",
        path: [],
        code: "custom",
        message: "Must be at most the maximum",
      },
    ]);
  });

  it("only runs when every readable variable has passed validation", () => {
    const refine = vi.fn();
    const schemas = { PORT: z.coerce.number() };
    const values = { PORT: "invalid" };

    expect(() =>
      createRecordEnv(schemas, values, { refine, errorMode: "all" })
    ).toThrow(EnvValidationError);
    expect(
      createRecordEnv(schemas, values, { refine, skipValidation: true })
    ).toEqual(values);
    expect(refine).not.toHaveBeenCalled();
  });

  it("keeps the first failure if a callback catches addIssue", () => {
    expect(() =>
      createRecordEnv(
        { PORT: z.number() },
        { PORT: 1 },
        {
          refine(_, addIssue) {
            try {
              addIssue("PORT", "First issue");
            } catch {
              addIssue("PORT", "Second issue");
            }
          },
        }
      )
    ).toThrow('Environment variable "PORT" failed validation: First issue');
  });

  it("uses the same client access and inherited values as the result", () => {
    const defaults = createRecordEnv({ LIMIT: z.number().default(2) }, {});
    const result = createRecordEnv(
      { PUBLIC_COUNT: z.coerce.number(), SECRET: z.string() },
      { PUBLIC_COUNT: "1" },
      {
        extends: [defaults],
        clientPrefix: "PUBLIC_",
        isServer: false,
        refine(env, addIssue) {
          expectTypeOf(env).toEqualTypeOf<
            Readonly<{ LIMIT: number; PUBLIC_COUNT: number }>
          >();
          expectTypeOf(addIssue)
            .parameter(0)
            .toEqualTypeOf<"LIMIT" | "PUBLIC_COUNT">();
          expect({ ...env }).toEqual({ PUBLIC_COUNT: 1, LIMIT: 2 });
          if (env.PUBLIC_COUNT > env.LIMIT) {
            addIssue("PUBLIC_COUNT", "Exceeds the limit");
          }
        },
      }
    );
    expectTypeOf(result).toEqualTypeOf<
      Readonly<{ LIMIT: number; PUBLIC_COUNT: number }>
    >();
    expect(result.PUBLIC_COUNT).toBe(1);
  });

  it("checks only the readable keys in a Next.js client module", () => {
    const env = createNextEnv(
      { NEXT_PUBLIC_URL: z.string(), NODE_ENV: z.string(), SECRET: z.string() },
      { NEXT_PUBLIC_URL: "/", NODE_ENV: "production" },
      {
        shared: ["NODE_ENV"],
        isServer: false,
        refine(values, addIssue) {
          expectTypeOf(values).toEqualTypeOf<
            Readonly<{ NEXT_PUBLIC_URL: string; NODE_ENV: string }>
          >();
          expectTypeOf(addIssue)
            .parameter(0)
            .toEqualTypeOf<"NEXT_PUBLIC_URL" | "NODE_ENV">();
          if (
            values.NODE_ENV === "production" &&
            values.NEXT_PUBLIC_URL === ""
          ) {
            addIssue("NEXT_PUBLIC_URL", "Required in production");
          }
        },
      }
    );
    expect(env.NEXT_PUBLIC_URL).toBe("/");
  });

  it("does not report server-only issues during automatic client detection", () => {
    vi.stubGlobal("window", {});
    const env = createNextEnv(
      { SECRET: z.string(), NEXT_PUBLIC_ENABLED: z.stringbool() },
      { NEXT_PUBLIC_ENABLED: "true" },
      {
        refine(values, addIssue) {
          if (values.NEXT_PUBLIC_ENABLED) addIssue("SECRET", "Server rule");
        },
      }
    );
    expect({ ...env }).toEqual({ NEXT_PUBLIC_ENABLED: true });
  });

  it("stops at the first issue and drops the message and cause for a sensitive key", () => {
    const later = vi.fn();
    const error = thrownError(() =>
      createRecordEnv(
        { TOKEN: z.string() },
        { TOKEN: "secret" },
        {
          sensitive: ["TOKEN"],
          refine(env, addIssue) {
            addIssue("TOKEN", env.TOKEN);
            later();
          },
        }
      )
    );
    expect(error.message).toBe(
      'Environment variable "TOKEN" failed validation'
    );
    expect(error.cause).toBeUndefined();
    expect(later).not.toHaveBeenCalled();
  });

  it("reports each sensitive key only once, including in an extended env", () => {
    const auth = createRecordEnv(
      { TOKEN: z.string() },
      { TOKEN: "secret" },
      { sensitive: ["TOKEN"] }
    );
    const error = thrownError(() =>
      createRecordEnv(
        { CODE: z.string() },
        { CODE: "another secret" },
        {
          extends: [auth],
          sensitive: ["CODE"],
          errorMode: "all",
          refine(env, addIssue) {
            addIssue("CODE", env.CODE);
            addIssue("TOKEN", env.TOKEN);
            addIssue("CODE", "More detail");
          },
        }
      )
    );
    assert.instanceOf(error, EnvValidationError);
    expect(error.issues).toEqual([
      { key: "CODE", message: "Failed validation", path: [] },
      { key: "TOKEN", message: "Failed validation", path: [] },
    ]);
    expect(JSON.stringify(error)).not.toContain("secret");
  });

  it("propagates unexpected exceptions when no variable is sensitive", () => {
    const cause = new TypeError("Unexpected callback error");
    const error = thrownError(() =>
      createRecordEnv(
        {},
        {},
        {
          errorMode: "all",
          refine() {
            throw cause;
          },
        }
      )
    );
    expect(error).toBe(cause);
  });

  it("omits unkeyed callback exceptions when the env contains sensitive data", () => {
    const error = thrownError(() =>
      createRecordEnv(
        { TOKEN: z.string() },
        { TOKEN: "secret" },
        {
          sensitive: ["TOKEN"],
          refine(env) {
            throw new Error(env.TOKEN);
          },
        }
      )
    );
    expect(error.message).toBe("Environment refinement failed");
    expect(error.cause).toBeUndefined();
  });

  it("rejects async refinements without leaving an unhandled rejection", () => {
    expect(() =>
      createRecordEnv(
        { PORT: z.number() },
        { PORT: 1 },
        {
          async refine() {
            throw new Error("late failure");
          },
        }
      )
    ).toThrow("refine must run synchronously");
  });

  it("checks issue keys and treats parsed values as read-only", () => {
    const create = () =>
      createEnv(
        { PORT: z.coerce.number() },
        {
          refine: (env, addIssue) => {
            expectTypeOf(env.PORT).toEqualTypeOf<number>();
            // @ts-expect-error -- only configured keys can have issues.
            addIssue("PROT", "Out of range");
            // @ts-expect-error -- the callback validates the parsed values.
            env.PORT = 1;
          },
        }
      );
    expectTypeOf(create).returns.toEqualTypeOf<Readonly<{ PORT: number }>>();
  });

  it("rejects unknown issue keys without printing a value passed by mistake", () => {
    const error = thrownError(() =>
      createRecordEnv(
        { TOKEN: z.string() },
        { TOKEN: "secret" },
        {
          refine(env, addIssue) {
            // @ts-expect-error -- JavaScript callers can accidentally pass a value.
            addIssue(env.TOKEN, "Invalid token");
          },
        }
      )
    );
    expect(error.message).toBe("addIssue expects an environment variable name");
  });
});
