# Bella pilot map

The picker uses same-origin static assets only. There is no runtime dependency on a CDN, location, a geocoder or font service. Keep the application CSP and its local worker policy. Do not precache this directory in the service worker.

* npm maplibre-gl@5.16.0, unchanged dist/maplibre-gl-csp.js, dist/maplibre-gl-csp-worker.js and dist/maplibre-gl.css
* npm pmtiles@4.3.0, unchanged dist/pmtiles.js (includes fflate)
* LICENSE.txt includes the upstream licenses for these distributions.
* kosice-okolie-20261220.pmtiles is the supplied Košice extract (Protomaps, © OpenStreetMap contributors, ODbL). It must be 10,889,230 bytes, with 992 vector tiles, z9–14. Data attribution and terms are at https://protomaps.com/ and https://www.openstreetmap.org/copyright.

Before release, check both the origin and the actual Vercel alias with a GET for bytes 0–16383, then a later tile range. Require HTTP 206 with correct Content-Range, exact body bytes and no transformation. Verify the CSP worker script has JavaScript MIME type. Repeat with a controlling service worker and ensure the archive is absent from the shell cache. An ignored range, corrupt tile or failed WebGL initialization must leave the searchable list and manual entry available.

## Contacts

The source is the supplied 33-workplace Košice catalogue (19–21 December 2026). Registry IDs refer to https://data.gov.sk/id/physical-address/ followed by the ID. They locate addresses only. The CSV had 28 unambiguous rows plus two subsequently confirmed addresses.

* Kysak, Ružínska 327/37, registry 35703195 — https://www.kysak.sk/files/2026-01-05-102337-25762025.pdf#page=2
* Geča, Hlavná 486/67, registry 7002053036 — https://drdog-sk.webnode.sk/kontakt/ lists Hlavná 486.
* Cassovet, VetHaus Krásna and Čaňa remain searchable without points. Neither possible interpretation of Osloboditeľov 153 is a confirmed pin.
* The ambiguous separate Sučko listing is outside the 33 clinics. Do not merge it with Hlavná 122/4. VetDirect is excluded.

Manual entries use only the authenticated dog contact API. No client can publish them to the directory.
