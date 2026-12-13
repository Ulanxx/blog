import { getServerEnv } from "@/config/env";

export function getFeaturesConfig() {
  const env = getServerEnv();
  return {
    comments: env.FEATURE_COMMENTS,
    assignments: env.FEATURE_ASSIGNMENTS,
  } as const;
}

export type FeatureName = keyof ReturnType<typeof getFeaturesConfig>;
