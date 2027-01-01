import { useEffect, useState } from "react";
import { MapPin, Mail, Phone, Clock, Instagram, Facebook } from "lucide-react";
import { publicRasterLogoSources } from "@/lib/public-responsive-images";
import bellarisFooterLogo from "@/assets/bellaris-footer-credit.svg";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";
import { PHONE, PHONE_PRETTY, EMAIL, MAP_LINK, INSTAGRAM, FACEBOOK, APPLICATION_TITLE, APPLICATION_SUBTITLE } from "@/content/site";
import { LongForm } from "./Forms";
import { EnglishInquiryForm } from "./EnglishInquiryForm";
import { LegalDialog, type LegalDialogType } from "./LegalDialog";
import { hasFunctionalConsent } from "@/lib/consent";
import { SectionAmbientPaws } from "./SectionAmbientPaws";
import { DaycareArrivalMap } from "./DaycareArrivalMap";
import "./footer-editorial.css";

export function Contact() {
  return (
    <section id="kontakt" className="relative scroll-mt-24 overflow-hidden py-16 sm:py-20">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-4xl px-4">
        <div className="text-center">
          <h2 className="section-title text-3xl leading-tight sm:text-4xl">
            {APPLICATION_TITLE}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-forest/80">
            {APPLICATION_SUBTITLE}
          </p>
        </div>

        <div className="form-liquid-surface mt-8 rounded-4xl bg-card p-6 shadow-soft sm:p-9">
          <LongForm />
        </div>

      </div>
    </section>
  );
}

export function EnglishContact({ onEnquire }: { onEnquire?: () => void } = {}) {
  return (
    <section id="contact" className="relative scroll-mt-24 overflow-hidden py-16 sm:py-20">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-4xl px-4">
        <div className="text-center">
          <h2 className="section-title text-3xl leading-tight sm:text-4xl">
            Enquire about dog daycare
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-forest/80">
            Fill in the short form. We will be in touch.
          </p>
        </div>

        <div className="form-liquid-surface mt-8 rounded-4xl bg-card p-6 shadow-soft sm:p-9">
          {onEnquire ? (
            <>
              <div className="lg:hidden">
                <button type="button" onClick={onEnquire} className="btn-coral mx-auto block w-full max-w-sm px-5 py-3 text-center font-bold">
                  Enquire about daycare
                  <span className="mt-1 block whitespace-nowrap text-[10px] font-medium leading-tight text-white/90 min-[380px]:text-[11px] sm:text-xs">Tap to open a short form</span>
                </button>
              </div>
              <div className="hidden lg:block">
                <EnglishInquiryForm trackingSource="en_contact_desktop_inline" />
              </div>
            </>
          ) : (
            <EnglishInquiryForm trackingSource="en_contact" />
          )}
        </div>

      </div>
    </section>
  );
}

export function SocialLinks({ language, placement = "footer" }: { language: "sk" | "en"; placement?: "footer" | "dock-contact" }) {
  const isEnglish = language === "en";

  return (
    <nav data-social-links={placement} className="grid w-full grid-cols-2 gap-3" aria-label={isEnglish ? "Social networks" : "Sociálne siete"}>
      <a
        href={INSTAGRAM}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={isEnglish ? "Chvostíkovo on Instagram (new tab)" : "Chvostíkovo na Instagrame (nová karta)"}
        className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-2xl border border-forest/15 bg-secondary/65 px-3 py-3 font-display text-sm font-semibold text-forest transition-colors hover:border-coral/40 hover:bg-coral-soft/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral"
      >
        <Instagram aria-hidden="true" className="size-5 shrink-0 text-coral-dark" />
        Instagram
      </a>
      <a
        href={FACEBOOK}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={isEnglish ? "Chvostíkovo on Facebook (new tab)" : "Chvostíkovo na Facebooku (nová karta)"}
        className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-2xl border border-forest/15 bg-secondary/65 px-3 py-3 font-display text-sm font-semibold text-forest transition-colors hover:border-coral/40 hover:bg-coral-soft/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral"
      >
        <Facebook aria-hidden="true" className="size-5 shrink-0 text-coral-dark" />
        Facebook
      </a>
    </nav>
  );
}

