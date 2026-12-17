"use client";

import { useEffect, useState } from "react";
import {
  SITE_SETTINGS_EVENT,
  createDefaultSettings,
  loadSiteSettings,
  type SiteSettings,
} from "@/lib/site-settings";

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(createDefaultSettings);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setSettings(loadSiteSettings());
    sync();
    setReady(true);
    window.addEventListener(SITE_SETTINGS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SITE_SETTINGS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return { settings, ready };
}
