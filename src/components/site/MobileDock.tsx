import { miniPreviewEnabled, miniInterestHref } from "@/lib/mini-intake-preview";
import { MINI_SECTION_ID } from "@/lib/mini-intake-contract";
import { FormDialog } from "./FormDialog";
import { FIRST_VISIT_HEADING, FIRST_VISIT_SUBHEADING, LeadStepForm } from "./LeadStepForm";
import { LanguageSwitch } from "./LanguageSwitch";
import { DockContactDialog, type DockContactPanel } from "./DockContactDialog";
import "./MobileDockHomeOrange.css";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import { ArrowUp, Dog, Facebook, FilePenLine, Heart, House, Instagram, MapPin, Menu, MessageCircle, Package, Phone, ShieldCheck, Star, Tag, Users, X } from "lucide-react";
import { publicRasterLogoSources } from "@/lib/public-responsive-images";
import sidebarLogo from "@/assets/logo-home-sidebar.svg";
import { ChvostikovoPaw } from "./ChvostikovoPaw";
import { PHONE_PRETTY, PHONE, INSTAGRAM, FACEBOOK, MAP_LINK, DAYCARE_APPLICATION_PATHS } from "@/content/site";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";

type DockLanguage = "sk" | "en";
type DockVariant = "main" | "lead" | "puppy" | "dog-sitting" | "en";

type MobileDockProps = {
  language?: DockLanguage;
  variant?: DockVariant;
  desktopHome?: boolean;
  standaloneHome?: boolean;
  applicationPage?: boolean;
  onApplicationOpen?: () => void;
  onInterestOpen?: () => void;
  desktopInterestOpen?: boolean;
  subpage?: { heading: string; path: string; sections: { id: string; label: string; href?:string }[];
    languagePaths?: Readonly<Record<DockLanguage, string>>; visit: () => void };

};

