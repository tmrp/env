import { runInNewContext } from "node:vm";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  restoreRuntimeGlobals,
  saveRuntimeGlobals,
  useRuntimeGlobals,
} from "../../__tests__/runtime-globals.js";
import {
  getBunEnv,
  getDenoEnv,
  getGlobalRecord,
  getNodeEnv,
  isNetlify,
  isVercelEdge,
} from "../detect-runtime.js";

beforeAll(saveRuntimeGlobals);
afterEach(restoreRuntimeGlobals);

describe("detect-runtime", () => {
  it("returns the env object of the runtime itself", () => {
    const env = { NAME: "value" };
    const denoEnv = { get: () => "value" };

    useRuntimeGlobals({
      Bun: { env },
      Deno: { env: denoEnv },
      process: { env },
    });

    expect(getBunEnv()).toBe(env);
    expect(getDenoEnv()).toBe(denoEnv);
    expect(getNodeEnv()).toBe(env);
  });

  it.each([undefined, null, "text", {}, { env: null }, { env: 123 }])(
    "ignores malformed runtime globals: %j",
    (value) => {
      useRuntimeGlobals({ Bun: value, Deno: value, process: value });

      expect(getBunEnv()).toBeUndefined();
      expect(getDenoEnv()).toBeUndefined();
      expect(getNodeEnv()).toBeUndefined();
      expect(isNetlify()).toBe(false);
    }
  );

  it("accepts plain records, including null-prototype and cross-realm ones", () => {
    for (const record of [
      { NAME: "value" },
      Object.create(null) as object,
      runInNewContext("({ NAME: 'value' })") as object,
    ]) {
      useRuntimeGlobals({ __ENV__: record });

      expect(getGlobalRecord("__ENV__")).toBe(record);
    }
  });

  it("ignores globals that are not plain records", () => {
    class HTMLElement {}

    for (const value of [null, "text", [], new HTMLElement(), () => ({})]) {
      useRuntimeGlobals({ __ENV__: value });

      expect(getGlobalRecord("__ENV__")).toBeUndefined();
    }
  });

  it("detects platforms only from non-empty string markers", () => {
    useRuntimeGlobals({
      EdgeRuntime: "edge-runtime",
      process: { env: { NETLIFY: "true" } },
    });
    expect(isNetlify()).toBe(true);
    expect(isVercelEdge()).toBe(true);

    for (const marker of [undefined, "", 123]) {
      useRuntimeGlobals({
        EdgeRuntime: marker,
        process: { env: { NETLIFY: marker } },
      });
      expect(isNetlify()).toBe(false);
      expect(isVercelEdge()).toBe(false);
    }
  });
});
