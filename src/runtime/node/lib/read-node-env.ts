import { getNodeEnv } from "../../../lib/detect-runtime.js";
import { readRecordEnv } from "../../record/lib/read-record-env.js";

export const readNodeEnv = (env: string) => {
  const nodeEnv = getNodeEnv();

  return nodeEnv && readRecordEnv(env, nodeEnv);
};
