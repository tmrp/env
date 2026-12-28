import { isVercelEdge } from "../../../lib/detect-runtime.js";
import { readNodeEnv } from "../../node/lib/read-node-env.js";

export const readVercelEdgeEnv = (env: string) =>
  isVercelEdge() ? readNodeEnv(env) : undefined;
