import { redirect } from "next/navigation";

import { getServerEnv } from "@/config/env";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const env = getServerEnv();
  const login = new URL("/login", env.AUTH_SSO_URL ?? "https://auth.zmzai.cloud");
  login.searchParams.set("next", env.APP_URL);
  redirect(login.toString());
}
