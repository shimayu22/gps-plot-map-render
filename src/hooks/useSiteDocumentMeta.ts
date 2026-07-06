import { useEffect } from "react";
import { siteConfig } from "../config/site";

export function useSiteDocumentMeta() {
  useEffect(() => {
    document.title = siteConfig.siteName;

    if (!siteConfig.siteUrl) {
      return;
    }

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = siteConfig.siteUrl;
  }, []);
}
