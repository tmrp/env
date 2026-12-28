import { getGlobalRecord } from "../../../lib/detect-runtime.js";
import { readRecordEnv } from "../../record/lib/read-record-env.js";

export const readBrowserEnv = (env: string) => {
  const record =
    getGlobalRecord("__APP_CONFIG__") ?? getGlobalRecord("__ENV__");

  return record && readRecordEnv(env, record);
};
