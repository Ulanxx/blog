import { getCurrentUser } from "@/providers/auth/session";
import type { SiteConfig } from "@/modules/site";
import { Masthead } from "./masthead";

export async function SiteHeader({ site, alternateHref }: { site: SiteConfig; alternateHref?: string }) {
  const user = await getCurrentUser().catch(() => null);
  return <Masthead brand={site.name} account={user?.name} alternateHref={alternateHref} />;
}
