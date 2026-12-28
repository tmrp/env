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
      PORT: undefined;
      PUBLIC_URL: string;
      SECRET: undefined;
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

  it("includes undefined when options are only known at runtime", () => {
    const options: Options = {};
    const create = () => createEnv(schemas, options);
    const readPort = () => create().PORT;
    const readPublicUrl = () => create().PUBLIC_URL;

    expectTypeOf(readPort).returns.toEqualTypeOf<number | undefined>();
    expectTypeOf(readPublicUrl).returns.toEqualTypeOf<string | undefined>();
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

  it("includes only prefixed values on the client", () => {
    const create = () =>
      createEnv(schemas, {
        clientPrefix: "PUBLIC_",
        isServer: false,
      });

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: undefined;
      PUBLIC_URL: string;
      SECRET: undefined;
    }>();
  });

  it("includes undefined for server values when the runtime is inferred", () => {
    const create = () => createEnv(schemas, { clientPrefix: "PUBLIC_" });
    const isServer = true as boolean;
    const createDynamic = () =>
      createEnv(schemas, { clientPrefix: "PUBLIC_", isServer });

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: number | undefined;
      PUBLIC_URL: string;
      SECRET: string | undefined;
    }>();
    expectTypeOf(createDynamic).returns.toEqualTypeOf<{
      PORT: number | undefined;
      PUBLIC_URL: string;
      SECRET: string | undefined;
    }>();
  });

  it("keeps server values when the client prefix can be absent", () => {
    const clientPrefix = "PUBLIC_" as "PUBLIC_" | undefined;
    const create = () => createEnv(schemas, { clientPrefix, isServer: false });
    const readSecret = () => create().SECRET;
    const readPublicUrl = () => create().PUBLIC_URL;

    expectTypeOf(readSecret).returns.toEqualTypeOf<string | undefined>();
    expectTypeOf(readPublicUrl).returns.toEqualTypeOf<string>();
  });

  it("includes undefined for every possible client prefix", () => {
    const clientPrefix = "PUBLIC_" as "OTHER_" | "PUBLIC_";
    const create = () =>
      createEnv(schemas, {
        clientPrefix,
        isServer: false,
      });
    const readPublicUrl = () => create().PUBLIC_URL;

    expectTypeOf(readPublicUrl).returns.toEqualTypeOf<string | undefined>();
  });

  it("models client filtering when validation is skipped", () => {
    const create = () =>
      createEnv(schemas, {
        clientPrefix: "PUBLIC_",
        isServer: false,
        skipValidation: true,
      });

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: undefined;
      PUBLIC_URL: unknown;
      SECRET: undefined;
    }>();
  });

  it("allows server values when skipped validation uses inferred runtime", () => {
    const create = () =>
      createEnv(schemas, {
        clientPrefix: "PUBLIC_",
        skipValidation: true,
      });

    expectTypeOf(create).returns.toEqualTypeOf<{
      PORT: unknown;
      PUBLIC_URL: unknown;
      SECRET: unknown;
    }>();
  });
});
