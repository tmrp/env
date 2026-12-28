import { inspect } from "node:util";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as z from "zod";

import { createRecordEnv } from "../runtime/record/create-record-env.js";

const schemas = {
  EXPO_PUBLIC_URL: z.string(),
  NEXT_PUBLIC_URL: z.string(),
  NODE_ENV: z.string(),
  SECRET: z.string(),
};
const values = {
  EXPO_PUBLIC_URL: "expo",
  NEXT_PUBLIC_URL: "next",
  NODE_ENV: "test",
  SECRET: "secret",
};
const serverOnly = (key: string) =>
  `Environment variable "${key}" is only available on the server`;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("client access", () => {
  it("throws when the client reads a server variable", () => {
    vi.stubGlobal("window", {});
    const env = createRecordEnv(schemas, values, {
      clientPrefix: "NEXT_PUBLIC_",
    });

    expect(env.NEXT_PUBLIC_URL).toBe("next");
    expect(() => env.SECRET).toThrow(serverOnly("SECRET"));
    expect(() => env.NODE_ENV).toThrow(serverOnly("NODE_ENV"));
  });

  it("returns every variable on the server", () => {
    expect(
      createRecordEnv(schemas, values, {
        clientPrefix: "NEXT_PUBLIC_",
        shared: ["NODE_ENV"],
      })
    ).toEqual(values);
  });

  it("leaves server variables out when env is copied or printed", () => {
    const env = createRecordEnv(schemas, values, {
      clientPrefix: "NEXT_PUBLIC_",
      isServer: false,
    });
    const visible = { NEXT_PUBLIC_URL: "next" };

    expect({ ...env }).toEqual(visible);
    expect(Object.keys(env)).toEqual(["NEXT_PUBLIC_URL"]);
    expect(JSON.parse(JSON.stringify(env))).toEqual(visible);
    expect(inspect(env)).not.toContain("SECRET");
  });

  it("exposes shared variables without a prefix", () => {
    const env = createRecordEnv(schemas, values, {
      clientPrefix: "NEXT_PUBLIC_",
      isServer: false,
      shared: ["NODE_ENV"],
    });

    expect({ ...env }).toEqual({ NEXT_PUBLIC_URL: "next", NODE_ENV: "test" });
  });

  it("validates shared variables on the client", () => {
    expect(() =>
      createRecordEnv(
        schemas,
        {},
        { isServer: false, shared: ["NODE_ENV"], errorMode: "all" }
      )
    ).toThrow(/^Invalid environment configuration:\n {2}NODE_ENV — .*$/);
  });

  it("exposes only shared variables when there is no prefix", () => {
    const env = createRecordEnv(schemas, values, {
      isServer: false,
      shared: ["NODE_ENV"],
    });

    expect({ ...env }).toEqual({ NODE_ENV: "test" });
    expect(() => Reflect.get(env, "NEXT_PUBLIC_URL")).toThrow(
      serverOnly("NEXT_PUBLIC_URL")
    );
  });

  it("accepts several client prefixes", () => {
    const env = createRecordEnv(schemas, values, {
      clientPrefix: ["NEXT_PUBLIC_", "EXPO_PUBLIC_"],
      isServer: false,
    });

    expect({ ...env }).toEqual({
      EXPO_PUBLIC_URL: "expo",
      NEXT_PUBLIC_URL: "next",
    });
  });

  it("does not filter without a prefix or shared variables", () => {
    expect(createRecordEnv(schemas, values, { isServer: false })).toEqual(
      values
    );
  });

  it("returns undefined instead of throwing when validation is skipped", () => {
    const env = createRecordEnv(schemas, values, {
      clientPrefix: "NEXT_PUBLIC_",
      isServer: false,
      skipValidation: true,
    });

    expect(env.NEXT_PUBLIC_URL).toBe("next");
    expect(Reflect.get(env, "SECRET")).toBeUndefined();
  });
});
