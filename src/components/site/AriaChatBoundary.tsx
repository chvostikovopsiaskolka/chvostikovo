import { Component, type ReactNode } from "react";

// Isolate a failed lazy chat chunk (e.g. an outdated iOS page after a deploy).
// The rest of the lead landing and its floating menu must stay usable.
export class AriaChatBoundary extends Component<
  { open: boolean; onClose: () => void; children: ReactNode; language?: "en" | "sk" },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (this.state.failed) {
      if (!this.props.open) return null;
      const en = this.props.language === "en";
      return (
        <section role="alert" data-aria-chat-load-error
          className="pointer-events-auto fixed inset-x-4 bottom-[max(82px,calc(env(safe-area-inset-bottom)+68px))] z-[120] mx-auto max-w-sm rounded-2xl border border-forest/15 bg-card p-4 text-forest shadow-2xl">
          <h2 className="font-display text-base font-bold">{en ? "Chat could not open" : "Chat sa nepodarilo otvoriť"}</h2>
          <p className="mt-1 text-sm leading-relaxed">{en ? "Try reloading the page. You can still use the other daycare options." : "Skúste stránku obnoviť. Ostatné možnosti škôlky zostávajú dostupné."}</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => window.location.reload()}
              className="min-h-11 flex-1 rounded-xl bg-coral px-3 text-sm font-bold text-white">{en ? "Reload the page" : "Obnoviť stránku"}</button>
            <button type="button" onClick={this.props.onClose}
              className="min-h-11 rounded-xl border border-forest/20 px-3 text-sm font-bold">{en ? "Close" : "Zavrieť"}</button>
          </div>
        </section>
      );
    }
    return this.props.children;
  }
}
