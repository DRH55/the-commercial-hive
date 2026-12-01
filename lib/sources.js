import { externalUrl } from "./data";

export const MAX_SOURCES = 10;

// Only ever link to normal web addresses, whatever is stored.
export function safeLink(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

// Tidies the rows from the form: drops empty ones, adds https:// to links, and
// reports a problem in plain words instead of saving something broken.
export function cleanSources(rows) {
  const sources = [];
  for (const row of rows || []) {
    const title = (row.title || "").trim();
    const rawUrl = (row.url || "").trim();
    if (!title && !rawUrl) continue;
    let url = null;
    if (rawUrl) {
      url = safeLink(externalUrl(rawUrl));
      if (!url || !/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(url)) {
        return { error: `"${rawUrl}" doesn't look like a web link. Check it, or clear the link box.` };
      }
    }
    if (title.length > 300) return { error: "Please keep each source name under 300 characters." };
    sources.push(url ? { title: title || url, url } : { title });
  }
  if (sources.length > MAX_SOURCES) return { error: `Please list no more than ${MAX_SOURCES} sources.` };
  return { sources };
}
