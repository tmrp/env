import { getDenoEnv } from "../../../lib/detect-runtime.js";

export const readDenoEnv = (env: string) => getDenoEnv()?.get(env) ?? undefined;
