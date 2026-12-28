import { getBunEnv } from "../../../lib/detect-runtime.js";
import { readRecordEnv } from "../../record/lib/read-record-env.js";

export const readBunEnv = (env: string) => {
  const bunEnv = getBunEnv();

  return bunEnv && readRecordEnv(env, bunEnv);
};