function ContactDetails({ language, staticArrivalMap, editorial=false }: { language: "sk" | "en"; staticArrivalMap: boolean; editorial?:boolean }) {
  const isEnglish = language === "en";

  return (
    <div data-footer-contact-grid className="grid gap-5 lg:grid-cols-[minmax(0,.82fr)_minmax(0,1.18fr)] lg:items-center lg:gap-6">
      <div data-footer-contact-details className="grid min-w-0 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-1 lg:gap-3 [&>div>div>p:last-child]:lg:text-sm">
        {editorial&&<img {...publicRasterLogoSources} alt={isEnglish ? "Chvostíkovo dog daycare" : "Chvostíkovo psia škôlka"} className="hidden h-8 w-auto lg:block" loading="lazy" />}
        <ContactRow icon={<MapPin className="size-5" />} label={isEnglish ? "Address" : "Adresa"}>
          <a href={MAP_LINK} target="_blank" rel="noreferrer" className="hover:text-coral">
            Poľská 6, 040 01 Košice
          </a>
        </ContactRow>
        <ContactRow icon={<Phone className="size-5" />} label={isEnglish ? "Phone" : "Telefón"}>
          <a href={`tel:${PHONE}`} className="hover:text-coral">
            {PHONE_PRETTY}
          </a>
        </ContactRow>
        <ContactRow icon={<Mail className="size-5" />} label={isEnglish ? "Email" : "E-mail"}>
          <a href={`mailto:${EMAIL}`} className={staticArrivalMap ? "[overflow-wrap:anywhere] hover:text-coral" : "break-all hover:text-coral lg:break-normal lg:whitespace-nowrap"}>
            {EMAIL}
          </a>
        </ContactRow>
        <ContactRow icon={<Clock className="size-5" />} label={isEnglish ? "Daycare by reservation" : "Škôlka na rezerváciu"}>
          <span className="block">{isEnglish ? "Monday – Friday" : "Pondelok – piatok"}</span>
          <span className="block">7:00 – 17:00</span>
        </ContactRow>
        <div className="hidden lg:block">
          <SocialLinks language={language} />
        </div>
      </div>

      <div className="min-w-0">
        {staticArrivalMap ? (
          <div id="footer-map" data-footer-map className={`scroll-mt-24 overflow-hidden shadow-card ${footerMapRadius}`}>
            <DaycareArrivalMap language={language} contactContext className="footer-static-arrival-map" />
          </div>
        ) : <FunctionalMap language={language} />}
      </div>
    </div>
  );
}

const footerMapRadius = "rounded-[max(0px,calc(var(--footer-card-radius)_-_var(--footer-card-padding)))]";

function FunctionalMap({ language }: { language: "sk" | "en" }) {
  const [allowed, setAllowed] = useState(false);
  const isEnglish = language === "en";

  useEffect(() => {
    function syncConsent() {
      setAllowed(hasFunctionalConsent());
    }

    syncConsent();
    window.addEventListener("chvostikovo-consent-changed", syncConsent);
    return () => window.removeEventListener("chvostikovo-consent-changed", syncConsent);
  }, []);

  if (!allowed) {
    return (
      <div data-footer-map className={`flex h-60 flex-col items-center justify-center bg-secondary/60 px-6 text-center shadow-card ${footerMapRadius}`}>
        <MapPin className="size-8 text-coral" />
        <p className="mt-3 font-display text-lg font-bold text-forest">
          {isEnglish ? "Google Map is disabled" : "Google mapa je vypnutá"}
        </p>
        <p className="mt-1 max-w-md text-sm text-forest/70">
          {isEnglish
            ? "Allow functional cookies to load the interactive Google map."
            : "Pre načítanie interaktívnej Google mapy povoľte funkčné cookies."}
        </p>
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new CustomEvent("chvostikovo-open-cookie-settings"))
          }
          className="btn-coral mt-4"
        >
          {isEnglish ? "Open cookie settings" : "Otvoriť nastavenia cookies"}
        </button>
      </div>
    );
  }

  return (
    <div data-footer-map className={`overflow-hidden shadow-card ${footerMapRadius}`}>
      <iframe
        title={isEnglish ? "Map – Chvostíkovo, Poľská 6, Košice" : "Mapa – Chvostíkovo, Poľská 6, Košice"}
        src="https://www.google.com/maps?gl=sk&hl=sk&output=embed&q=Chvost%C3%ADkovo+psia+%C5%A1k%C3%B4lka%2C+Po%C4%BEsk%C3%A1+6%2C+040+01+Ko%C5%A1ice&z=16"
        loading="lazy"
        className="h-60 w-full border-0 [clip-path:inset(0_round_max(0px,calc(var(--footer-card-radius)_-_var(--footer-card-padding))))]"
      />
    </div>
  );
}

function ContactRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div data-footer-contact-row className="flex items-start gap-2">
      <span className="flex size-6 shrink-0 items-center justify-center text-forest">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="font-display text-xs font-semibold tracking-wide text-forest/60 uppercase">
          {label}
        </p>
        <p className="font-semibold text-forest">{children}</p>
      </div>
    </div>
  );
}

