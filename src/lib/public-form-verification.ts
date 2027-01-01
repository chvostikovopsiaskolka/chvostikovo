// Build-time activation is intentionally distinct from the Mini public intake
// and from the server enforcement setting. No query or local storage bypass.
export const PUBLIC_TURNSTILE_SITEKEY = "0x4AAAAAAGXnmSCHkCEgaJKs";
export const publicFormVerificationEnabled = import.meta.env?.["VITE_PUBLIC_FORMS_TURNSTILE"] === "true";
export const miniPublicIntakeEnabled = import.meta.env?.["VITE_MINI_PUBLIC_INTAKE"] === "true";
export const miniPublicAnonKey = String(import.meta.env?.["VITE_MINI_SUPABASE_ANON_KEY"] ?? "").trim();
