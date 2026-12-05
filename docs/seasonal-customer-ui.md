## 04.12.2026 — v484: jemná vlna a čitateľný výber [KANDIDÁT]

Zo skutočnej produkcie v483 / f7466c5: čižmy majú tú istú veľkosť a polohu vpravo, lanko používa jemnú pravidelnú vlnu a oba predĺžené závesy sa dotýkajú kreslenej šnúry. Svetlá pod kalendárom a veniec ostávajú. Prehľadový pás je prvý vizuálny prvok existujúceho scrollportu; pri posune odchádza s obsahom, takže nad odznakmi nezostáva samostatná pevná biela plocha. Žiadny nový scroll owner alebo zmena rezervácie.

Vybraný deň a aktívny segment odvozu používajú ten istý token ako Rezervovať miesto, #ff7416. Malý text má existujúci #293040 (4,88:1; biely by mal iba 2,71:1). Pásik zobrazuje pôvodnú reálnu obsadenosť/kapacitu; jeho existujúca tmavozelená dráha je čitateľná na oranžovej a biela výplň ostáva odlíšená. Bez nového obrysu výberu; pôvodná klávesnicová a dotyková odozva zachovaná.

Súkromné iOS snímky slúžili iba ako vstup. Výstupy a testy majú anonymné fixture údaje, reálne vykreslené pixely priehľadnosti, viditeľnosť odznaku pri posune a spojitosť vlny/závesov, 320/390 px, 1/2 psy, SK/EN, Chromium/WebKit. Aria a loading sú bajtovo nezmenené; existujúci release normalizér mení iba autoritatívne stamps na v484 / 2.0.157. LIVE až po presnom natívnom CI, checked merge a nezávislom readbacku.

## 04.12.2026 — v483, R5: súvislá šnúra a povolený release

Marek schválil celú doterajšiu zákaznícku appku pod podmienkou celej šnúry s čižmami nad kalendárom od okraja po okraj. R5 mení iba túto šnúru: jedna neprerušená línia cez plochu, pôvodné celé čižmy vpravo v rovnakej veľkosti, žiarovky zostávajú pod kalendárom. R4 Aria, veniec, čiapky, tiene a pravidlo budúcej rezervácie zachované. Stav nasadenia sa potvrdzuje až exact-head CI, checked merge, Vercel READY a nezávislým LIVE readbackom; staršie PR-ONLY zápisy nižšie sú história.

Existujúca sezónna fixture meria reálnu geometriu a každý stĺpec viditeľných pixelov šnúry v Chromium/WebKit na 320/390 px pre SK/EN a 1/2 psov; zachováva celistvosť čižiem, ovládanie kalendára, žiarovky pod ním, no-scroll a januárové vypnutie. Bez produkčného loginu alebo zápisu dát. Fyzické iOS/Android zostávajú neoverené.

## 04.12.2026 — v483, druhý náhľad [PR-ONLY]

- Registrácia: pôvodná Aria a biela webovo inšpirovaná chatová bublina (tmavý obrys, krivý chvostík) sú statické, hlava celá vnútri obrazovky. Pri studenom načítaní jeden posun hlavy do stredu, potom objavenie bubliny; bodky bežia 1→2→3→1 bez nuly. Pri obmedzenom pohybe sú statické. Animácia nijako neblokuje `loading(false)`; samostatné ukazovatele pri rezervácii sa nemenia.
- V decembri sú svetlá vizuálne pripnuté pod profilom a kalendárom, mení sa iba jemná intenzita žiary. Nad kalendárom je ihličie, jeden veniec na karte Moje rezervácie, čiapky šikmo na rohoch skutočných fotiek. Anonymita, UI udalosti ani sezónne hranice sa nemenia.
- Vybratý dátum a obe aktívne možnosti odvozu zdieľajú `#b84600` a biely text bez obrysu (kontrast približne 5,36:1). Spodná navigácia zostáva `#ff7416`, schválené termíny, hover a fokus nemeníme.
- Stav: náhľad na schválenie. Produktové verzie, Auth/backend, termíny, prevádzkové dáta, web a admin nedotknuté.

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
