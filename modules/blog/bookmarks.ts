export type Bookmark = {
  title: string;
  href: string;
  category: string;
  date?: string;
};

export function sourcesFromMarkdown(body: string): Bookmark[] {
  const items: Bookmark[] = [];
  const source = /^\[([^\]\n]+)\]\((https:\/\/\S+)\) · (\d{4}-\d\d-\d\d) · ([^\r\n]{1,32})$/gm;
  for (const [, title, href, date, category] of body.matchAll(source)) {
    if (URL.canParse(href)) items.push({ title, href, date, category: category.trim() });
  }
  return items;
}

export function uniqueBookmarks(items: Bookmark[]) {
  const seen = new Set<string>();
  return items.filter(({ href }) => {
    if (seen.has(href)) return false;
    seen.add(href);
    return true;
  });
}

export function parseSaved(value: string | null): Bookmark[] {
  const items: unknown = JSON.parse(value ?? "[]");
  if (!Array.isArray(items)) throw Error("Invalid bookmark list");
  return uniqueBookmarks(items.filter((item) =>
    item && typeof item.title === "string" && typeof item.category === "string" &&
    typeof item.href === "string" && /^(?:https:\/\/|\/(?:blog|learn)\/)/.test(item.href) &&
    (item.date === undefined || typeof item.date === "string")
  ));
}
