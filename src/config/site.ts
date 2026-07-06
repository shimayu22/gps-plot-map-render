export type AmazonLink = {
  label: string;
  url: string;
};

const AMAZON_LINK_KEYS = [
  "VITE_AMAZON_LINK_1",
  "VITE_AMAZON_LINK_2",
  "VITE_AMAZON_LINK_3",
  "VITE_AMAZON_LINK_4",
] as const;

export const siteConfig = {
  githubUrl: import.meta.env.VITE_GITHUB_URL?.trim() || null,
  githubHeading: import.meta.env.VITE_GITHUB_HEADING?.trim() || "GitHub",
  amazonLinks: parseAmazonLinkSlots(import.meta.env),
};

function parseAmazonLinkSlots(env: ImportMetaEnv): AmazonLink[] {
  const links: AmazonLink[] = [];

  for (const key of AMAZON_LINK_KEYS) {
    const link = parseAmazonLinkEntry(env[key]);
    if (link) {
      links.push(link);
    }
  }

  return links;
}

function parseAmazonLinkEntry(raw: string | undefined): AmazonLink | null {
  if (!raw?.trim()) {
    return null;
  }

  const separator = raw.indexOf("|");
  if (separator === -1) {
    return null;
  }

  const label = raw.slice(0, separator).trim();
  const url = raw.slice(separator + 1).trim();
  if (!label || !/^https?:\/\//i.test(url)) {
    return null;
  }

  return { label, url };
}

export function hasAmazonLinks(): boolean {
  return siteConfig.amazonLinks.length > 0;
}
