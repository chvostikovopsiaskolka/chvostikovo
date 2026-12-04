# Sezónne motívy zákazníckej aplikácie

## 04.12.2026 — v483: vianočná výzdoba a Aria [TEST / PR-ONLY]

Kandidát vychádza z aktuálnej `customer-portal-production` b7c1bbc52e770d27f206dd05fc54ed4d5e65daf8 po zlúčení #660 (v481) aj súbežného #662 (v482). Novšia farba textu #293040 bez obrysu zostáva zachovaná. Oranžová #ff7416 a existujúce tlačidlá, swipe, booking/Auth/backend logika zostávajú zachované. Bez produkčného deploya do schválenia náhľadu.

- Existujúca SVG čiapka je väčšia a ukotvená na pravom hornom rohu fotografie, samostatne pre jedného/dvoch psov a viditeľné fotografie spolužiakov. Anonymné a prázdne zástupné obrázky zostávajú bez čiapky.
- Tri súvislé reťaze: pod profilom a nad/pod kalendárom. Menej väčších farebných žiaroviek s mäkkým statickým svitom, jeden veniec s mašľou pod profilom. Pôvodný decembrový predicate v Europe/Bratislava a normálny render lifecycle ostávajú; žiadny polling, nové sieťové volanie ani interaktívna dekorácia.
- Pôvodná appková fluffy hlava `customer-aria-welcome-v478.webp` ostáva bez zmeny bajtov. Z webu je adaptovaný iba jemný bielo/krémovo/ružový vzhľad bubliny s tmavým obrysom, bez jeho chatu, komponentu alebo portrétu.
- Spoločná CSS prezentácia načítania/registrácie: jednorazové krátke vysunutie hlavy zľava, konečný stav zostáva pri otvorenej obrazovke. Reduce Motion zobrazuje statický konečný stav; pôvodné opacity-only labky pokračujú. Žiadny animationend/časovač blokujúci načítanie, typing nemení alebo neremountuje hlavu.
- SK loading: „Už len pár krokov a ste v škôlke.“; SK registrácia: „Už len pár údajov a ste v škôlke.“. Obe textové vetvy majú EN lokalizáciu s daycare.

Regresie rozširujú existujúce `customer-liquid-v3-browser.cjs`, `customer-auth-v418-browser.cjs` a locale/loader-dock fixture; zachovávajú pôvodné testy a fresh contexts. Cielené príkazy: `V3_ENGINE=chromium|webkit node tests/customer-liquid-v3-browser.cjs --seasonal-only` a `V3_ENGINE=chromium|webkit node tests/customer-auth-v418-browser.cjs`. Syntetické údaje a appkový portrét ako fixture foto, žiadny reálny účet, rezervácia ani externý write. Rozsah: 320/390 px, SK/EN, 1/2 psy, spolužiaci s foto/bez foto/anonymní, re-render kalendára, zachovaná oranžová, novembrová/januárová hranica, motion režimy, input stabilita a okamžité ukončenie loadingu. Safari je automatizovaný Playwright WebKit, fyzický iPhone ostáva neoverený.

## História — koncept 30.09.2026

Schválený vizuálny smer: jemné sezónne dekorácie v existujúcom rozložení, bez zmeny rezervácií a bez zakrývania textu, ovládacích prvkov alebo tváre psíka. Návrhy z 30. 9. 2026 sú koncepčné ukážky, nie nasadená funkcia.

- Halloween: malá tekvica na vonkajšom rohu fotky, diskrétna reťaz tekvičiek nad kartou „Chcem prihlásiť psíka“ a pár netopierov mimo textu.
- Vianoce: malá čiapka na vonkajšom rohu fotky, jemné teplé svetielka nad kartou prihlásenia a niekoľko vločiek mimo textu.
- Motív má byť vypnutý mimo zvoleného obdobia; pred aktiváciou treba určiť dátumy, vizuálne overiť malé iPhony a obidve farby karty podľa pohlavia.
