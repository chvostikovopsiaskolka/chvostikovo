# Customer app release numbering

Do not pin an obsolete "current" customer version in this document. Read the LIVE Git/Vercel HEAD and the current `version.json` for every release; the actual version is not inferred from a dated note.

- Small fixes and updates: 1.0.1, 1.0.2, and subsequent patch versions.
- Larger additions within the same major release: 1.1.0, 1.2.0.
- Next major release: 2.0.0, followed by 2.x.y updates.
- Update APP_VERSION, version.json version, and customer-facing release labels together.
- Internal APP_BUILD and service-worker cache identifiers remain distinct and must change on every deployment so installed clients update reliably.
- Legal document versions and historical acceptances are independent; never change them for an app release.

## Mandatory release gate (23 October 2026, customer v362 incident)

- The source of truth for the release identifier is `version.json` (`build`, `version`). Extract those values at runtime in tests; do not pin a previous version inside feature regression assertions.
- For the same build, keep `APP_BUILD`/`APP_VERSION` in `app.js`, cache name + app-shell asset query suffixes in `sw.js` and HTML version parameters synchronized. A historical label in a CSS class/file name is fine; a test assuming the current build is permanently v361 is not.
- Run `node tests/customer-release-contract.cjs` before the slower CI suite. It checks build, semver, HTML, SW and feature-test release assumptions without production access or side effects.
- Review every changed test with the same care as production code. After any failed check: identify the exact assertion, fix the smallest cause and rerun all checks against the NEW head SHA before merge. Never treat a passing prior SHA as passing the new one.
- For Capacitor, rebuild the locally bundled assets from the matching root source and align native versionName/versionCode with distribution requirements; an existing debug APK is not automatically updated by PWA deploy.
- Before documenting success, verify CI green, Vercel READY and Git SHA/production alias separately. Physical iOS/Android remain unverified until real device checks. Release/changelog writes are verified by readback.

**Incident evidence:** v362 PR164 failed twice (runs 39976525566 and 39976853474) only in the carry-forward `tests/customer-surface-v361.cjs`: an obsolete `v361` equality and then a malformed `/^v\\d+$/` assertion. The real one-/two-dog runtime had passed. Correct `/^v[0-9]+$/` run 39977614136 was SUCCESS. This gate is intended to prevent the same class of avoidable mismatch; it cannot replace full functional or physical tests.

## Maintenance presentation candidate (26 December 2026; NOT ACTIVE)

- `customer-maintenance-v1.js` is a visual-only candidate with immutable hard-off release constant. No URL parameter, browser storage, remote flag, date or schedule can activate it. The isolated browser fixture substitutes that literal only in its synthetic response. Do not treat the screenshot or source as a planned outage, an actual service restriction, platform enforcement or server-side maintenance.
- Browser preview scope: iPhone/iPad web including installed PWA and iPadOS desktop-UA with touch; Android browser/native, any Capacitor bridge and ordinary desktop do not render it. UA is cosmetic, not an authorization boundary. Unknown/ambiguous clients retain normal access.
- The presentation uses the native modal top layer, existing brand gradient/logo, unchanged Aria cutout and the exact existing app notice SVG speech path (white presentation variant). A separately generated transparent helmet-only WebP overlays the character; the face is not regenerated or modified. The isolated fixture checks the exact source path and excludes any helmet asset request when hard-off or outside iOS web. It does not modify startup/loading masks, token/session/auth behavior, customer data, prices, reservations, notifications, passes, native APK or service-worker cache policy. The hard-off script is asynchronous and must not hold the document's normal startup.
- The copy states temporary unavailability and does not promise a restore time. Before any real maintenance window on 30 December: obtain explicit approved start/end and intended iOS scope; review installed/cached clients, already signed-in/foreground sessions, existing and in-flight reservations, confirmations and customer communications, preserve all saved bookings, payments and passes; separately design and verify server-side enforcement/compatibility, failure/expiry recovery and operational fallback. Native Android and Admin remain independent. Do not implement server lockout by spoofable UA, UI overlay or credential/session deletion. Rollback by retaining the false gate and checked-reverting only the presentation change; a future approved enforcement must have its own reversible scope and independent recovery plan.
