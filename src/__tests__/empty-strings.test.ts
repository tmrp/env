import { afterEach, beforeAll, describe, expect, it } from "vitest";
import z from "zod";

import { createEnv } from "../index.js";
import { createBrowserEnv } from "../runtime/browser/create-browser-env.js";
import { createBunEnv } from "../runtime/bun/create-bun-env.js";
import { createCloudflareEnv } from "../runtime/cloudflare/create-cloudflare-env.js";
import { createDenoEnv } from "../runtime/deno/create-deno-env.js";
import { createImportMetaEnv } from "../runtime/import-meta/create-import-meta-env.js";
import { createNetlifyEnv } from "../runtime/netlify/create-netlify-env.js";
import { createNodeEnv } from "../runtime/node/create-node-env.js";
import { createRecordEnv } from "../runtime/record/create-record-env.js";
import { createVercelEdgeEnv } from "../runtime/vercel/create-vercel-edge-env.js";
import {
  restoreRuntimeGlobals,
  saveRuntimeGlobals,
  useRuntimeGlobals,
} from "./runtime-globals.js";

beforeAll(saveRuntimeGlobals);
afterEach(restoreRuntimeGlobals);

const schemas = { PORT: z.coerce.number().default(3000) };
const options = { emptyStringAsUndefined: true };

describe("emptyStringAsUndefined", () => {
  it.each(
    [
      createBrowserEnv,
      createCloudflareEnv,
      createImportMetaEnv,
      createNetlifyEnv,
      createRecordEnv,
      createVercelEdgeEnv,
    ].map((create) => ({ create, name: create.name }))
  )("applies defaults through $name without changing the record", (test) => {
    const record = Object.freeze({ PORT: "", OTHER: "" });

    expect(test.create(schemas, record, options)).toEqual({ PORT: 3000 });
    expect(record).toEqual({ PORT: "", OTHER: "" });
  });

  it.each(
    [createEnv, createNodeEnv, createBunEnv, createDenoEnv].map((create) => ({
      create,
      name: create.name,
    }))
  )("applies defaults through $name without changing globals", ({ create }) => {
    const env = { PORT: "", OTHER: "" };

    useRuntimeGlobals({
      Bun: { env },
      Deno: { env: { get: (key: string) => Reflect.get(env, key) } },
      process: { env },
    });

    expect(create(schemas, options)).toEqual({ PORT: 3000 });
    expect(env).toEqual({ PORT: "", OTHER: "" });
  });
});
