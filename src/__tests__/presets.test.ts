import { describe, expect, expectTypeOf, it } from "vitest";
import * as z from "zod";

import * as presets from "../presets.js";
import { createRecordEnv } from "../runtime/record/create-record-env.js";

const { render, vercel, vite } = presets;

describe("presets", () => {
  it.each(Object.entries(presets))(
    "%s has only optional variables",
    (_name, preset) => {
      const env = createRecordEnv(preset, {});

      expect(Object.keys(env)).toEqual(Object.keys(preset));
      expect(new Set(Object.values(env))).toEqual(new Set([undefined]));
    }
  );

  it("reads text as it is, and empty text as missing", () => {
    const env = createRecordEnv(vercel, {
      VERCEL_ENV: "staging",
      VERCEL_GIT_COMMIT_MESSAGE: " Fix ",
      VERCEL_GIT_PULL_REQUEST_ID: "",
    });

    expect(env.VERCEL_ENV).toBe("staging");
    expect(env.VERCEL_GIT_COMMIT_MESSAGE).toBe(" Fix ");
    expect(env.VERCEL_GIT_PULL_REQUEST_ID).toBeUndefined();
  });

  it.each([
    ["1", true],
    ["true", true],
    ["woodpecker", true],
    [true, true],
    ["0", false],
    ["false", false],
    ["False", false],
    [false, false],
    ["", undefined],
    [null, undefined],
  ])("reads the flag %j as %j", (value, expected) => {
    expect(createRecordEnv(vercel, { CI: value }).CI).toBe(expected);
  });

  it("can be combined and overridden", () => {
    const env = createRecordEnv(
      {
        ...render,
        ...vite,
        WEB_CONCURRENCY: z.coerce.number().default(1),
      },
      { DEV: true, IS_PULL_REQUEST: "false", WEB_CONCURRENCY: "2" },
      { errorMode: "all" }
    );

    expect(env).toMatchObject({
      DEV: true,
      IS_PULL_REQUEST: false,
      WEB_CONCURRENCY: 2,
    });
    expectTypeOf(env.WEB_CONCURRENCY).toEqualTypeOf<number>();
  });

  it("infers flags, text and the documented values", () => {
    const env = createRecordEnv(vercel, {});

    expectTypeOf(env.CI).toEqualTypeOf<boolean | undefined>();
    expectTypeOf(env.VERCEL_URL).toEqualTypeOf<string | undefined>();
    expectTypeOf(env.VERCEL_ENV).toEqualTypeOf<
      "development" | "preview" | "production" | (string & {}) | undefined
    >();
  });
});
