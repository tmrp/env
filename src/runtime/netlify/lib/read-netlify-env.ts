import { isNetlify } from "../../../lib/detect-runtime.js";
import { readNodeEnv } from "../../node/lib/read-node-env.js";

export const readNetlifyEnv = (env: string) =>
  isNetlify() ? readNodeEnv(env) : undefined;
