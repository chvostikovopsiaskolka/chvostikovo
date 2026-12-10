import { LeadStepForm } from "./LeadStepForm";

export function EnglishInquiryForm({
  trackingSource = "english_page", compact = false,
}: {
  trackingSource?: string; questionInHeading?: boolean; compact?: boolean;
}) {
  return <LeadStepForm language="en" trackingSource={trackingSource} compact={compact} />;
}
