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

const DEFAULT_SITE_NAME = "GPS ルート地図";
const DEFAULT_SITE_TAGLINE = "走った道を、地図に";

export const siteConfig = {
  siteName: readEnvText("VITE_SITE_NAME", DEFAULT_SITE_NAME),
  siteTagline: readEnvText("VITE_SITE_TAGLINE", DEFAULT_SITE_TAGLINE),
  siteUrl: readOptionalUrl("VITE_SITE_URL"),
  githubUrl: import.meta.env.VITE_GITHUB_URL?.trim() || null,
  githubHeading: import.meta.env.VITE_GITHUB_HEADING?.trim() || "GitHub",
  amazonLinks: parseAmazonLinkSlots(import.meta.env),
};

function readEnvText(key: keyof ImportMetaEnv, fallback: string): string {
  const raw = import.meta.env[key];
  if (typeof raw !== "string") {
    return fallback;
  }
  const trimmed = raw.trim();
  return trimmed || fallback;
}

function readOptionalUrl(key: keyof ImportMetaEnv): string | null {
  const raw = import.meta.env[key];
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  return trimmed.replace(/\/+$/, "");
}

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
