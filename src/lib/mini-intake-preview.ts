// Default false; this build-time preview flag must never activate the real
// endpoint. Production activation and verified public widget configuration are
// a separate explicit release decision, not a query string or client bypass.
import {miniPublicIntakeEnabled,miniPublicAnonKey} from "./public-form-verification";
export const miniPublicReady = miniPublicIntakeEnabled && Boolean(miniPublicAnonKey);
export const miniPreviewEnabled = import.meta.env["VITE_MINI_PREVIEW"] === "true" || miniPublicReady;
import { MINI_SECTION_ID } from "./mini-intake-contract";
export const miniInterestHref = (language:"sk"|"en") =>
  (language==="en"?"/en/dog-daycare-kosice/":"/")+"#"+MINI_SECTION_ID;
