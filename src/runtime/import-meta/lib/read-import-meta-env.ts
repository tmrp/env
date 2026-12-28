import { getGlobalRecord } from "../../../lib/detect-runtime.js";
import { readRecordEnv } from "../../record/lib/read-record-env.js";

export const readImportMetaEnv = (env: string) => {
  const record = getGlobalRecord("__IMPORT_META_ENV__");

  return record && readRecordEnv(env, record);
};