export function MobileDock({ language = "sk", variant = "main", desktopHome = false, standaloneHome = false, applicationPage=false, onApplicationOpen, onInterestOpen, desktopInterestOpen, subpage }: MobileDockProps) {
  const english = language === "en";
  const applicationHref=DAYCARE_APPLICATION_PATHS[language], languagePaths=applicationPage?DAYCARE_APPLICATION_PATHS:subpage?.languagePaths;
  const homeDock = variant === "main" || variant === "en" || !!subpage;
  const skHomeSurface = desktopHome && variant === "main" && !english;
  const homeSidebar = desktopHome && homeDock;
  const marketing = !homeDock;
  const oneRow = desktopHome && homeDock;
  // Product/article shells inherit the main chrome. Local-section and campaign navigation stay separate.
  const useMainNavigation = oneRow && (!subpage || standaloneHome);
  const homePath = subpage?.path ?? (variant === "lead" ? "/psia-skolka-kosice"
    : variant === "puppy" ? "/psia-skolka-pre-steniatka"
    : variant === "dog-sitting" ? "/strazenie-psov-kosice"
    : english ? "/en/dog-daycare-kosice" : "/");
  const [menuOpen, setMenuOpen] = useState(false);
  const [contactPanel, setContactPanel] = useState<DockContactPanel>(null);
  const [visitOpen, setVisitOpen] = useState(false);
  const visitButtonRef = useRef<HTMLButtonElement>(null);
  const contactButtonRef = useRef<HTMLButtonElement>(null);
  const [activeSection, setActiveSection] = useState("top");
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navigatingRef = useRef(false);

  // Keep the prominent enquiry as the middle slot on landing pages.
  // Other links follow the actual section order on each route.
  const sections = variant === "lead"
    ? [{ id: "lead-pricing", label: "Cenník", icon: Tag },
       { id: "lead-first-visit", label: "Ako to funguje", icon: House },
       { id: "interest", label: "Mám záujem o škôlku", icon: FilePenLine },
       { id: "lead-benefits", label: "Prečo my?", icon: Heart }]
    : variant === "puppy"
    ? [{ id: "puppy-benefits", label: "Prečo my?", icon: Heart },
       { id: "puppy-pricing", label: "Cenník", icon: Tag },
       { id: "interest", label: "Mám záujem o škôlku", icon: FilePenLine },
       { id: "puppy-first-visit", label: "Ako to funguje", icon: House }]
    : variant === "dog-sitting"
    ? [{ id: "dog-sitting-why", label: "Prečo my?", icon: Heart },
       { id: "dog-sitting-first-visit", label: "Prvá návšteva", icon: House },
       { id: "interest", label: "Mám záujem o škôlku", icon: FilePenLine },
       { id: "dog-sitting-pricing", label: "Cenník", icon: Tag }]
    : english
    ? [{ id: "top", label: "Home", icon: House },
       { id: "about", label: "About", icon: Users },
       { id: "pricing", label: "Prices", icon: Tag },
       { id: "requirements", label: "Rules", icon: Heart },
       { id: "spaces", label: "Facilities", icon: House }]
    : [{ id: "top", label: "Domov", icon: House },
       { id: "prva-navsteva", label: "Ako to funguje", icon: House },
       { id: "o-nas", label: "O nás", icon: Users },
       { id: "cennik", label: "Cenník", icon: Tag },
       { id: "podmienky", label: "Podmienky", icon: Heart },
       { id: "priestory", label: "Priestory", icon: House },
       { id: "produkty", label: "Produkty", icon: Package }];

  // Return arrow: hide while moving down; show on upward scroll or after stopping.
  // Reuse the existing section listener without adding a second scroll subscription.
  useEffect(() => {
    let frame = 0;
    let idleTimer = 0;
    let anchorY = Math.max(0, window.scrollY);
    const updateActiveSection = () => {
      if (window.location.pathname.replace(/\/$/, "") !== homePath.replace(/\/$/, "")) {
        setActiveSection("");
        return;
      }
      if (skHomeSurface && !subpage) {
        const center = window.innerHeight / 2;
        const section = [...document.querySelectorAll<HTMLElement>("main[data-marketing-section-rhythm] > :is(section, div)")].find(el => {
          const box = el.getBoundingClientRect();
          return box.height > 0 && box.top <= center && box.bottom > center;
        });
        const desktopForm = section?.querySelector("#home-hero-inline-form")?.getBoundingClientRect();
        const isForm = section?.matches("[data-first-visit-inline-form], #home-hero-interest, #kontakt")
          || (desktopForm && desktopForm.top <= center && desktopForm.bottom > center);
        const desktop = window.innerWidth >= 1024;
        const visitDetails = desktop && section?.querySelector("[data-home-visit-details]");
        const inVisitDetails = visitDetails && visitDetails.getBoundingClientRect().top <= center;
        setActiveSection(isForm ? "intro_visit" : inVisitDetails ? visitDetails.id : section?.id || "");
        return;
      }
      let active = homeDock ? "" : "top";
      let lastTop = -Infinity;
      const reviewId = english ? "more-reviews" : "recenzie-dalsie";
      const sectionIds = (subpage?.sections ?? sections).map(section => section.id);
      if(subpage) sectionIds.push("starostlivost");
      if (skHomeSurface) sectionIds.push("steniatka");
      if (desktopHome && homeDock && window.innerWidth >= 1024) {
        sectionIds.push(reviewId);
        if (english) sectionIds.push("en-benefits", "en-regular-benefits", "care", "aria-puppy-check", "en-what-is-daycare", "en-introductory-visit", "en-day-at-daycare", "en-review-archive");
      }
      if (oneRow) sectionIds.push(variant === "en" ? "en-first-visit" : "priestory", "faq");
      if(miniPreviewEnabled&&oneRow) sectionIds.push(MINI_SECTION_ID);
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        const top = el?.getBoundingClientRect().top;
        if (top !== undefined && top <= window.innerHeight * 0.34 && top >= lastTop) {
          active = id;
          lastTop = top;
        }
      }
      setActiveSection(active);
    };
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY); // iOS overscroll cannot trigger the arrow
      const delta = y - anchorY;
      const eligible = !homeDock && window.location.pathname.replace(/\/$/, "") === homePath.replace(/\/$/, "") &&
        y > Math.max(420, window.innerHeight * 0.75) &&
        !document.querySelector('[data-form-dialog], [role="dialog"][data-state="open"]');
      if (Math.abs(delta) >= 6) {
        anchorY = y;
        window.clearTimeout(idleTimer);
        if (!eligible) {
          setShowBackToTop(false);
        } else if (delta > 0) {
          // Hide during downward motion, then reveal after the user stops.
          setShowBackToTop(false);
          idleTimer = window.setTimeout(() => {
            const stillEligible = window.scrollY > Math.max(420, window.innerHeight * 0.75) &&
              !document.querySelector('[data-form-dialog], [role="dialog"][data-state="open"]');
            setShowBackToTop(stillEligible);
          }, 350);
        } else {
          // Immediately available on upward scrolling, then stays visible at rest.
          setShowBackToTop(true);
        }
      } else if (!eligible) {
        window.clearTimeout(idleTimer);
        setShowBackToTop(false);
      }
      updateActiveSection();
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const onResize = () => {
      anchorY = Math.max(0, window.scrollY);
      setShowBackToTop(false);
      onScroll();
    };
    updateActiveSection();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(idleTimer);
    };
  }, [homePath, variant, homeDock, desktopHome, skHomeSurface, oneRow, english, subpage]);

  const go = (event: MouseEvent<HTMLAnchorElement>, href: string, fromMenu = false, preserveDockSource = false) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const destination = new URL(href, window.location.href);
    const samePage = destination.pathname.replace(/\/$/, "") === window.location.pathname.replace(/\/$/, "");
    if ((homeDock || oneRow) && samePage && !destination.search) destination.search = window.location.search;
    // Preserve the historical navigation source when the HOME shortcut stays on-page.
    const puppyShortcut = variant === "main" && (destination.pathname === "/psia-skolka-pre-steniatka/" ||
      (skHomeSurface && destination.pathname === "/" && destination.hash === "#steniatka"));
    // The opening hub anchor is now explicit, but retain the existing
    // navigation analytics identity for the same destination/return-to-top.
    const approachOpening = destination.pathname.replace(/\/$/, "") === "/v-com-je-chvostikovo-ine" && destination.hash === "#nas-pristup";
    const targetId = (puppyShortcut ? "aria-puppy-check" : approachOpening ? (samePage ? "top" : "v-com-je-chvostikovo-ine") : destination.hash.slice(1) || (destination.pathname.replace(/\/$/, "") === homePath.replace(/\/$/, "") ? "top" : destination.pathname.split("/").filter(Boolean).join("_")))
      .replace(/[^a-z0-9_-]/gi, "").slice(0, 70);
    const desktop = (desktopHome || oneRow) && window.innerWidth >= 1024;
    const source = desktop ? `desktop_nav_${variant}_${targetId}` : `mobile_${fromMenu && !preserveDockSource ? "menu" : "dock"}_${variant}_${targetId}`;
    void trackCookielessInteraction("nav_click", source, language);
    // Keep Pixel/GA4 interests separate from cookieless navigation and from successful leads.
    // The old header pricing link was measured, but the new dock lives outside <header>.
    if (!fromMenu && (targetId === "cennik" || targetId.endsWith("-pricing") || targetId === "pricing")) {
      trackMarketingInteraction("view_pricing", source);
    } else if (!fromMenu && targetId === "starostlivost") {
      trackMarketingInteraction("view_care", source);
    }
    if (fromMenu) {
      navigatingRef.current = true;
      setMenuOpen(false);
    }
    const execute = () => {
      if (destination.pathname.replace(/\/$/, "") !== window.location.pathname.replace(/\/$/, "") || destination.search !== window.location.search) {
        window.location.assign(destination.pathname + destination.search + destination.hash);
        return;
      }
      const target = document.getElementById(destination.hash.slice(1) || "top");
      if (homeDock && !destination.hash) window.history.replaceState(window.history.state, "", destination.pathname + destination.search);
      else window.history.pushState(window.history.state, "", destination.pathname + destination.search + destination.hash);
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      if (target) {
        const top = destination.hash ? window.scrollY + target.getBoundingClientRect().top - 8 : 0;
        window.scrollTo({ top: Math.max(0, top), behavior });
        if(miniPreviewEnabled&&destination.hash==="#"+MINI_SECTION_ID)target.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});
      } else {
        window.scrollTo({ top: 0, behavior });
      }
      navigatingRef.current = false;
    };
    // Restore Radix's background scroll lock before navigating.
    if (fromMenu) window.requestAnimationFrame(() => window.requestAnimationFrame(execute));
    else execute();
  };

  const backToTop = () => {
    // A navigation click, not a Lead or form submission. Historical Domov events remain separate.
    void trackCookielessInteraction("nav_click", `mobile_dock_${variant}_back_to_top`, language);
    setShowBackToTop(false);
    // Clear an existing section hash so refresh does not return to the old anchor.
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  };

  const openApplication = () => {
    if (menuOpen) setMenuOpen(false);
    if (english && onApplicationOpen) {
      void trackCookielessInteraction("nav_click", desktopHome && window.innerWidth >= 1024 ? "desktop_nav_en_application" : "mobile_dock_en_application", language);
      onApplicationOpen();
    } else if (marketing) {
      // SK landing pages already track enquiries in their route callback.
      if (english) void trackCookielessInteraction("inquiry_cta", "en_mobile_dock", "en");
      onInterestOpen?.();
    } else {
      void trackCookielessInteraction("nav_click", desktopHome && window.innerWidth >= 1024 ? "desktop_nav_main_application" : "mobile_dock_main_application", language);
      onApplicationOpen?.();
    }
  };

  // Marketing landings keep their conversion actions and section links locally.
  const marketingExtra = variant === "lead"
    ? [{ label: "Ako to funguje", href: homePath + "#lead-first-visit" }]
    : variant === "puppy"
    ? [{ label: "Ako to funguje", href: homePath + "#puppy-first-visit" }]
    : variant === "dog-sitting"
    ? [{ label: "Prvá návšteva", href: homePath + "#dog-sitting-first-visit" }]
    : [{ label: "How it works", href: homePath + "#en-first-visit" }];

  // Keep the main menu short; no duplicated dock links or footer actions.
  const homeMenuEntries = english ? [
    {label:"About", icon:Users, href:homePath+"#about", mobileOnly:true},
    {label:"Have a puppy?", icon:Dog, href:homePath+"#aria-puppy-check"},
    ...(desktopHome ? [{label:"Why choose us?", icon:Heart, href:"/en/what-makes-chvostikovo-different/#en-benefits", desktopOnly:true}] : []),
    ...(desktopHome ? [{label:"Facilities", icon:House, href:homePath+"#spaces", desktopOnly:true}] : []),
    {label:"FAQ", icon:MessageCircle, href:homePath+"#faq"},
    ...(desktopHome ? [{label:"Reviews", icon:Star, href:homePath+"#more-reviews", desktopOnly:true}] : []),
  ] : [
    {label:"Ako to funguje", icon:House, href:"/#prva-navsteva"},
    ...(desktopHome ? [{label:"Priestory škôlky", icon:House, href:"/#priestory", desktopOnly:true}] : []),
    {label:"Máte šteniatko?", icon:Dog, href:skHomeSurface ? "/#steniatka" : "/psia-skolka-pre-steniatka/"},
    {label:"Časté otázky", icon:MessageCircle, href:"/#faq"},
    ...(desktopHome ? [{label:"Recenzie", icon:Star, href:"/#recenzie-dalsie", desktopOnly:true}] : []),
  ];
  const menuEntries = [
    ...marketingExtra,
    { label: "Podmienky", href: variant === "lead" ? homePath + "#lead-requirements" : "/#podmienky" },
    { label: "O nás", href: "/#o-nas" },
    { label: "Produkty", href: "/produkty" },
    { label: "Časté otázky", href: "/#faq" },
    { label: "Kontakt", href: "/#kontakt" },
    { label: "Škôlka pre šteniatka", href: "/psia-skolka-pre-steniatka" },
  ];


  const mobileLanguage = (
    <div className="site-mobile-language-row" data-mobile-language>
      <LanguageSwitch mobile language={language} paths={languagePaths}
        source={(oneRow || homeDock ? "mobile_dock_" : "mobile_menu_") + variant + "_language"} />
    </div>
  );

  if (oneRow) {
    const prices = english ? "pricing" : "cennik";
    const how = english ? "en-first-visit" : standaloneHome ? "ako-prihlasit-psika" : "prva-navsteva";
    const spaces = english ? "spaces" : "priestory";
    const puppyHref = english ? "/en/puppy-daycare-kosice/" : "/psia-skolka-pre-steniatka/";
    const mainHref = english ? "/en/dog-daycare-kosice/" : "/";
    const skMainSections = [
      {id:"co-je-psia-skolka",label:"Čo je psia škôlka?"},{id:"ako-prihlasit-psika",label:"Ako prihlásiť psíka"},
      {id:"preco-chvostikovo",label:"V čom sme iní"},{id:"recenzie",label:"Recenzie"},{id:"o-nas",label:"Kto sa postará o psíkov"},{id:"starostlivost",label:"Ako sa postaráme"},
      {id:"prva-navsteva",label:"Úvodná návšteva"},{id:"vyhody-skolky",label:"Výhody škôlky"},{id:"den-v-psej-skolke",label:"Deň v škôlke"},
      {id:"cennik",label:"Cenník"},{id:"podmienky",label:"Podmienky"},{id:"priestory",label:"Priestory"},{id:"faq",label:"Časté otázky"},
    ];
    const skHomeSections = standaloneHome ? skMainSections : [
      {id:"co-je-psia-skolka",label:"Čo je psia škôlka?"},{id:"prva-navsteva",label:"Ako prihlásiť psíka"},{id:"priebeh-uvodnej-navstevy",label:"Úvodná návšteva"},{id:"cennik",label:"Cenník"},
      {id:"preco-chvostikovo",label:"Prečo Chvostíkovo?"},{id:"o-nas",label:"Kto sa bude starať"},{id:"starostlivost",label:"Ako sa postaráme"},{id:"den-v-psej-skolke",label:"Deň v psej škôlke"},
      {id:"podmienky",label:"Podmienky"},{id:"priestory",label:"Priestory"},{id:"faq",label:"Časté otázky"},
    ];
    const hub="/v-com-je-chvostikovo-ine/";
    const skDestinations:Record<string,string>={"preco-chvostikovo":hub+"#nas-pristup","recenzie":hub+"#recenzie","o-nas":hub+"#o-nas","starostlivost":hub+"#starostlivost","prva-navsteva":hub+"#priebeh-uvodnej-navstevy","vyhody-skolky":hub+"#vyhody-skolky","den-v-psej-skolke":hub+"#den-v-psej-skolke","priestory":"/priestory-skolky/"};
    const enHub="/en/what-makes-chvostikovo-different/";
    const enDestinations:Record<string,string>={"en-benefits":enHub+"#en-benefits","en-review-archive":enHub+"#en-review-archive","more-reviews":enHub+"#en-review-archive","about":enHub+"#about","care":enHub+"#care","en-introductory-visit":enHub+"#en-introductory-visit","en-regular-benefits":enHub+"#en-regular-benefits","en-day-at-daycare":enHub+"#en-day-at-daycare","spaces":"/en/daycare-facilities/"};
    const mainSectionHref = (id:string) => english ? enDestinations[id] ?? mainHref+"#"+id : skDestinations[id] ?? mainHref+"#"+id;
    const sectionHref = (id:string) => standaloneHome ? mainSectionHref(id) : subpage?.sections.find(section=>section.id===id)?.href ?? homePath+"#"+id;
    const sidebarActive=(id:string)=> {
      if(!hydrated||!standaloneHome)return activeSection===id;
      const path=window.location.pathname.replace(/\/$/,"");
      const destination=new URL(sectionHref(id),window.location.href);
      if(path==="/priestory-skolky")return id==="priestory";
      if(path==="/en/daycare-facilities")return id==="spaces";
      if(path===enHub.replace(/\/$/,""))return (id==="en-benefits"&&["en-benefits","top",""].includes(activeSection))||(destination.pathname.replace(/\/$/,"")===path&&destination.hash.slice(1)===activeSection&&!!destination.hash);
      if(path===hub.replace(/\/$/,""))return (id==="preco-chvostikovo"&&["nas-pristup","top",""].includes(activeSection))||
        (destination.pathname.replace(/\/$/,"")===path&&destination.hash.slice(1)===activeSection&&!!destination.hash);
      if(path===applicationHref.replace(/\/$/,""))return false;
      return activeSection===id||(id==="recenzie"&&activeSection==="recenzie-dalsie");
    };
    const secondary = subpage ? subpage.sections.map(({id,label})=>({href:sectionHref(id),label,mobile:true})) : skHomeSurface ? [
      ...skHomeSections.filter(({id}) => !["steniatka", "cennik", "faq"].includes(id)).map(({id, label}) => ({href: sectionHref(id), label, mobile: false})),
      { href: "/#recenzie-dalsie", label: "Recenzie", mobile: false },
      { href: "/produkty", label: "Produkty", mobile: false },
    ] : [
      ...(english?[{href:homePath+"#en-what-is-daycare",label:"What is dog daycare?",mobile:true},{href:homePath+"#en-first-visit",label:"How to enrol",mobile:true},{href:sectionHref("en-benefits"),label:"Why choose us?",mobile:true},{href:sectionHref("en-introductory-visit"),label:"Introductory visit",mobile:true},{href:sectionHref("en-regular-benefits"),label:"Daycare benefits",mobile:true},{href:sectionHref("care"),label:"How we care",mobile:true},{href:sectionHref("en-day-at-daycare"),label:"A day at daycare",mobile:true}]:[{href:homePath+"#"+how,label:"Ako to funguje",mobile:true}]),
      { href: sectionHref(spaces), label: english ? "Facilities" : "Priestory", mobile: true },
      { href: sectionHref(english?"about":"o-nas"), label: english ? "About" : "O nás" },
      { href: sectionHref(english?"en-review-archive":"recenzie-dalsie"), label: english ? "Reviews" : "Recenzie" },
      { href: english ? homePath + "#requirements" : "/#podmienky", label: english ? "Rules" : "Podmienky" },
      ...(!english ? [{ href: "/produkty", label: "Produkty" }] : []),
    ];
    const application = () => {
      navigatingRef.current = true;
      openApplication();
    };
    const item = (id: string, label: string, Icon: typeof House, desktopOnly = false) => {
      const href = id === "top" ? (standaloneHome?mainHref:homePath) : sectionHref(id);
      const currentPath=hydrated?window.location.pathname.replace(/\/$/,""):"";
      const fullHub=english?"/en/what-makes-chvostikovo-different":"/v-com-je-chvostikovo-ine";
      const fullSpaces=english?"/en/daycare-facilities":"/priestory-skolky";
      const active=standaloneHome?(activeSection===id||((id===(english?"en-benefits":"preco-chvostikovo")&&currentPath===fullHub)||(id===spaces&&currentPath===fullSpaces))):activeSection===id;
      return <a key={id} href={href} data-one-row-desktop-only={desktopOnly || undefined}
        aria-current={active ? "location" : undefined}
        className={"mobile-dock-item" + (active ? " is-active" : "")}
        onClick={(event) => go(event, href)}>
        <Icon size={18} strokeWidth={1.9} aria-hidden="true" /><span>{label}</span>
      </a>;
    };
    const about = english ? "about" : "o-nas";
    const rules = english ? "requirements" : "podmienky";
    const contactLabel = english ? "Contact" : "Kontakt";
    const aboutLabel = english ? "What makes us different" : "V čom sme iní";
    const visitLabel = standaloneHome ? (english?"Apply for daycare":"Chcem prihlásiť psíka") : english ? "Free introductory visit" : FIRST_VISIT_HEADING;
    const menuProduct = useMainNavigation ? secondary.find(({ href }) => href === "/produkty") : undefined;
    const displayedSecondary = secondary.filter(({ href }) => !useMainNavigation || ![homePath + "#" + about, homePath + "#" + rules, menuProduct?.href].includes(href));
    const spacesIndex = displayedSecondary.findIndex(({ href }) => href === sectionHref(spaces));
    const moreSplit = spacesIndex < 0 ? displayedSecondary.length : spacesIndex;
    const secondaryLinks = (items: typeof displayedSecondary) => items.map(({ href, label, mobile }) => (
      <a key={href} href={href} data-one-row-mobile-only={mobile || undefined} onClick={(event) => go(event, href, true, homeDock)}>{label}</a>
    ));
    const visitFromMenu = () => {
      navigatingRef.current = true;
      setMenuOpen(false);
      void trackCookielessInteraction("inquiry_cta", english ? "en_mobile_menu_visit" : "home_mobile_menu_visit", language);
      if (english) {
        void trackCookielessInteraction("nav_click", "mobile_dock_en_first_visit_form", language);
        requestAnimationFrame(() => requestAnimationFrame(() => onInterestOpen?.()));
      } else {
        visitButtonRef.current = menuButtonRef.current;
        requestAnimationFrame(() => requestAnimationFrame(() => setVisitOpen(true)));
      }
    };
    const openContact = () => {
      if (menuOpen) {
        navigatingRef.current = true;
        setMenuOpen(false);
      }
      void trackCookielessInteraction("nav_click", `${window.innerWidth >= 1024 ? "desktop_nav" : "mobile_dock"}_${variant}_contact_open`, language);
      setContactPanel("contact");
    };
    const sidebarItems = english ? [
      {id:"en-what-is-daycare",label:"What is dog daycare?"},{id:"en-first-visit",label:"How to enrol"},
      {id:"en-benefits",label:"Our approach"},{id:"en-review-archive",label:"Reviews"},{id:"about",label:"Who will look after the dogs"},{id:"care",label:"How we care for your dog"},
      {id:"en-introductory-visit",label:"Introductory visit"},{id:"en-regular-benefits",label:"Daycare benefits"},{id:"en-day-at-daycare",label:"A day at daycare"},
      {id:"pricing",label:"Prices"},{id:"requirements",label:"Admission requirements"},{id:"spaces",label:"Facilities"},{id:"faq",label:"FAQ"},
    ] : skHomeSections;
    const sidebarProducts = [
      { href: "/stojan-na-misky-pre-psa", label: "Stojany na misky" },
      { href: "/target-na-cvicenie-pre-psov", label: "Targety na cvičenie" },
    ];
    const groupedHome = useMainNavigation;
    const howIds = new Set(english ? ["en-what-is-daycare", "en-first-visit"] : ["co-je-psia-skolka", standaloneHome?"ako-prihlasit-psika":"prva-navsteva"]);
    const topIds=new Set([prices,english?"requirements":"podmienky",spaces,"faq"]);
    const aboutRows=sidebarItems.filter(({id})=>!howIds.has(id)&&!topIds.has(id));
    const topRows=sidebarItems.filter(({id})=>topIds.has(id));
    const menuRows=(rows:typeof sidebarItems)=>rows.map(({id,label})=><a key={id} href={sectionHref(id)} aria-current={sidebarActive(id)?"location":undefined} onClick={event=>go(event,sectionHref(id),true,homeDock)}>{label}</a>);
    const sidebarLinks = (rows: typeof sidebarItems) => rows.map(({id,label}) => <li key={id}>
      <a href={sectionHref(id)} onClick={event => go(event, sectionHref(id))}
        data-sidebar-pricing={id === prices || undefined} data-sidebar-key={id === prices || id === (english ? "requirements" : "podmienky") || undefined}
        aria-current={sidebarActive(id) ? "location" : undefined}><span className="chv-sidebar-caption">{label}</span></a>
    </li>);
    const sidebarApplication = standaloneHome ? null : <li><button type="button" onClick={application}>{english ? "Daycare application" : "Prihláška do škôlky"}</button></li>;
    const sidebarContact = <li><button type="button" data-sidebar-contact aria-haspopup="dialog" aria-expanded={contactPanel === "contact"}
      onClick={event => { contactButtonRef.current = event.currentTarget; openContact(); }}>{contactLabel}</button></li>;
    // Route-local puppy/dog-sitting navigation still has its own entries; all
    // shared main destinations are canonical, never a guess at a local anchor.
    const mainItems = english ? sidebarItems : skMainSections;
    const mainHowIds = new Set(english ? ["en-what-is-daycare", "en-first-visit"] : ["co-je-psia-skolka", "ako-prihlasit-psika"]);
    const mainSidebarLinks = (rows:typeof sidebarItems) => rows.map(({id,label})=><li key={id}><a href={mainSectionHref(id)} onClick={event=>go(event,mainSectionHref(id))}>{label}</a></li>);
    const mainTopLinks=mainItems.filter(({id})=>topIds.has(id));
    return <>
      {mobileLanguage}
      {homeSidebar && <nav data-home-sidebar={language} data-home-sidebar-grouped={groupedHome || undefined} aria-label={english ? "Main navigation" : "Hlavná navigácia"}>
        <a className="chv-sidebar-logo" href={mainHref} aria-label={english ? "Chvostíkovo home" : "Chvostíkovo – domov"} onClick={event => go(event, mainHref)}>
          <img src={sidebarLogo} alt="Chvostíkovo" width={2005} height={400} />
        </a>
        <div className="chv-sidebar-scroll">
          {subpage && !standaloneHome ? <>
            <a className="chv-sidebar-branch" data-subpage-heading href={homePath} onClick={event => go(event, homePath)}>{subpage.heading}</a>
            <ul className="chv-sidebar-links" data-subpage-sections>{subpage.sections.map(({id,label}) => <li key={id}><a href={sectionHref(id)} onClick={event => go(event, sectionHref(id))} aria-current={activeSection === id ? "location" : undefined}>{label}</a></li>)}</ul>
            <details className="chv-sidebar-fold" data-subpage-main-topics>
              <summary className="chv-sidebar-branch">{english ? "Dog daycare" : "Psia škôlka"}</summary>
              <ul className="chv-sidebar-links">{mainSidebarLinks(mainItems.filter(({id})=>mainHowIds.has(id)))}</ul>
            </details>
            <details className="chv-sidebar-fold" data-subpage-main-about>
              <summary className="chv-sidebar-branch">{aboutLabel}</summary>
              <ul className="chv-sidebar-links">{mainSidebarLinks(mainItems.filter(({id})=>!mainHowIds.has(id)&&!topIds.has(id)))}</ul>
            </details>
            <div data-sidebar-top-level>
              {mainTopLinks.map(({id,label})=><a key={id} className="chv-sidebar-branch" data-sidebar-pricing={id===prices||undefined} href={mainSectionHref(id)} onClick={event=>go(event,mainSectionHref(id))}>{label}</a>)}
              <button type="button" className="chv-sidebar-branch" data-sidebar-contact aria-haspopup="dialog" aria-expanded={contactPanel==="contact"} onClick={event=>{contactButtonRef.current=event.currentTarget;openContact();}}>{contactLabel}</button>
            </div>
          </> : <>
          {groupedHome ? <>
            <h2 className="chv-sidebar-group" data-sidebar-home id="chv-sidebar-daycare">{english ? "Dog daycare" : "Psia škôlka"}</h2>
            <ul className="chv-sidebar-links" data-sidebar-topics aria-labelledby="chv-sidebar-daycare">
              {sidebarLinks(sidebarItems.filter(({id}) => howIds.has(id)))}{sidebarApplication}
            </ul>
            <h2 className="chv-sidebar-group" id="chv-sidebar-about">{aboutLabel}</h2>
            <ul className="chv-sidebar-links" data-sidebar-about aria-labelledby="chv-sidebar-about">
              {sidebarLinks(aboutRows)}
            </ul>
            <div data-sidebar-top-level>
              {topRows.map(({id,label})=><a key={id} className="chv-sidebar-branch" data-sidebar-pricing={id===prices||undefined} href={sectionHref(id)} onClick={event=>go(event,sectionHref(id))} aria-current={sidebarActive(id)?"location":undefined}>{label}</a>)}
              <button type="button" className="chv-sidebar-branch" data-sidebar-contact aria-haspopup="dialog" aria-expanded={contactPanel==="contact"} onClick={event=>{contactButtonRef.current=event.currentTarget;openContact();}}>{contactLabel}</button>
            </div>
          </> : <>
            <a className="chv-sidebar-branch" data-sidebar-home href={homePath} onClick={event => go(event, homePath)}
              aria-current={activeSection === "top" ? "location" : undefined}><span className="chv-sidebar-caption">{english ? "Dog daycare" : "Psia škôlka"}</span></a>
            <ul className="chv-sidebar-links" data-sidebar-topics>{sidebarLinks(sidebarItems)}{sidebarContact}{sidebarApplication}</ul>
          </>}
          {useMainNavigation && <a className="chv-sidebar-branch" data-sidebar-puppy href={puppyHref} onClick={event => go(event, puppyHref)}>{english ? "Have a puppy?" : "Máte šteniatko?"}</a>}
          </>}
          {subpage && !standaloneHome ? <details className="chv-sidebar-fold">
            <summary className="chv-sidebar-branch">{english ? "Products" : "Produkty"}</summary>
            <ul className="chv-sidebar-links">
              {sidebarProducts.map(({href,label},i) => <li key={href}><a href={href}>{english ? ["Bowl stands (SK)","Training targets (SK)"][i] : label}</a></li>)}
            </ul>
          </details> : (!english || standaloneHome) && <>
            {groupedHome ? <h2 className="chv-sidebar-group" id="chv-sidebar-products">{english?"Products":"Produkty"}</h2> :
              <a className="chv-sidebar-branch" href="/produkty" onClick={event => go(event, "/produkty")}>Produkty</a>}
            <ul className="chv-sidebar-links" aria-label="Produkty">
              {sidebarProducts.map(({href,label},i) => <li key={href}><a href={href} onClick={event => go(event, href)}>{english?["Bowl stands (SK)","Training targets (SK)"][i]:label}</a></li>)}
            </ul>
          </>}
          {miniPreviewEnabled ? <a href={miniInterestHref(language)} className="chv-sidebar-mini" data-sidebar-mini aria-current={activeSection===MINI_SECTION_ID?"location":undefined} onClick={event=>go(event,miniInterestHref(language))}>{english?"Daycare for small breeds":"Psia škôlka pre malé plemená"}</a> : <Popover.Root>
            <Popover.Trigger type="button" className="chv-sidebar-mini" data-sidebar-mini>{english ? "Daycare for small breeds" : "Psia škôlka pre malé plemená"}</Popover.Trigger>
            <Popover.Portal>
              <Popover.Content side="right" align="center" sideOffset={10} collisionPadding={14}
                className="chv-sidebar-mini-popover" aria-label={english ? "Chvostíkovo mini status" : "Stav Chvostíkovo mini"}>
                <Popover.Arrow className="chv-sidebar-mini-arrow" />
                {english ? "Coming soon" : "Pripravujeme"}
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>}
        </div>
        {subpage && !standaloneHome ? <button type="button" className="chv-sidebar-visit" data-sidebar-visit aria-haspopup="dialog" onClick={subpage.visit}>{visitLabel}</button> : standaloneHome ? <a href={applicationHref} className="chv-sidebar-visit" data-sidebar-visit onClick={event=>go(event,applicationHref)}>{visitLabel}</a> : english ? <button type="button" className="chv-sidebar-visit" data-sidebar-visit aria-expanded={desktopInterestOpen}
          aria-controls={desktopInterestOpen ? "home-hero-inline-form" : undefined} onClick={() => {
            void trackCookielessInteraction("nav_click", "desktop_nav_en_first_visit_form", language);
            void trackCookielessInteraction("inquiry_cta", "en_sidebar_visit", language);
            onInterestOpen?.();
          }}>Free introductory visit</button> :
        <button type="button" className="chv-sidebar-visit" data-sidebar-visit aria-haspopup="dialog" aria-expanded={visitOpen}
          onClick={event => { void trackCookielessInteraction("inquiry_cta", "home_sidebar_visit", language); visitButtonRef.current = event.currentTarget; setVisitOpen(true); }}>{FIRST_VISIT_HEADING}</button>}
        <div className="chv-sidebar-footer">
          <LanguageSwitch upward language={language} paths={languagePaths} source={"mobile_dock_" + variant + "_language"} />
          <a className="chv-sidebar-phone" href={"tel:" + PHONE}>{PHONE_PRETTY}</a>
          <a className="chv-sidebar-address" href={MAP_LINK} target="_blank" rel="noopener noreferrer">
            <MapPin size={15} aria-hidden="true" /><span>Poľská 6, Košice</span>
          </a>
        </div>
        <div data-sidebar-paws aria-hidden="true">
          {["top-[8%] left-[5%] size-9 -rotate-12", "top-[24%] right-[9%] size-8 rotate-[18deg]",
            "top-[40%] left-[46%] size-6 -rotate-[24deg]", "top-[55%] left-[10%] size-7 rotate-[26deg]",
            "top-[66%] right-[5%] size-6 rotate-[10deg]", "bottom-[17%] right-[17%] size-9 -rotate-[18deg]",
            "bottom-[5%] left-[39%] size-7 rotate-12"].map(paw =>
              <ChvostikovoPaw key={paw} outline className={"absolute " + paw} />)}
        </div>
      </nav>}
      <DialogPrimitive.Root open={menuOpen} onOpenChange={(open) => {
        if (open) navigatingRef.current = false;
        setMenuOpen(open);
      }}>
        <nav className="mobile-dock" data-one-row-dock data-subpage-dock={subpage ? true : undefined} data-variant={variant} data-home-dock={homeDock || undefined} data-sk-home-dock={skHomeSurface || undefined}
          data-true-home-dock={useMainNavigation || undefined} data-seven-item-dock={standaloneHome||undefined} data-desktop-home-dock data-desktop-floating="true" data-hydrated={hydrated ? "true" : "false"}
          aria-label={english ? "Main navigation" : "Hlavná navigácia"}>
          <div className="mobile-dock-bar">
            <img data-desktop-dock-logo {...publicRasterLogoSources} alt="Chvostíkovo" width={108} height={26} />
            {subpage && !standaloneHome ? <>
              {subpage.sections.slice(0,4).map(({id,label},i)=>item(id,label,[Dog,Users,Tag,MessageCircle][i]!))}
              <a href={mainHref} className="mobile-dock-item" data-subpage-main onClick={event => go(event,mainHref)}><House size={18} aria-hidden="true"/><span>{english ? "Main website" : "Hlavná stránka"}</span></a>
            </> : <>
            {item("top", english ? "Home" : "Domov", House)}
            {item(how, standaloneHome?(english?"How to enrol":"Ako prihlásiť"):(english?"How it works":"Ako to funguje"), standaloneHome?FilePenLine:Users, !standaloneHome)}
            {item(prices, english ? "Prices" : "Cenník", Tag)}
            {standaloneHome&&item(english?"en-benefits":"preco-chvostikovo",english?"Why us?":"V čom sme iní",Heart)}
            {item(spaces, english ? "Facilities" : "Priestory", standaloneHome?MapPin:House, !standaloneHome)}
            {skHomeSurface && !useMainNavigation && <button type="button" data-dock-visit-trigger aria-haspopup="dialog"
              aria-expanded={visitOpen} aria-current={activeSection === "intro_visit" ? "location" : undefined}
              onClick={event => { visitButtonRef.current = event.currentTarget; setVisitOpen(true); }} className="mobile-dock-item dock-visit-action">
              <span data-dock-visit-mobile>Bezplatná <span>úvodná návšteva</span></span>
            </button>}
            {useMainNavigation && !standaloneHome && item(about, english ? "About" : "O nás", Users)}
            {useMainNavigation && !standaloneHome && item(rules, english ? "Rules" : "Podmienky", ShieldCheck)}
            <button type="button" data-dock-contact-trigger aria-haspopup="dialog"
              aria-expanded={contactPanel === "contact"} onClick={event => { contactButtonRef.current = event.currentTarget; openContact(); }}
              className={"mobile-dock-item" + (contactPanel === "contact" ? " is-active" : "")}>
              <Phone size={18} aria-hidden="true" /><span>{contactLabel}</span>
            </button>
            {!useMainNavigation && !skHomeSurface && item("faq", english ? "FAQ" : "Časté otázky", MessageCircle)}
            <DialogPrimitive.Trigger asChild>
              <button ref={menuButtonRef} type="button" className={"mobile-dock-item" + (menuOpen ? " is-active" : "")}
                onClick={() => { if (!menuOpen) void trackCookielessInteraction("nav_click", `${window.innerWidth >= 1024 ? "desktop_nav" : "mobile_dock"}_${variant}_menu_open`, language); }}>
                <Menu size={18} aria-hidden="true" /><span>Menu</span>
              </button>
            </DialogPrimitive.Trigger>
            </>}
          </div>
        </nav>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="mobile-dock-overlay one-row-overlay" />
          <DialogPrimitive.Content className="mobile-dock-menu one-row-menu" data-home-more={useMainNavigation || undefined} onCloseAutoFocus={(event) => {
            if (navigatingRef.current) event.preventDefault();
          }}>
            <div className="mobile-dock-menu-heading">
              <DialogPrimitive.Title className="mobile-dock-menu-title font-display text-xl font-bold text-forest">Menu</DialogPrimitive.Title>
              <DialogPrimitive.Close type="button" aria-label={english ? "Close menu" : "Zavrieť menu"} className="mobile-dock-menu-close"><X size={20} aria-hidden="true" /></DialogPrimitive.Close>
            </div>
            <DialogPrimitive.Description className="sr-only">{english ? "More daycare pages" : "Ďalšie stránky škôlky"}</DialogPrimitive.Description>
            <div className="mobile-dock-menu-links">
              <div className="one-row-menu-featured">
                {standaloneHome ? <a href={applicationHref} className="one-row-menu-application" onClick={event=>go(event,applicationHref,true,true)}>{visitLabel}</a> : <button type="button" className="one-row-menu-application" onClick={application}>
                  {!useMainNavigation && <FilePenLine size={18} aria-hidden="true" />}{english ? "Apply" : "Prihláška do škôlky"}
                </button>}
                <a className="one-row-menu-puppy" href={puppyHref} onClick={(event) => go(event, puppyHref, true, homeDock)}>
                  {!useMainNavigation && <Dog size={18} aria-hidden="true" />}{english ? "Have a puppy?" : "Máte šteniatko?"}
                </a>
              </div>
              {standaloneHome ? <div data-home-menu-columns data-home-menu-grouped>
                <div data-home-menu-column="primary">
                  <h3 data-home-menu-group="daycare">{english?"Dog daycare":"Psia škôlka"}</h3>
                  {menuRows(sidebarItems.filter(({id})=>howIds.has(id)))}
                  <h3 data-home-menu-group="about">{aboutLabel}</h3>
                  {menuRows(aboutRows)}
                </div>
                <div data-home-menu-column="secondary" data-home-menu-top-level>
                  {menuRows(topRows)}
                  <button type="button" data-home-menu-contact aria-haspopup="dialog" onClick={()=>{contactButtonRef.current=menuButtonRef.current;navigatingRef.current=true;setMenuOpen(false);requestAnimationFrame(()=>requestAnimationFrame(openContact));}}>{contactLabel}</button>
                  <a data-home-menu-products href="/produkty" onClick={event=>go(event,"/produkty",true,homeDock)}>{english?"Products (SK)":"Produkty"}</a>
                  {miniPreviewEnabled ? <a data-home-menu-small href={miniInterestHref(language)} aria-current={activeSection===MINI_SECTION_ID?"location":undefined} onClick={event=>go(event,miniInterestHref(language),true,homeDock)}>{english?"Daycare for small breeds":"Psia škôlka pre malé plemená"}</a> : <details data-home-menu-small><summary>{english?"Daycare for small breeds":"Psia škôlka pre malé plemená"}</summary><p>{english?"Coming soon":"Pripravujeme"}</p></details>}
                </div>
              </div> : useMainNavigation ? <div data-home-menu-columns>
                <div data-home-menu-column="primary">{secondaryLinks(displayedSecondary.slice(0, moreSplit))}</div>
                <div data-home-menu-column="secondary">
                  {secondaryLinks(displayedSecondary.slice(moreSplit))}
                  <a href={homePath + "#faq"} onClick={(event) => go(event, homePath + "#faq", true, homeDock)}>
                    {english ? "FAQ" : "Časté otázky"}
                  </a>
                  <button type="button" data-home-menu-contact aria-haspopup="dialog" onClick={() => {
                    contactButtonRef.current = menuButtonRef.current;
                    navigatingRef.current = true;
                    setMenuOpen(false);
                    requestAnimationFrame(() => requestAnimationFrame(openContact));
                  }}>{contactLabel}</button>
                  {menuProduct && <a data-home-menu-products href={menuProduct.href} onClick={(event) => go(event, menuProduct.href, true, homeDock)}>{menuProduct.label}</a>}
                </div>
              </div> : <>
                {secondaryLinks(displayedSecondary)}
                {skHomeSurface && !subpage && <a href={homePath + "#faq"} onClick={(event) => go(event, homePath + "#faq", true, homeDock)}>
                  {english ? "FAQ" : "Časté otázky"}
                </a>}
              </>}
              {useMainNavigation && !standaloneHome && <button type="button" data-home-menu-visit aria-haspopup={english ? undefined : "dialog"} onClick={visitFromMenu}>
                {visitLabel}
              </button>}
            </div>
            {useMainNavigation && <div className="one-row-menu-brand" data-home-menu-brand>
              <img src={sidebarLogo} alt="Chvostíkovo" width={2005} height={400} />
            </div>}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
      <DockContactDialog language={language} panel={contactPanel} onPanelChange={setContactPanel} triggerRef={contactButtonRef} />
      {skHomeSurface && <FormDialog open={visitOpen} onOpenChange={setVisitOpen} title={FIRST_VISIT_HEADING}
        subtitle={FIRST_VISIT_SUBHEADING} visitSheet returnFocusRef={visitButtonRef}>
        <LeadStepForm sharedVisit surface="nav_modal" compact trackingSource="home_bottom_nav_visit" />
      </FormDialog>}
    </>;
  }

  return (
    <>
      {mobileLanguage}
      <nav className="mobile-dock" data-variant={variant} data-home-dock={homeDock || undefined} data-sk-home-dock={skHomeSurface || undefined} data-desktop-home-dock={desktopHome && homeDock || undefined} data-hydrated={hydrated ? "true" : "false"} aria-label={english ? "Main navigation" : "Hlavná navigácia"}>
        {!homeDock && <button
            type="button"
            className="mobile-dock-back-top"
            data-visible={hydrated && showBackToTop && !menuOpen ? "true" : "false"}
            disabled={!hydrated || !showBackToTop || menuOpen}
            aria-label={english ? "Back to top" : "Späť hore"}
            title={english ? "Back to top" : "Späť hore"}
            onClick={backToTop}
          >
            <ArrowUp aria-hidden="true" size={21} strokeWidth={2.1} />
          </button>}
        <div className="mobile-dock-bar">
          {desktopHome && homeDock && <img data-desktop-dock-logo {...publicRasterLogoSources} alt="Chvostíkovo" className="hidden lg:block" />}
          {homeDock && <div className="mobile-dock-compact-menu" data-home-menu>
            <div className="mobile-dock-compact-links">
              {homeMenuEntries.map(({href,label,icon:Icon,...entry}) => <a key={href} href={href} data-desktop-only-shortcut={"desktopOnly" in entry ? true : undefined} data-mobile-only-shortcut={"mobileOnly" in entry ? true : undefined} aria-current={activeSection && href.endsWith("#" + activeSection) ? "location" : undefined} onClick={event => go(event, href)}><Icon size={17} strokeWidth={1.9} aria-hidden="true" /><span>{label}</span></a>)}
            </div>
            <a data-home-dock-phone className="mobile-dock-compact-phone" href={"tel:" + PHONE} aria-label={english ? "Call Chvostíkovo" : "Zavolať do Chvostíkova"} data-tracking-source={english ? "en_mobile_dock_phone" : "home_mobile_dock_phone"} onClick={() => void trackCookielessInteraction("phone_click", english ? "en_mobile_dock_phone" : "home_mobile_dock_phone", language)}><Phone size={19} strokeWidth={1.9} aria-hidden="true" /></a>
          </div>}
          {sections.map(({ id, icon: Icon, label }) => id === "interest" ? (
            <button key={id} type="button" className="mobile-dock-item mobile-dock-apply" onClick={openApplication}>
              <Icon aria-hidden="true" size={19} strokeWidth={2} />
              <span>{label}</span>
            </button>
          ) : id === "prva-navsteva" ? null : (
            <a
              href={id === "produkty" && !marketing ? "/produkty" : homePath + (id === "top" ? "" : "#" + id)}
              key={id}
              data-desktop-only-home-item={homeDock && (id === "about" || id === "o-nas") || undefined}
              data-mobile-only-home-item={homeDock && (id === "spaces" || id === "priestory") || undefined}
              aria-current={activeSection === id ? "location" : undefined}
              aria-label={id === "starostlivost" ? label : undefined}
              className={"mobile-dock-item" + (activeSection === id ? " is-active" : "")}
              onClick={(event) => go(event, id === "produkty" && !marketing ? "/produkty" : homePath + (id === "top" ? "" : "#" + id))}
            >
              <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
              <span>
                {id === "starostlivost" ? (
                  <>
                    <span className="mobile-dock-label-long">{label}</span>
                    <span className="mobile-dock-label-short" aria-hidden="true">Starostl.</span>
                  </>
                ) : label}
              </span>
            </a>
          ))}
          {!marketing && (
            <button type="button" className="mobile-dock-item mobile-dock-apply" onClick={openApplication}>
              <FilePenLine aria-hidden="true" size={19} strokeWidth={2} />
              <span>{english ? "Apply" : "Prihláška"}</span>
            </button>
          )}
          {!homeDock && <DialogPrimitive.Root open={menuOpen} onOpenChange={(open) => { if (open) navigatingRef.current = false; setMenuOpen(open); }}>
            <DialogPrimitive.Trigger asChild>
              <button ref={menuButtonRef} type="button" aria-label={english ? "Open menu" : "Otvoriť menu"} className={"mobile-dock-item" + (menuOpen ? " is-active" : "")} aria-expanded={menuOpen}
                  onClick={() => {
                    if (!menuOpen) void trackCookielessInteraction("nav_click", `mobile_dock_${variant}_menu_open`, language);
                  }}>
                <Menu aria-hidden="true" size={19} strokeWidth={2} />
                <span>{english ? "Menu" : "Menu"}</span>
              </button>
            </DialogPrimitive.Trigger>
            <DialogPrimitive.Portal>
              <DialogPrimitive.Overlay className="mobile-dock-overlay" />
              <DialogPrimitive.Content
                className="mobile-dock-menu"
                onCloseAutoFocus={(event) => {
                  if (navigatingRef.current) event.preventDefault();
                }}
              >
                <div className="mobile-dock-menu-heading">
                  <DialogPrimitive.Title className="mobile-dock-menu-title font-display text-xl font-bold text-forest">
                    {english ? "Menu" : "Menu"}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Close type="button" aria-label={english ? "Close menu" : "Zavrieť menu"} className="mobile-dock-menu-close">
                    <X aria-hidden="true" size={22} />
                  </DialogPrimitive.Close>
                </div>
                <DialogPrimitive.Description className="sr-only">
                  {english ? "Other pages and contact options" : "Ďalšie stránky a kontaktné možnosti"}
                </DialogPrimitive.Description>
                <div className="mobile-dock-menu-links">
                  {menuEntries.map((entry) => (
                    <a key={entry.href} href={entry.href} onClick={(event) => go(event, entry.href, true)}>{entry.label}</a>
                  ))}
                </div>
                <div className="mobile-dock-menu-actions" aria-label={english ? "Contact and social links" : "Kontakt a sociálne siete"}>
                  <a
                    href={"tel:" + PHONE}
                    aria-label={english ? "Call Chvostíkovo" : "Zavolať Chvostíkovu"}
                    title={english ? "Call us" : "Zavolajte nám"}
                    data-tracking-source={english ? "en_mobile_dock_menu" : "mobile_dock_menu"}
                    onClick={() => {
                      void trackCookielessInteraction("phone_click", english ? "en_mobile_dock_menu" : "mobile_dock_menu", language);
                      void trackCookielessInteraction("nav_click", "mobile_menu_" + variant + "_phone", language);
                    }}
                  >
                    <Phone aria-hidden="true" size={20} />
                  </a>
                  <a
                    href={INSTAGRAM}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={english ? "Chvostíkovo on Instagram (new tab)" : "Chvostíkovo na Instagrame (nová karta)"}
                    title="Instagram"
                    onClick={() => {
                      void trackCookielessInteraction("nav_click", "mobile_menu_" + variant + "_instagram", language);
                    }}
                  >
                    <Instagram aria-hidden="true" size={20} />
                  </a>
                  <a
                    href={FACEBOOK}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={english ? "Chvostíkovo on Facebook (new tab)" : "Chvostíkovo na Facebooku (nová karta)"}
                    title="Facebook"
                    onClick={() => {
                      void trackCookielessInteraction("nav_click", "mobile_menu_" + variant + "_facebook", language);
                    }}
                  >
                    <Facebook aria-hidden="true" size={20} />
                  </a>
                </div>
                <a href={homePath} aria-label="Chvostíkovo" className="mobile-dock-menu-logo" onClick={() => { void trackCookielessInteraction("nav_click", "mobile_menu_" + variant + "_top", language); }}>
                  <img {...publicRasterLogoSources} alt="Chvostíkovo" />
                </a>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          </DialogPrimitive.Root>}
        </div>
      </nav>
    </>
  );
}
