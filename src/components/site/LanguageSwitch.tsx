import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";
import "./LanguageSwitch.css";

type SiteLanguage = "sk" | "en";
const HOME_LANGUAGE_PATHS = { sk: "/", en: "/en/dog-daycare-kosice" } as const;
const LABELS = { sk: "Slovenčina", en: "English" } as const;

function LanguageFlag({ language }: { language: SiteLanguage }) {
  return (
    <svg aria-hidden="true" focusable="false" className="site-language-flag" viewBox="0 0 30 30">
      {language === "sk" ? <>
        <path fill="#fff" d="M0 0h30v10H0z" />
        <path fill="#0b4ea2" d="M0 10h30v10H0z" />
        <path fill="#ee1c25" d="M0 20h30v10H0z" />
        <path fill="#ee1c25" stroke="#fff" strokeWidth=".8" d="M6 7.5h11.5v6.2c0 3.8-2.4 6.1-5.75 8.3C8.4 19.8 6 17.5 6 13.7z" />
        <path fill="#fff" d="M11 9h1.5v2.05h2v1.2h-2v1.02h2.75v1.2H12.5v3H11v-3H8.25v-1.2H11v-1.02H9v-1.2h2z" />
        <path fill="#0b4ea2" d="M6.9 16.7c1.7-1.7 2.7-1.3 3.3-.5 1-1.75 2.4-1.75 3.3 0 .7-.8 1.7-1.2 3.4.5-1 2.4-3 3.9-5.15 5.3-2.15-1.4-3.85-3-4.85-5.3Z" />
      </> : <>
        <path fill="#012169" d="M0 0h30v30H0z" />
        <path stroke="#fff" strokeWidth="5.6" d="m0 0 30 30m0-30L0 30" />
        <path stroke="#c8102e" strokeWidth="2" d="m-1 1 16 15m0-2 16 15M31 1 15 16m0-2L-1 29" />
        <path stroke="#fff" strokeWidth="9" d="M15 0v30M0 15h30" />
        <path stroke="#c8102e" strokeWidth="5.5" d="M15 0v30M0 15h30" />
      </>}
    </svg>
  );
}

/** Native disclosure with a real route link, including in the prerendered HTML. */
export function LanguageSwitch({ language, source = "language_switch", paths = HOME_LANGUAGE_PATHS, mobile = false, upward = false }: {
  language: SiteLanguage;
  source?: string;
  paths?: Readonly<Record<SiteLanguage, string>> | undefined;
  mobile?: boolean;
  upward?: boolean;
}) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const code = language === "en" ? "sk" : "en";
  const label = language === "en" ? "Website language" : "Jazyk webu";
  useEffect(() => {
    const closeOutside = (event: Event) => {
      const current = disclosure.current;
      if (current?.open && !current.contains(event.target as Node)) current.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, []);
  return (
    <details key={language} ref={disclosure} data-language-switch={language} data-language-upward={upward || undefined}
      className={mobile ? "site-language-switch site-language-switch-mobile" : "site-language-switch"}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.open = false;
        trigger.current?.focus();
      }}>
      <summary ref={trigger} aria-label={label + ": " + LABELS[language]}>
        <span className="site-language-pill">
          <LanguageFlag language={language} />
          <span>{language.toUpperCase()}</span>
          <ChevronDown className="site-language-chevron" aria-hidden="true" />
        </span>
      </summary>
      <Link to={paths[code]} preload="intent" activeOptions={{ exact: true }} lang={code} hrefLang={code}
        aria-label={LABELS[code]}
        onClick={(event) => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          void trackCookielessInteraction("nav_click", source + "_" + code, language);
          if (disclosure.current) disclosure.current.open = false;
        }} className="site-language-option">
        <LanguageFlag language={code} />
        <span>{code.toUpperCase()}</span>
      </Link>
    </details>
  );
}
