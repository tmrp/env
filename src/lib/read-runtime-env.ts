import { readRecordEnv } from "../runtime/record/lib/read-record-env.js";
import {
  getBunEnv,
  getDenoEnv,
  getGlobalRecord,
  getNodeEnv,
  isVercelEdge,
} from "./detect-runtime.js";

export const readRuntimeEnv = (env: string): unknown => {
  const bunEnv = getBunEnv();

  if (bunEnv) {
    return readRecordEnv(env, bunEnv);
  }

  // Netlify and Vercel Edge also provide their variables on `process.env`.
  const nodeEnv = getNodeEnv();

  if (nodeEnv) {
    return readRecordEnv(env, nodeEnv);
  }

  if (isVercelEdge()) {
    return undefined;
  }

  const denoEnv = getDenoEnv();

  if (denoEnv) {
    return denoEnv.get(env) ?? undefined;
  }

  const record =
    getGlobalRecord("__CLOUDFLARE_ENV__") ??
    getGlobalRecord("__IMPORT_META_ENV__") ??
    getGlobalRecord("__APP_CONFIG__") ??
    getGlobalRecord("__ENV__");

  return record && readRecordEnv(env, record);
};
