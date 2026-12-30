import { describe, expectTypeOf, it } from "vitest";
import z from "zod";

import type { EnvValidationError, EnvValidationIssue } from "../../index.js";
import type { Options } from "../types.js";

import { createEnv } from "../../create-env.js";
import { createRecordEnv } from "../../runtime/record/create-record-env.js";

describe("creator return types", () => {
  const schemas = {
    PORT: z.coerce.number(),
    PUBLIC_URL: z.url(),
    SECRET: z.string(),
  };

  it("exports the structured validation issue type", () => {
    expectTypeOf<EnvValidationError["issues"]>().toEqualTypeOf<
      readonly EnvValidationIssue[]
    >();
  });

  it("returns parsed schema outputs when validation is guaranteed", () => {
    const create = () => createRecordEnv(schemas, {});
    const createOnServer = () =>
      createEnv(schemas, {
        clientPrefix: "PUBLIC_",
        isServer: true,
      });

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
      SECRET: string;
    }>();
    expectTypeOf(createOnServer).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
      SECRET: string;
    }>();
  });

  it("preserves inferred outputs and filtering when collecting all errors", () => {
    const create = () => createRecordEnv(schemas, {}, { errorMode: "all" });
    const createOnClient = () =>
      createEnv(schemas, {
        clientPrefix: "PUBLIC_",
        errorMode: "all",
        isServer: false,
      });
    const createSkipped = () =>
      createRecordEnv(schemas, {}, { errorMode: "all", skipValidation: true });

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
      SECRET: string;
    }>();
    expectTypeOf(createOnClient).returns.toEqualTypeOf<{
      PUBLIC_URL: string;
    }>();
    expectTypeOf(createSkipped).returns.toEqualTypeOf<{
      PORT: unknown;
      PUBLIC_URL: unknown;
      SECRET: unknown;
    }>();
  });

  it("returns parsed schema outputs when options are omitted", () => {
    const create = () => createEnv(schemas);

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
      SECRET: string;
    }>();
  });

  it("returns unknown raw values when validation is always skipped", () => {
    const create = () => createRecordEnv(schemas, {}, { skipValidation: true });

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: unknown;
      PUBLIC_URL: unknown;
      SECRET: unknown;
    }>();
  });

  it("keeps parsed schema outputs when skipping validation is conditional", () => {
    const skipValidation = false as boolean;
    const create = () => createEnv(schemas, { skipValidation });
    const createOptional = () =>
      createEnv(schemas, { skipValidation: skipValidation ? true : undefined });

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
      SECRET: string;
    }>();
    expectTypeOf(createOptional).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
      SECRET: string;
    }>();
  });

  it("returns parsed schema outputs when options are only known at runtime", () => {
    const options: Options<keyof typeof schemas> = {};
    const create = () => createEnv(schemas, options);

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
      SECRET: string;
    }>();
  });

  it("keeps legacy debug options type-safe when validation is skipped", () => {
    const create = () =>
      createEnv(schemas, {
        skipValidation: true,
        debug: { skipValidationWarning: true },
      });

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: unknown;
      PUBLIC_URL: unknown;
      SECRET: unknown;
    }>();
  });

  it("returns parsed server values when the runtime is inferred", () => {
    const create = () =>
      createEnv(schemas, { clientPrefix: "PUBLIC_", shared: ["PORT"] });
    const isServer = true as boolean;
    const createDynamic = () =>
      createEnv(schemas, { clientPrefix: "PUBLIC_", isServer });

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
      SECRET: string;
    }>();
    expectTypeOf(createDynamic).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
      SECRET: string;
    }>();
  });

  it("leaves server values out on the client", () => {
    const create = () =>
      createEnv(schemas, { clientPrefix: "PUBLIC_", isServer: false });
    const createSkipped = () =>
      createEnv(schemas, {
        clientPrefix: "PUBLIC_",
        isServer: false,
        skipValidation: true,
      });

    expectTypeOf(create).returns.toEqualTypeOf<{ PUBLIC_URL: string }>();
    expectTypeOf(createSkipped).returns.toEqualTypeOf<{
      PUBLIC_URL: unknown;
    }>();
  });

  it("includes shared values and every prefix on the client", () => {
    const createShared = () =>
      createEnv(schemas, {
        clientPrefix: "PUBLIC_",
        isServer: false,
        shared: ["PORT"],
      });
    const createOnlyShared = () =>
      createEnv(schemas, { isServer: false, shared: ["PORT"] });
    const createSeveral = () =>
      createEnv(schemas, { clientPrefix: ["PUBLIC_", "SEC"], isServer: false });

    expectTypeOf(createShared).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
    }>();
    expectTypeOf(createOnlyShared).returns.toEqualTypeOf<{ PORT: number }>();
    expectTypeOf(createSeveral).returns.toEqualTypeOf<{
      PUBLIC_URL: string;
      SECRET: string;
    }>();
  });

  it("keeps every value the client might be able to read", () => {
    const wide = "PUBLIC_" as string;
    const absent = "PUBLIC_" as "PUBLIC_" | undefined;
    const createWide = () =>
      createEnv(schemas, { clientPrefix: wide, isServer: false });
    const createAbsent = () =>
      createEnv(schemas, { clientPrefix: absent, isServer: false });
    const createUnfiltered = () => createEnv(schemas, { isServer: false });

    for (const create of [createWide, createAbsent, createUnfiltered]) {
      expectTypeOf(create).returns.toEqualTypeOf<{
        PORT: number;
        PUBLIC_URL: string;
        SECRET: string;
      }>();
    }
  });

  it("checks sensitive keys against the schema and keeps parsed types", () => {
    const sensitive = ["SECRET", "PORT"] as const;
    const create = () => createEnv(schemas, { sensitive });
    // @ts-expect-error -- "SECRT" is a typo.
    const typo = () => createRecordEnv(schemas, {}, { sensitive: ["SECRT"] });

    expectTypeOf(typo).toBeFunction();
    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: number;
      PUBLIC_URL: string;
      SECRET: string;
    }>();
  });

  it("rejects shared keys that are not in the schema", () => {
    // @ts-expect-error -- "PROT" is a typo.
    const create = () => createEnv(schemas, { shared: ["PROT"] });
    const createRecord = () =>
      // @ts-expect-error -- "PROT" is a typo.
      createRecordEnv(schemas, {}, { shared: ["PROT"] });

    expectTypeOf(create).toBeFunction();
    expectTypeOf(createRecord).toBeFunction();
  });
});
