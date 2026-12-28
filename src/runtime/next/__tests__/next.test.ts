import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import * as z from "zod";

import { createNextEnv } from "../create-next-env.js";

const schemas = {
  DATABASE_URL: z.string(),
  NEXT_PUBLIC_API_URL: z.string(),
  NODE_ENV: z.string(),
};
const clientEnv = { NEXT_PUBLIC_API_URL: "https://api.example.com" };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("createNextEnv", () => {
  it("reads other variables from process.env on the server", () => {
    vi.stubEnv("DATABASE_URL", "postgres://localhost");
    vi.stubEnv("NODE_ENV", "test");

    expect(createNextEnv(schemas, clientEnv)).toEqual({
      DATABASE_URL: "postgres://localhost",
      NEXT_PUBLIC_API_URL: "https://api.example.com",
      NODE_ENV: "test",
    });
  });

  it("uses the listed value when process.env has a different one", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://other.example.com");

    expect(
      createNextEnv({ NEXT_PUBLIC_API_URL: z.string() }, clientEnv)
    ).toEqual(clientEnv);
  });

  it.each([
    ["without a process global", undefined],
    ["with an empty process.env", { env: {} }],
  ])("reads only listed variables in the browser, %s", (_name, process) => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("process", process);

    const env = createNextEnv(
      schemas,
      { ...clientEnv, NODE_ENV: "production" },
      { shared: ["NODE_ENV"] }
    );

    expect({ ...env }).toEqual({ ...clientEnv, NODE_ENV: "production" });
    expect(() => env.DATABASE_URL).toThrow(
      'Environment variable "DATABASE_URL" is only available on the server'
    );
  });

  it("reports a client variable that has no value", () => {
    vi.stubGlobal("window", {});

    expect(() =>
      createNextEnv(schemas, { NEXT_PUBLIC_API_URL: undefined })
    ).toThrow('Environment variable "NEXT_PUBLIC_API_URL" is not defined');
  });

  it("passes options on", () => {
    expect(
      createNextEnv(
        { NEXT_PUBLIC_PORT: z.coerce.number().default(3000) },
        { NEXT_PUBLIC_PORT: "" },
        { emptyStringAsUndefined: true }
      )
    ).toEqual({ NEXT_PUBLIC_PORT: 3000 });
  });

  it("infers parsed values, and only readable ones on the client", () => {
    const create = () => createNextEnv(schemas, clientEnv);
    const createShared = () =>
      createNextEnv(
        schemas,
        { ...clientEnv, NODE_ENV: "test" },
        { isServer: false, shared: ["NODE_ENV"] }
      );
    const createSkipped = () =>
      createNextEnv(schemas, clientEnv, { skipValidation: true });

    expectTypeOf(create).returns.toEqualTypeOf<{
      DATABASE_URL: string;
      NEXT_PUBLIC_API_URL: string;
      NODE_ENV: string;
    }>();
    expectTypeOf(createShared).returns.toEqualTypeOf<{
      NEXT_PUBLIC_API_URL: string;
      NODE_ENV: string;
    }>();
    expectTypeOf(createSkipped).returns.toEqualTypeOf<{
      DATABASE_URL: unknown;
      NEXT_PUBLIC_API_URL: unknown;
      NODE_ENV: unknown;
    }>();
  });

  it("checks at compile time that the list matches the schema", () => {
    const mistakes = [
      // @ts-expect-error -- NEXT_PUBLIC_API_URL is missing.
      () => createNextEnv(schemas, {}),
      // @ts-expect-error -- The shared NODE_ENV is missing.
      () => createNextEnv(schemas, clientEnv, { shared: ["NODE_ENV"] }),
      // @ts-expect-error -- Next.js cannot replace keys that are not literal.
      () => createNextEnv(schemas, process.env),
      () =>
        createNextEnv(schemas, {
          NEXT_PUBLIC_API_URL: "",
          // @ts-expect-error -- DATABASE_URL is server-only.
          DATABASE_URL: "",
        }),
      // @ts-expect-error -- "NODE_EVN" is a typo.
      () => createNextEnv(schemas, clientEnv, { shared: ["NODE_EVN"] }),
      // @ts-expect-error -- The prefix is always NEXT_PUBLIC_.
      () => createNextEnv(schemas, clientEnv, { clientPrefix: "PUBLIC_" }),
    ];

    expect(mistakes).toHaveLength(6);
  });
});
