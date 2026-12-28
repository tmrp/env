/**
 * Schemas for the variables that hosting platforms and Vite set for you. They
 * work with every validator. Spread them into the first argument of a creator,
 * and override a variable by listing it after the preset.
 *
 * Every variable is optional, because platforms set different ones at build
 * time, at runtime and locally. Empty strings count as missing, and no value
 * fails validation.
 *
 * @example
 * ```ts
 * import { createEnv } from "@tmrp/env";
 * import { vercel } from "@tmrp/env/presets";
 * import * as z from "zod";
 *
 * export const env = createEnv({
 *   ...vercel,
 *   DATABASE_URL: z.url(),
 * });
 * ```
 *
 * @module
 */

import type { StandardSchemaV1 } from "./lib/standard-schema.js";

type Optional<T> = StandardSchemaV1<unknown, T | undefined>;

/** Suggests the documented values, but allows others that a platform may add. */
type OneOf<TKnown extends string> = Optional<(string & {}) | TKnown>;

const optional = <T>(parse: (value: string) => T): Optional<T> => ({
  "~standard": {
    validate: (value) => {
      const text = String(value ?? "");

      return { value: text === "" ? undefined : parse(text) };
    },
    vendor: "@tmrp/env",
    version: 1,
  },
});

const text = optional((value) => value);

/** `false` for `"false"` and `"0"`, and `true` for any other value. */
const flag = optional((value) => !["0", "false"].includes(value.toLowerCase()));

/**
 * Coolify.
 *
 * @see https://coolify.io/docs/applications/configuration/environment-variables
 */
export const coolify = {
  COOLIFY_BRANCH: text,
  COOLIFY_CONTAINER_NAME: text,
  COOLIFY_FQDN: text,
  COOLIFY_RESOURCE_UUID: text,
  COOLIFY_URL: text,
  HOST: text,
  PORT: text,
  SOURCE_COMMIT: text,
};

/**
 * Fly.io Machines.
 *
 * @see https://fly.io/docs/machines/runtime-environment/
 */
export const fly = {
  FLY_ALLOC_ID: text,
  FLY_APP_NAME: text,
  FLY_IMAGE_REF: text,
  FLY_MACHINE_ID: text,
  FLY_MACHINE_VERSION: text,
  FLY_PRIVATE_IP: text,
  FLY_PROCESS_GROUP: text,
  FLY_PUBLIC_IP: text,
  FLY_REGION: text,
  FLY_VM_MEMORY_MB: text,
  PRIMARY_REGION: text,
};

/**
 * Netlify builds. Functions only receive `SITE_ID`, `SITE_NAME` and `URL`.
 *
 * @see https://docs.netlify.com/build/configure-builds/environment-variables/#read-only-variables
 */
export const netlify = {
  ACCOUNT_ID: text,
  BRANCH: text,
  BUILD_ID: text,
  CACHED_COMMIT_REF: text,
  COMMIT_REF: text,
  CONTEXT: text as OneOf<
    "branch-deploy" | "deploy-preview" | "dev" | "production"
  >,
  DEPLOY_ID: text,
  DEPLOY_PRIME_URL: text,
  DEPLOY_URL: text,
  HEAD: text,
  INCOMING_HOOK_BODY: text,
  INCOMING_HOOK_TITLE: text,
  INCOMING_HOOK_URL: text,
  NETLIFY: flag,
  NETLIFY_PREVIEW_SERVER: flag,
  PULL_REQUEST: flag,
  REPOSITORY_URL: text,
  REVIEW_ID: text,
  SITE_ID: text,
  SITE_NAME: text,
  URL: text,
};

/**
 * Railway.
 *
 * @see https://docs.railway.com/variables/reference#railway-provided-variables
 */