export function Footer({ language = "sk", staticArrivalMap = false, editorial=staticArrivalMap, contactAnchor }: { language?: "sk" | "en"; staticArrivalMap?: boolean; editorial?:boolean; contactAnchor?:string }) {
  const [legalDialog, setLegalDialog] = useState<LegalDialogType | null>(null);
  const isEnglish = language === "en";

  return (
    <>
      <footer id={contactAnchor} data-footer-editorial={editorial||undefined} className="bg-forest py-9 text-cream/80">
        <div className="mx-auto max-w-6xl px-4">
          <div id={staticArrivalMap ? "footer-contact" : undefined} data-footer-contact-card className="rounded-[var(--footer-card-radius)] bg-cream p-[var(--footer-card-padding)] text-forest [--footer-card-radius:calc(var(--radius)_+_12px)] [--footer-card-padding:1.25rem] sm:[--footer-card-padding:1.75rem]">
            <div className="mb-4 flex flex-col items-center gap-3 lg:mb-3 lg:flex-row lg:justify-between">
              <img {...publicRasterLogoSources} alt={isEnglish ? "Chvostíkovo dog daycare" : "Chvostíkovo psia škôlka"} className={editorial?"h-8 w-auto lg:hidden":"h-8 w-auto"} loading="lazy" />
              <div className="w-full lg:hidden">
                <SocialLinks language={language} />
              </div>
            </div>
            <ContactDetails language={language} staticArrivalMap={staticArrivalMap} editorial={editorial} />
          </div>
          <nav
            aria-label={isEnglish ? "Legal information" : "Právne informácie"}
            data-footer-legal
            className="mt-5 grid w-full min-w-0 grid-cols-2 gap-3 text-xs leading-snug sm:gap-8 sm:text-sm"
          >
            <div className="min-w-0 space-y-0.5">
              {!editorial&&<h3 className="mb-1 font-display text-sm font-bold">{isEnglish ? "Website information" : "Informácie o webe"}</h3>}
              <a href={isEnglish ? "/en/privacy" : "/ochrana-osobnych-udajov"} aria-label={isEnglish ? "Privacy policy – GDPR" : "Ochrana osobných údajov – GDPR"} className="flex min-h-11 items-center underline underline-offset-4">
                GDPR
              </a>
              <button type="button" onClick={() => setLegalDialog("cookies")} className="flex min-h-11 items-center text-left underline underline-offset-4">
                Cookies
              </button>
              <button type="button" onClick={() => setLegalDialog("operator")} className="flex min-h-11 items-center text-left underline underline-offset-4">
                {isEnglish ? "Operator details" : "Údaje prevádzkovateľa"}
              </button>
              <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("chvostikovo-open-cookie-settings"))} className="flex min-h-11 items-center text-left underline underline-offset-4">
                {isEnglish ? "Cookie settings" : "Nastavenia cookies"}
              </button>
            </div>
            <div className="min-w-0 space-y-0.5">
              {!editorial&&<h3 className="mb-1 font-display text-sm font-bold">{isEnglish ? "Business information" : "Obchodné informácie"}</h3>}
              <button type="button" onClick={() => setLegalDialog("complaints")} className="flex min-h-11 items-center text-left underline underline-offset-4">
                {isEnglish ? "Complaints policy – goods" : "Reklamačný poriadok – tovar"}
              </button>
            </div>
          </nav>
          <p data-footer-copyright className="mt-1 text-center text-[10px] leading-relaxed sm:text-xs">
            <span>© {new Date().getFullYear()} Chvostíkovo</span>{" · "}<span>{isEnglish ? "All rights reserved." : "Všetky práva vyhradené."}</span>
          </p>
          <div className="mt-5 border-t border-cream/25 pt-3 text-center">
            <a
              href="https://bellaris.sk/?utm_source=chvostikovo&utm_medium=referral&utm_campaign=footer_credit"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                void trackCookielessInteraction("nav_click", "footer_bellaris_credit", language).catch(() => {});
              }}
              aria-label={isEnglish ? "Website by Bellaris — opens in a new tab" : "Web vytvoril Bellaris — otvorí sa v novej karte"}
              className="footer-bellaris-liquid relative isolate inline-flex min-h-11 items-center justify-center gap-1.5 overflow-hidden rounded-2xl px-3 py-2 text-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
            >
              <span data-bellaris-credit-text className="relative z-10 shrink-0 whitespace-nowrap text-[10px] font-semibold text-white sm:text-[11px]">{isEnglish ? "Website by" : "Web vytvoril"}</span>
              <img src={bellarisFooterLogo} width={84} height={32} loading="lazy" alt="Bellaris" className="relative z-10 h-5 w-auto max-w-[60px] object-contain sm:h-6 sm:max-w-[68px]" />
            </a>
          </div>
        </div>
      </footer>

      <LegalDialog
        kind={legalDialog ?? "cookies"}
        open={legalDialog !== null}
        onOpenChange={(open) => {
          if (!open) setLegalDialog(null);
        }}
        language={language}
      />
    </>
  );
}
