import { getGlobalRecord } from "../../../lib/detect-runtime.js";
import { readRecordEnv } from "../../record/lib/read-record-env.js";

export const readCloudflareEnv = (env: string) => {
  const record = getGlobalRecord("__CLOUDFLARE_ENV__");

  return record && readRecordEnv(env, record);
};
