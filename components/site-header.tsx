import { getCurrentUser } from "@/providers/auth/session";
import type { SiteConfig } from "@/modules/site";
import { Masthead } from "./masthead";

export async function SiteHeader({ site }: { site: SiteConfig }) {
  const user = await getCurrentUser().catch(() => null);
  return <Masthead brand={site.name} account={user?.name} admin={user?.role === "admin"} />;
}
