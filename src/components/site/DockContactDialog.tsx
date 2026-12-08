import { useRef, type RefObject } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Clock, Mail, MapPin, Phone, X } from "lucide-react";
import { ADDRESS, EMAIL, INQUIRY_SUBTITLE, INQUIRY_TITLE, PHONE, PHONE_PRETTY } from "@/content/site";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";
import { DaycareArrivalMap } from "./DaycareArrivalMap";
import { SocialLinks } from "./Contact";
import { FormDialog } from "./FormDialog";
import { LeadStepForm } from "./LeadStepForm";
import { EnglishInquiryForm } from "./EnglishInquiryForm";

export type DockContactPanel = "contact" | "enquiry" | null;

export function DockContactDialog({ language, panel, onPanelChange, triggerRef }: {
  language: "sk" | "en";
  panel: DockContactPanel;
  onPanelChange: (panel: DockContactPanel) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const leavingForEnquiry = useRef(false);
  const english = language === "en";
  const variant = english ? "en" : "main";
  const phoneSource = english ? "en_mobile_dock_phone" : "home_mobile_dock_phone";
  const enquirySource = english ? "en_dock_contact_form" : "home_dock_contact_form";
  const reset = () => {
    onPanelChange(null);
  };
  return <>
    <Dialog.Root open={panel === "contact"} onOpenChange={open => { if (!open) reset(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="mobile-dock-overlay one-row-overlay" />
        <Dialog.Content className="mobile-dock-menu one-row-menu home-dock-contact" data-dock-contact
          onOpenAutoFocus={event => {
            event.preventDefault();
            titleRef.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={event => {
            event.preventDefault();
            if (!leavingForEnquiry.current) triggerRef.current?.focus({ preventScroll: true });
            leavingForEnquiry.current = false;
          }}>
          <div className="mobile-dock-menu-heading">
            <Dialog.Title ref={titleRef} tabIndex={-1} className="mobile-dock-menu-title font-display text-xl font-bold text-forest outline-none">
              {english ? "Contact" : "Kontakt"}
            </Dialog.Title>
            <Dialog.Close type="button" aria-label={english ? "Close contact" : "Zavrieť kontakt"} className="mobile-dock-menu-close">
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            {english ? "Get in touch with Chvostíkovo or find directions to the daycare." : "Kontaktujte Chvostíkovo alebo si pozrite cestu do škôlky."}
          </Dialog.Description>
          <div className="home-dock-contact-body">
            <div className="home-dock-contact-info">
              <div className="home-dock-contact-actions">
                <a data-home-dock-phone href={"tel:" + PHONE} data-tracking-source={phoneSource}
                  onClick={() => void trackCookielessInteraction("phone_click", phoneSource, language)}>
                  <Phone size={17} aria-hidden="true" />{PHONE_PRETTY}
                </a>
                <a href={"mailto:" + EMAIL} onClick={() => void trackCookielessInteraction("nav_click", "dock_" + variant + "_contact_email", language)}>
                  <Mail size={17} aria-hidden="true" />{EMAIL}
                </a>
              </div>
              <button type="button" data-contact-enquiry className="btn-coral home-dock-contact-cta"
                onClick={() => {
                  leavingForEnquiry.current = true;
                  void trackCookielessInteraction("inquiry_cta", enquirySource, language);
                  onPanelChange("enquiry");
                }}>
                {english ? "Open short enquiry form" : "Otvoriť krátky formulár"}
              </button>
              <div className="home-dock-contact-details">
                <p><Clock size={17} aria-hidden="true" /><span><strong>{english ? "Opening hours by reservation" : "Otváracie hodiny na rezerváciu"}</strong><br />{english ? "Monday – Friday" : "Pondelok – piatok"}, 7:00 – 17:00</span></p>
                <p><MapPin size={17} aria-hidden="true" /><span><strong>{english ? "Address" : "Adresa"}</strong><br />{ADDRESS.street}, {ADDRESS.postalCode} {ADDRESS.city}</span></p>
              </div>
            </div>
            <div className="home-dock-contact-location">
              <DaycareArrivalMap language={language} contactContext className="home-dock-contact-map"
                onOpen={() => void trackCookielessInteraction("nav_click", "dock_" + variant + "_contact_map", language)} />
              <SocialLinks language={language} placement="dock-contact" />
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
    <FormDialog open={panel === "enquiry"} onOpenChange={open => {
      if (!open) {
        reset();
        requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
      }
    }} title={english ? "Interested in daycare?" : INQUIRY_TITLE}
      subtitle={english ? "Fill in a short, no-obligation enquiry. We will be in touch." : INQUIRY_SUBTITLE}>
      {english
        ? <EnglishInquiryForm trackingSource={enquirySource} questionInHeading compact />
        : <LeadStepForm trackingSource={enquirySource} questionInHeading compact />}
    </FormDialog>
  </>;
}
