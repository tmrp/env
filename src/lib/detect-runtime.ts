import type { EnvRecord } from "./types.js";

/** Globals that can hold env values. Other code may own any of them. */
type RuntimeGlobals = {
  __APP_CONFIG__?: unknown;
  __CLOUDFLARE_ENV__?: unknown;
  __ENV__?: unknown;
  __IMPORT_META_ENV__?: unknown;
  Bun?: { env?: unknown };
  Deno?: { env?: { get?: unknown } };
  EdgeRuntime?: unknown;
  process?: { env?: unknown };
};

type DenoEnv = { get: (key: string) => string | undefined };

export const getBunEnv = () =>
  detect(({ Bun }) => (isPlainObject(Bun?.env) ? Bun.env : undefined));

export const getDenoEnv = () =>
  detect(({ Deno }) =>
    typeof Deno?.env?.get === "function" ? (Deno.env as DenoEnv) : undefined
  );

export const getNodeEnv = () =>
  detect(({ process }) =>
    typeof process?.env === "object" && process.env !== null
      ? process.env
      : undefined
  );

/** Reads a global that the application sets to an env record itself. */
export const getGlobalRecord = (
  key:
    "__APP_CONFIG__" | "__CLOUDFLARE_ENV__" | "__ENV__" | "__IMPORT_META_ENV__"
) =>
  detect((globals) => {
    const record = globals[key];

    return isPlainObject(record) ? record : undefined;
  });

export const isNetlify = () => {
  const netlify = detect(
    ({ process }) =>
      (process?.env as undefined | { NETLIFY?: unknown })?.NETLIFY
  );

  return typeof netlify === "string" && netlify !== "";
};

export const isVercelEdge = () => {
  const edgeRuntime = detect(({ EdgeRuntime }) => EdgeRuntime);

  return typeof edgeRuntime === "string" && edgeRuntime !== "";
};

/** Treats a runtime as absent when looking at its globals throws. */
function detect<T>(read: (globals: RuntimeGlobals) => T): T | undefined {
  try {
    return read(globalThis as RuntimeGlobals);
  } catch {
    return undefined;
  }
}

/**
 * Rejects arrays and class instances, such as the element that
 * `<div id="__ENV__">` exposes as a global. Works for objects from other realms.
 */
function isPlainObject(value: unknown): value is EnvRecord {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const prototype: unknown = Object.getPrototypeOf(value);

  return prototype === null || Object.getPrototypeOf(prototype) === null;
}
