import { Check } from "lucide-react";
import "./daycare-check.css";

/** Decorative marker; the adjacent list item carries the full meaning. */
export function DaycareCheck() {
  return (
    <span className="daycare-check" aria-hidden="true">
      <Check strokeWidth={2.25} />
    </span>
  );
}
