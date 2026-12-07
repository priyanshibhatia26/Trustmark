import React, { createContext, useContext, useEffect, useState, useMemo } from "react";
import type { EmbedResult, ExtractResult, CompareResult, SteganalysisResult } from "../api";

export type ThemeMode = "light" | "dark" | "system";

export type SessionEmbed = EmbedResult & {
  coverFilename?: string;
  messageSnippet?: string;
  timestamp: string;
};

export type SessionExtract = ExtractResult & {
  stegoFilename?: string;
  timestamp: string;
};

export type SessionCompare = CompareResult & {
  coverFilename?: string;
  stegoFilename?: string;
  timestamp: string;
};

export type SessionSteganalysis = SteganalysisResult & {
  filename?: string;
  timestamp: string;
};

interface TrustMarkContextType {
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  setTheme: (mode: ThemeMode) => void;
  cycleTheme: () => void;
  latestEmbed: SessionEmbed | null;
  setLatestEmbed: (val: SessionEmbed | null) => void;
  latestExtract: SessionExtract | null;
  setLatestExtract: (val: SessionExtract | null) => void;
  latestCompare: SessionCompare | null;
  setLatestCompare: (val: SessionCompare | null) => void;
  latestSteganalysis: SessionSteganalysis | null;
  setLatestSteganalysis: (val: SessionSteganalysis | null) => void;
  lastGeneratedStegoFile: File | null;
  setLastGeneratedStegoFile: (file: File | null) => void;
}

const TrustMarkContext = createContext<TrustMarkContextType | undefined>(undefined);

export function TrustMarkProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const stored = localStorage.getItem("trustmark-theme") as ThemeMode | null;
      if (stored === "light" || stored === "dark" || stored === "system") {
        return stored;
      }
    } catch {
      /* ignore */
    }
    return "system";
  });

  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const resolvedTheme: "light" | "dark" = useMemo(() => {
    if (theme === "system") {
      return systemDark ? "dark" : "light";
    }
    return theme;
  }, [theme, systemDark]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", resolvedTheme);
    try {
      localStorage.setItem("trustmark-theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme, resolvedTheme]);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
  };

  const cycleTheme = () => {
    setThemeState((current) => {
      if (current === "light") return "dark";
      if (current === "dark") return "system";
      return "light";
    });
  };

  const [latestEmbed, setLatestEmbed] = useState<SessionEmbed | null>(null);
  const [latestExtract, setLatestExtract] = useState<SessionExtract | null>(null);
  const [latestCompare, setLatestCompare] = useState<SessionCompare | null>(null);
  const [latestSteganalysis, setLatestSteganalysis] = useState<SessionSteganalysis | null>(null);
  const [lastGeneratedStegoFile, setLastGeneratedStegoFile] = useState<File | null>(null);

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      cycleTheme,
      latestEmbed,
      setLatestEmbed,
      latestExtract,
      setLatestExtract,
      latestCompare,
      setLatestCompare,
      latestSteganalysis,
      setLatestSteganalysis,
      lastGeneratedStegoFile,
      setLastGeneratedStegoFile,
    }),
    [
      theme,
      resolvedTheme,
      latestEmbed,
      latestExtract,
      latestCompare,
      latestSteganalysis,
      lastGeneratedStegoFile,
    ]
  );

  return <TrustMarkContext.Provider value={value}>{children}</TrustMarkContext.Provider>;
}

export function useTrustMark() {
  const ctx = useContext(TrustMarkContext);
  if (!ctx) {
    throw new Error("useTrustMark must be used within TrustMarkProvider");
  }
  return ctx;
}

