import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import * as z from "zod";

import { createNextEnv } from "../runtime/next/create-next-env.js";
import { createRecordEnv } from "../runtime/record/create-record-env.js";

const createAuthEnv = () =>
  createRecordEnv(
    { AUTH_SECRET: z.string(), NODE_ENV: z.string(), PORT: z.coerce.number() },
    { AUTH_SECRET: "secret", NODE_ENV: "test", PORT: "1" },
    { shared: ["NODE_ENV"] }
  );
const createDatabaseEnv = () =>
  createRecordEnv(
    { DATABASE_URL: z.string(), PORT: z.string() },
    { DATABASE_URL: "postgres://localhost", PORT: "2" }
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("extends", () => {
  it("adds the variables of other envs, which own variables override", () => {
    const envs = [createAuthEnv(), createDatabaseEnv()] as const;
    const inherited = {
      AUTH_SECRET: "secret",
      DATABASE_URL: "postgres://localhost",
      NODE_ENV: "test",
    };

    expect(createRecordEnv({}, {}, { extends: envs })).toEqual({
      ...inherited,
      PORT: "2",
    });
    expect(
      createRecordEnv(
        { PORT: z.stringbool() },
        { PORT: "true" },
        { extends: envs }
      )
    ).toEqual({ ...inherited, PORT: true });
    expect(envs[0].PORT).toBe(1);
  });

  it("keeps the client access of each env", () => {
    vi.stubGlobal("window", {});

    const env = createRecordEnv(
      { API_KEY: z.string(), PUBLIC_URL: z.string() },
      { PUBLIC_URL: "/" },
      { clientPrefix: "PUBLIC_", extends: [createAuthEnv()] }
    );
    const nested = createRecordEnv({}, {}, { extends: [env] });

    for (const readable of [env, nested]) {
      expect({ ...readable }).toEqual({ NODE_ENV: "test", PUBLIC_URL: "/" });
      expect(() => readable.API_KEY).toThrow("only available on the server");
      expect(() => readable.AUTH_SECRET).toThrow(
        'Environment variable "AUTH_SECRET" is only available on the server'
      );
    }
  });

  it("does not fall back to an extended value for a server-only variable", () => {
    vi.stubGlobal("window", {});

    const create = (skipValidation: boolean) =>
      createRecordEnv(
        { NODE_ENV: z.string() },
        {},
        { clientPrefix: "PUBLIC_", extends: [createAuthEnv()], skipValidation }
      );

    expect(() => create(false).NODE_ENV).toThrow(
      "only available on the server"
    );
    expect(create(true).NODE_ENV).toBeUndefined();
  });

  it("includes extended values when validation is skipped", () => {
    expect(
      createRecordEnv(
        { API_KEY: z.string() },
        {},
        { extends: [createDatabaseEnv()], skipValidation: true }
      )
    ).toEqual({
      API_KEY: undefined,
      DATABASE_URL: "postgres://localhost",
      PORT: "2",
    });
  });

  it("works with createNextEnv", () => {
    const env = createNextEnv(
      { NEXT_PUBLIC_URL: z.string() },
      { NEXT_PUBLIC_URL: "/" },
      { extends: [createDatabaseEnv()] }
    );

    expect(env).toEqual({
      DATABASE_URL: "postgres://localhost",
      NEXT_PUBLIC_URL: "/",
      PORT: "2",
    });
    expectTypeOf(env).toEqualTypeOf<
      Readonly<{
        DATABASE_URL: string;
        NEXT_PUBLIC_URL: string;
        PORT: string;
      }>
    >();
  });

  it("explains that schemas are spread instead", () => {
    expect(() =>
      createRecordEnv({}, {}, { extends: [{ PORT: z.string() }] })
    ).toThrow('"extends" takes env objects, but "PORT" is a schema');
  });

  it("infers the variables of every env", () => {
    const envs = [createAuthEnv(), createDatabaseEnv()] as const;
    const create = () =>
      createRecordEnv({ API_KEY: z.string() }, {}, { extends: envs });
    const createOverride = () =>
      createRecordEnv(
        { NODE_ENV: z.enum(["production", "test"]) },
        {},
        { extends: [createAuthEnv()] }
      );
    const createSkipped = () =>
      createRecordEnv(
        { PORT: z.string() },
        {},
        { extends: [createAuthEnv()], skipValidation: true }
      );

    expectTypeOf(create).returns.toEqualTypeOf<
      Readonly<{
        API_KEY: string;
        AUTH_SECRET: string;
        DATABASE_URL: string;
        NODE_ENV: string;
        PORT: string;
      }>
    >();
    expectTypeOf(createOverride).returns.toEqualTypeOf<
      Readonly<{
        AUTH_SECRET: string;
        NODE_ENV: "production" | "test";
        PORT: number;
      }>
    >();
    expectTypeOf(createSkipped).returns.toEqualTypeOf<
      Readonly<{
        AUTH_SECRET: string;
        NODE_ENV: string;
        PORT: unknown;
      }>
    >();
  });

  it("leaves out own server-only variables that override extended ones", () => {
    const create = () =>
      createRecordEnv(
        { PORT: z.string(), PUBLIC_URL: z.string() },
        {},
        {
          clientPrefix: "PUBLIC_",
          extends: [createDatabaseEnv()],
          isServer: false,
        }
      );

    expectTypeOf(create).returns.toEqualTypeOf<
      Readonly<{
        DATABASE_URL: string;
        PUBLIC_URL: string;
      }>
    >();
  });

  it("infers empty lists, and lists of unknown length", () => {
    const envs = [createDatabaseEnv()];
    const createEmpty = () =>
      createRecordEnv({ API_KEY: z.string() }, {}, { extends: [] });
    const createList = () =>
      createRecordEnv({ API_KEY: z.string() }, {}, { extends: envs });

    expectTypeOf(createEmpty).returns.toEqualTypeOf<
      Readonly<{ API_KEY: string }>
    >();
    expectTypeOf(createList).returns.toEqualTypeOf<
      Readonly<{ API_KEY: string; DATABASE_URL?: string; PORT?: string }>
    >();
  });
});
