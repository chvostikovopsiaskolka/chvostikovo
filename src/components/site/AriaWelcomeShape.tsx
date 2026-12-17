export function AriaWelcomeShape({ outlineReady }: { outlineReady?: boolean }) {
  return (
    <svg viewBox="0 0 230 42" preserveAspectRatio="none" aria-hidden="true"
      data-aria-welcome-shape="" data-aria-initial-outline={outlineReady === false || undefined}>
      <path vectorEffect="non-scaling-stroke" d="M42 1 H209 Q229 1 229 21 Q229 41 209 41 H42 Q29 41 24 33 C18 36 10 38 1 38 C12 35 20 30 22 24 V19 Q22 1 42 1 Z" />
    </svg>
  );
}
