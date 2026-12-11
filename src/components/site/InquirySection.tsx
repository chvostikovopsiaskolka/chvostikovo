import { EnglishInquiryForm } from "./EnglishInquiryForm";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { trackMarketingInteraction } from "@/lib/analytics";
import { FIRST_VISIT_HEADING, FIRST_VISIT_SUBHEADING, LeadStepForm, VisitCallLink } from "./LeadStepForm";
import { SectionAmbientPaws } from "./SectionAmbientPaws";
import { FormDialog } from "./FormDialog";
import { SchoolmatesFormCrown } from "./SchoolmatesFormCrown";
import { MontyContact } from "./MontyContact";

import { INQUIRY_TITLE as INFO_TITLE, INQUIRY_SUBTITLE as INFO_SUBTITLE } from "@/content/site";

export function InquiryCtaSection() {
  const [open, setOpen] = useState(false);

  return (
    <section className="bg-card py-7 lg:hidden">
      <div className="mx-auto flex max-w-2xl justify-center px-4">
        <button
          type="button"
          onClick={() => {
            trackMarketingInteraction("inquiry_cta", "after_video");
            setOpen(true);
          }}
          className="btn-coral inline-flex items-center justify-center gap-2 px-6 py-3 text-center"
        >
          Chcem sa informovať o škôlke
          <ChevronRight className="size-4" />
        </button>
      </div>

      <FormDialog open={open} onOpenChange={setOpen} title={INFO_TITLE} subtitle={INFO_SUBTITLE}>
        <LeadStepForm questionInHeading trackingSource="after_video" />
      </FormDialog>
    </section>
  );
}

export function InquirySection({ allScreens = false, matchHero = false, compact = false, narrowDesktop = false, id = "informujte-sa", trackingSource = "care_inline_mobile", language = "sk", monty = false, sharedVisit = false }: {
  allScreens?: boolean; matchHero?: boolean; compact?: boolean; narrowDesktop?: boolean; id?: string; trackingSource?: string; title?: string; subtitle?: string | undefined; language?: "sk" | "en"; sharedVisit?: boolean; monty?: boolean | "puppy-first-visit" | "paid-first-visit" | "home-contact";
} = {}) {
  const montyPlacement = language === "sk" && monty ? (monty === true ? "home-first-visit" : monty) : null;
  return (
    <section id={id} className={"relative scroll-mt-24 bg-card pt-0 pb-10 " + (allScreens ? "" : "lg:hidden")}>
      <SectionAmbientPaws />
      <div className={"relative z-10 mx-auto max-w-4xl px-4" + (narrowDesktop ? " lg:max-w-3xl" : "")}>
        {montyPlacement ? <MontyContact placement={montyPlacement} /> : <SchoolmatesFormCrown compact={matchHero} groundAccent={!matchHero} />}

        <div data-lead-form-shell data-home-inquiry-card={matchHero || undefined} data-compact-hero-form={compact || undefined} className={(matchHero
          ? "form-liquid-surface min-w-0 rounded-4xl border border-white/50 bg-card px-8 pb-8 shadow-soft ring-1 ring-forest/8"
          : "form-liquid-surface relative z-0 min-w-0 rounded-4xl bg-secondary/70 px-6 pb-6 shadow-soft ring-1 ring-coral/15 sm:px-8 sm:pb-8") + (montyPlacement ? " pt-5 sm:pt-6" : matchHero ? " pt-9" : " pt-12 sm:pt-14")}>
          {!montyPlacement && <div className="mb-5 text-center" data-lead-form-intro>
            <h2 className="font-display text-xl font-bold text-forest">{language === "en" ? "Free introductory visit" : FIRST_VISIT_HEADING}</h2>
            <p className="mt-1 mb-3 text-sm text-muted-foreground">{language === "en" ? "Would you and your dog like to meet us?" : FIRST_VISIT_SUBHEADING}</p>
            <VisitCallLink placement={trackingSource} language={language} />
          </div>}
          {language === "en" ? <EnglishInquiryForm questionInHeading compact={compact} trackingSource={trackingSource} /> : <LeadStepForm sharedVisit={sharedVisit} questionInHeading compact={compact} trackingSource={trackingSource} />}

        </div>
      </div>
    </section>
  );
}