export const railway = {
  RAILWAY_DEPLOYMENT_ID: text,
  RAILWAY_ENVIRONMENT_ID: text,
  RAILWAY_ENVIRONMENT_NAME: text,
  RAILWAY_GIT_AUTHOR: text,
  RAILWAY_GIT_BRANCH: text,
  RAILWAY_GIT_COMMIT_MESSAGE: text,
  RAILWAY_GIT_COMMIT_SHA: text,
  RAILWAY_GIT_REPO_NAME: text,
  RAILWAY_GIT_REPO_OWNER: text,
  RAILWAY_PRIVATE_DOMAIN: text,
  RAILWAY_PROJECT_ID: text,
  RAILWAY_PROJECT_NAME: text,
  RAILWAY_PUBLIC_DOMAIN: text,
  RAILWAY_REPLICA_ID: text,
  RAILWAY_REPLICA_REGION: text,
  RAILWAY_SERVICE_ID: text,
  RAILWAY_SERVICE_NAME: text,
  RAILWAY_SNAPSHOT_ID: text,
  RAILWAY_TCP_APPLICATION_PORT: text,
  RAILWAY_TCP_PROXY_DOMAIN: text,
  RAILWAY_TCP_PROXY_PORT: text,
  RAILWAY_VOLUME_MOUNT_PATH: text,
  RAILWAY_VOLUME_NAME: text,
};

/**
 * Render.
 *
 * @see https://render.com/docs/environment-variables
 */
export const render = {
  IS_PULL_REQUEST: flag,
  RENDER: flag,
  RENDER_CPU_COUNT: text,
  RENDER_DISCOVERY_SERVICE: text,
  RENDER_EXTERNAL_HOSTNAME: text,
  RENDER_EXTERNAL_URL: text,
  RENDER_GIT_BRANCH: text,
  RENDER_GIT_COMMIT: text,
  RENDER_GIT_REPO_SLUG: text,
  RENDER_INSTANCE_ID: text,
  RENDER_SERVICE_ID: text,
  RENDER_SERVICE_NAME: text,
  RENDER_SERVICE_TYPE: text as OneOf<
    "cron" | "pserv" | "static" | "web" | "worker"
  >,
  RENDER_WEB_CONCURRENCY: text,
  WEB_CONCURRENCY: text,
};

/**
 * Vercel. Requires "Enable access to System Environment Variables" in the
 * project settings. `VERCEL_URL`, `VERCEL_BRANCH_URL` and
 * `VERCEL_PROJECT_PRODUCTION_URL` don't include `https://`.
 *
 * @see https://vercel.com/docs/environment-variables/system-environment-variables
 */
export const vercel = {
  CI: flag,
  VERCEL: flag,
  VERCEL_AUTOMATION_BYPASS_SECRET: text,
  VERCEL_BRANCH_URL: text,
  VERCEL_DEPLOYMENT_ID: text,
  VERCEL_ENV: text as OneOf<"development" | "preview" | "production">,
  VERCEL_GIT_COMMIT_AUTHOR_LOGIN: text,
  VERCEL_GIT_COMMIT_AUTHOR_NAME: text,
  VERCEL_GIT_COMMIT_MESSAGE: text,
  VERCEL_GIT_COMMIT_REF: text,
  VERCEL_GIT_COMMIT_SHA: text,
  VERCEL_GIT_PREVIOUS_SHA: text,
  VERCEL_GIT_PROVIDER: text,
  VERCEL_GIT_PULL_REQUEST_ID: text,
  VERCEL_GIT_REPO_ID: text,
  VERCEL_GIT_REPO_OWNER: text,
  VERCEL_GIT_REPO_SLUG: text,
  VERCEL_HASH_SALT: text,
  VERCEL_OIDC_TOKEN: text,
  VERCEL_PROJECT_ID: text,
  VERCEL_PROJECT_NAME: text,
  VERCEL_PROJECT_PRODUCTION_URL: text,
  VERCEL_REGION: text,
  VERCEL_SKEW_PROTECTION_ENABLED: flag,
  VERCEL_TARGET_ENV: text as OneOf<"development" | "preview" | "production">,
  VERCEL_URL: text,
};

/**
 * Vite's own `import.meta.env` values, for `createImportMetaEnv`.
 *
 * @see https://vite.dev/guide/env-and-mode#built-in-constants
 */
export const vite = {
  BASE_URL: text,
  DEV: flag,
  MODE: text,
  PROD: flag,
  SSR: flag,
};
