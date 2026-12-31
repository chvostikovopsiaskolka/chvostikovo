# Pilot aktualizácie jedného očkovania

## v623 · rozšírenie za údržbou [KANDIDÁT NA KONTROLU]

Základ je v622/2.0.295 po #950, Edge v98. Ide o PR bez aktivácie. Ponechať
`owner1`, manuálnu uzáveru Arie a overenie pôvodného účtu aj psa na serveri.
Ani priradenie druhého majiteľa k rovnakému psovi neotvorí údržbu.
Nespúšťať sprievodcu, nový zber analytiky, cron ani rozosielanie.
Natívny Android zachováva pôvodné rozhranie API a pravidlá rezervácií.

### Postup a rozhodnutia pred aktiváciou

1. Overiť presný PR strom, povinné CI, verziu servera a súčasné pravidlá prístupu.
   Získať samostatné schválenie zálohy a obnovy. V chránenom prostredí uložiť
   konzistentný bod obnovy DB vrátane funkcií, práv, RLS, väzieb a stavov.
   Oddelene overiť obnoviteľnú zálohu súkromných objektov, ich počty a kontrolné
   súčty. Samotná záloha DB neobsahuje binárne súbory. Skúšobne obnoviť oboje
   do izolovaného cieľa bez odosielania správ. Do logov patria iba agregáty.
2. Na obnovenej kópii v režime read-only spustiť
   [kontrolu väzieb](../supabase/changes/passport-scope-v623-preflight-CANDIDATE.sql).
   Pri `matches_reviewed_snapshot=false`, chýbajúcom objekte alebo rozdiele oproti
   schválenému stavu zastaviť postup a znovu posúdiť rozdiel. Samostatne porovnať
   aktívnych majiteľov, psov a povolené páry so schváleným súhrnom 26/26/29.
   Tri účty majú viac psov a tri psy viac účtov. Algoritmus nevyberá príjemcu za nich.
   Revidovaný súhrn 31.12.: 73 stavov celkovo, jeden starší interný záznam
   s chýbajúcim akceptovaným podkladom, bez väzby na zákaznícky účet a bez
   fotografického podkladu; nula neplatných väzieb v oprávnenom rozsahu.
   Tento záznam nie je súčasťou rozšírenia. Kontrola musí naďalej odmietnuť
   akúkoľvek ďalšiu nezhodu alebo zmenu jeho klasifikácie. Žiadny prepis dát.
3. Na izolovanej kópii overiť [inštaláciu](../supabase/changes/passport-scope-v623-CANDIDATE.sql)
   dvakrát, návrat dvakrát a opätovnú inštaláciu. Overiť zhodu originálov,
   súkromného bucketu, počtov, väzieb, prístupov a práv funkcií pred aj po.
   PGlite overuje syntetické dáta a zmluvy. Nenahrádza skúšku obnovy.
4. Až po týchto dôkazoch a samostatnom súhlase s konkrétnym DB a Edge diffom
   možno pripraviť nasadenie s vypnutým `PASSPORT_ROLLOUT_V623_ENABLED`.
   Nová tabuľka nikoho nezapíše. Neprideľovať práva hromadným spojením tabuliek.
   Pre každý schválený pár kontrolovať aktívnu a overenú identitu, prepojenie,
   povolené psy a blokovanie účtu. Nový klient označuje verziu cez
   `x-client-info`. Hlavička sama neprideľuje oprávnenia.
5. Pre osobnú prevenciu a termíny určiť najviac jedného správcu starostlivosti
   na psa. Nemeniť existujúceho príjemcu. Žiacka knižka naďalej vyžaduje svoje
   platné priradenie, dátum a publikovaný zápis. Deep link vyžaduje presnú
   väzbu na príjemcu a návštevu. Overiť starého klienta, odobratie prístupu,
   účty bez psa, prepnutie psa a odhlásenie. Pred rozšírením zvlášť posúdiť
   plánovanie pripomienok a push, bez dodatočného odoslania historických udalostí.
6. V pilotnom režime vyžiadať fyzickú kontrolu iPhone vrátane kamery a návratu.
   Otvorenie Arie aj rozšírenie na ďalšie účty sú samostatné rozhodnutia Mareka.

### Doklady a návrat

Všetkých 66 aktuálnych starších fotografií pre 25 psov zostáva na mieste.
Z nich má 8 väzbu na jeden typ, 22 na viac typov a 36 nemá určený typ.
Archív ukazuje iba aktuálne podklady vybraného psa, bez nového tvrdenia
o platnosti. Neobnovuje vyradené súbory. Pôvodný detail ponecháva typové
doklady pod správnym očkovaním. Zo 72 stavov má 14 väzbu na dôkaz dátumu
(12 starších a 2 typové), 58 len akceptovaný podklad. Ani zdieľaný
`accepted_proof_id`, ani poradie či OCR neurčuje kategóriu. Bez presunov,
prepisu dátumov, mazania a premenovania súborov. Nová kamera fotí celú
stranu, používateľ kontroluje výsledok a pôvodný postup schvaľovania ostáva.

Pri probléme ponechať Ariu zapnutú, vypnúť rozšírenie a zastaviť nové zápisy
rozšíreného klienta. Nechať dobehnúť potvrdené požiadavky. Obnoviť overený
klient #950 a kompatibilný Edge v98. Po samostatnej kontrole a schválení
spustiť [návrat](../supabase/changes/passport-scope-v623-rollback-CANDIDATE.sql).
Záznamy oprávnení ostanú uzamknuté a deaktivované. Pôvodné funkcie sa vrátia,
doklady ani história sa neodstraňujú. Znova overiť prístupy, agregáty a
súkromné objekty. Novšie záznamy zachovať, bod obnovy nikdy neprepisovať
cez živé dáta bez samostatného rozhodnutia a vyhodnotenia rozdielov.

## Samostatná leptospiróza (L4) — kandidát nad v607

Nejde o novú tabuľku, vakcínu v kalendári ani prepísanie historického DHPPi+L.
Bežné hromadné ukladanie už pozná `lepto_l4`. Individuálny pilot mal však tri
výslovné typy v SQL, Edge a UI. Kandidát iba dopĺňa `lepto_l4` do existujúcej
jednotlivej cesty; spoločný doklad, ostatné dátumy, pravidlo platnosti, staff
kontrola a história zostávajú. Nové samostatné L4 možno zadať bez predchádzajúceho
L4 dátumu, no skutočná platnosť sa zmení až autorizovaným staff schválením.
Ak bola vakcína kombinovaná, majiteľ ďalej použije kartu Infekčné ochorenia.

**Hranica uvoľnenia:** `PASSPORT_VACCINE_L4_PILOT_ENABLED` je samostatný hard-off
Edge prepínač (iba presná hodnota `true`), nezávislý od už existujúceho
`PASSPORT_VACCINE_PILOT_WRITES_ENABLED`. Bootstrap poskytne schopnosť
`passport_vaccine_l4_pilot` iba overenej pilotnej dvojici, nie podľa mena psa.
Každý detail, upload a submit stále overí existujúcu autorizáciu a príslušné
serverové brány; ostatným účtom sa samostatný editor neotvorí. Nahratie fotografie
samo o sebe nepridáva očkovanie. Existujúci staff renderer používa typový label
L4 a rovnaké review RPC; nie je potrebná nová staff obrazovka.

**Samostatne schvaľovaná aktivácia:** najprv porovnať metadáta skutočnej schémy,
nasadeného Edge bundle, grantov, existujúcich proof triggerov/retencie a
zmluvy staff review s overeným zdrojom. Pri rozpore zastaviť, nie vypnúť guard.
Pri vypnutom L4 prepínači aplikovať `supabase/changes/passport-single-lepto-l4-pilot.sql`
po schválení databázovej zmeny; migrácia mení iba dva existujúce typové CHECK
invarianty a allowlist existujúcej detail RPC s presným baseline guardom,
bez backfillu, dátovej mutácie, nového grantu či zmeny RLS. Readback meta-dôkaz,
checked deploy aktuálneho Edge a zákazníckeho kandidáta, ponechať aplikáciu
pre ostatných klientov bez zmeny. Samostatný súhlas na otvorenie flagu len pre
už autorizovanú Bellu a fyzické overenie musí vykonať vlastník. Nevyžaduje sa
žiadne testovacie produkčné očkovanie ani push.

**Rollback:** najprv vypnúť iba nový L4 prepínač (zvyšok existujúceho pilotu
ponechať), prípadne vrátiť kompatibilný frontend/Edge. Ak už existuje samostatný
pilotný L4 návrh, rozhodnutie alebo typový proof, zachovať rozšírenie aj všetky
údaje; SQL rollback ich nesmie zmazať. `passport-single-lepto-l4-pilot-rollback.sql`
odmietne návrat pri takomto stave. Rozhodnúť o už prijatých návrhoch osobitne cez
aktuálny oprávnený staff postup; starý hromadný editor nesmie rozhodnúť namiesto neho.

**Izolovaná regresia:** existujúce `tests/customer-passport-single-vaccine-browser.mjs`
pridáva fiktívny prvý L4 upload, staff approval, opätovné nahratie a obnovu L4,
overenie oddeleného súkromného proofu, nezmeneného DHPPi+L/historických dokladov,
hard-off, owner/dog hranice a bezpečný rollback. `PASSPORT_L4_ONLY=1` je iba
lokálna cielená voľba; povinný plný browser test zachováva všetky pôvodné prípady.
Žiadny produkčný údaj ani fyzický iPhone sa v tomto kandidáte netestuje.

Lokálny kandidát používa zákaznícku PWA v504 a existujúcu staff kontrolu zo samostatného repozitára `chvostikovopsiaskolka/chvostikovo-admin/main`. Admin základ je `08987890f39da1f18cce22d912f92f10b0348039`. Vercel projekt `chvostikovo-app` publikuje administráciu zo zostaveného `dist/`. Zdroj `src/admin.html` zostal pripnutý kontrolným súčtom. Oddelený lokálny admin patch mení iba zostavenie existujúceho renderera kontroly.

## Tok používateľa a personálu

Zákazník zvolí jednu kategóriu a nahrá nový súkromný JPEG. Zadaný dátum potom odošle do existujúcej kontrolnej tabuľky. Samotný upload a podanie nahraditeľného návrhu nemenia schválené dáta. Pôvodné spoločné fotografie sa nekategorizujú. Ak je evidovaná samostatná L4, návrh na infekčné očkovanie sa týka DHPPi a spoločná platnosť sa naďalej zobrazuje podľa skoršieho z oboch dátumov.

Staff otvorí kartu Očkovania a konkrétny návrh pri psovi. Až v otvorenom detaile dostane súkromný odkaz platný 120 sekúnd. Rozhodnutie má dve samostatné tlačidlá. Pri odmietnutí sa zaznamená len výsledok v existujúcej položke, pričom originál a schválená platnosť zostanú dostupné. Skupinové Skontrolované ďalej spracúva bežné položky. Databázový CHECK zablokuje použitie skupinovej akcie na návrh aj zo starej verzie admina.

Schválenie vo svojej transakcii zamkne psa a položku, overí aktívneho staff používateľa, priradenie psa, revíziu pôvodného záznamu a existenciu nového súboru. Nastaví nový dátum a históriu dôkazu iba pri vybranom type. Ďalšie typy aj ich dôkazové príznaky vrátane L4 ostanú nedotknuté. Opakovanie rovnakého rozhodnutia vráti jeho výsledok. Opačné rozhodnutie po uzavretí server zamietne. Pri neprítomnom pôvodnom spoločnom doklade sa rozhodnutie zastaví a položka sa môže posúdiť cez bežný tok.

Schválený typový doklad sa eviduje v existujúcej tabuľke dokladov a zostáva súkromný. Zámerne ostáva mimo spoločného galériového výberu `is_current`, preto nemôže slúžiť ako nový dôkaz pre ostatné typy pri staršom hromadnom uložení. Preukaz použije typový doklad cez dôkazové ID schváleného typu. Fyzický súbor sa medzi úložiskami nekopíruje. Pred zapnutím je nutné potvrdiť ochranu referencovaného objektu pred retenčnou úlohou.

## Rozsah a poradie na samostatné schválenie

1. **Overiť metadáta schémy pred akoukoľvek zmenou.** Jednorazovo porovnať signatúry a hash definícií pre staff list/mark, `private.vaccination_change_v234`, proof-accept/delete, booking gate a unikátny kľúč review. Potvrdiť, že date trigger po zapísaní zhodnej schválenej projekcie nevytvorí duplicitnú udalosť, a že proof-accept nespracúva `is_current=false`. Overiť granty a politiky existujúcich tabuliek, bucketu a cleanup. Zápis pod `dogs/<id>/passport-drafts/<typ>/` musí byť dostupný iba autorizovanému Edge serveru. Cleanup nesmie zmazať objekt odkazovaný návrhom alebo rozhodnutím. Webhook musí prenášať diskriminátor návrhu. Ak sa produkčná definícia líši, pokračovať až po novej cielenej syntetickej regresii. V tomto zadaní produkčné schémy, Auth a prevádzkové údaje neboli čítané.
2. **Pripraviť presnú väzbu bez inventára používateľov.** Oprávnený personál nezávisle potvrdí existujúcu nemennú auth UUID a interné ID psa z konkrétneho účtu a konkrétneho záznamu. Následná autorizovaná kontrola viaže oba parametre v jedinom dotaze cez `auth.users.id`, `customer_profiles.user_id`, `customer_owner_links.user_id` a `dogs.id`. Vráti len stav áno/nie pre potvrdený e-mail, aktívny profil, aktívneho psa a povolenú väzbu `owner_id` vrátane `allowed_dog_ids`. Vyžaduje sa existencia presne označeného psa a účtu. Vyhľadávanie podľa mena, hromadný export a zápis nového priradenia sem nepatria. Hodnoty uložiť iba do existujúcej chránenej konfigurácie `PASSPORT_VACCINE_PILOT_USER_ID` a `PASSPORT_VACCINE_PILOT_DOG_ID`. Starý doklad sa priradí iba po samostatnom overení konkrétneho ID a typu neaktívneho dokladu, so zhodou `dog_id` a `is_current=false`. Pri prípadnom ručnom označení overiť, že `accepted_proof_id` ani `date_proof_id` iného typu naň neodkazujú. Databáza zakazuje označiť aktívnu spoločnú fotku typom. Existujúce spoločné fotky sa ponechajú bez zásahu. Bez dôkazu môže pilot fungovať bez zobrazenia starého typového dokladu.
3. **Pripraviť backend so zastavenými zápismi.** Ponechať `PASSPORT_VACCINE_PILOT_WRITES_ENABLED` vypnuté. Overiť rollback zálohu definícií a schváliť zmenu existujúceho push handlera, aby ignoroval návrhové udalosti. Nadviazať lokálnym SQL v poradí `passport-single-vaccine-pilot.sql` a `passport-single-vaccine-staff-pilot.sql`. SQL je aditívne, bez backfillu a ďalšej fronty. Po oboch SQL krokoch a sprístupnení nového stĺpca v PostgREST nasadiť príslušný Edge kód cez samostatne schválený release. Push handler pilotné udalosti potlačí a odfiltruje ich aj zo skupín bežných udalostí s rovnakým časom. Obe staff RPC majú EXECUTE iba pre service role. Server overuje staff aj SQL hranica znovu. Pri vypnutom prepínači je podanie aj rozhodnutie blokované.
4. **Pripraviť oba schválené frontendové release kroky.** Použiť existujúce produkčné vetvy a samostatné Vercel projekty. Pred zapnutím urobiť kontrolovaný readback zostavení a spojenia na staff RPC, chráneného odkazu, prázdnej alebo pripravenej pilotnej pozície a neprítomnosti prístupu iného účtu. Po explicitnom schválení ostrého prípadu zapnúť zápisy len pre overenú dvojicu. Kontrolované reálne schválenie ani reálny push nie sú súčasťou tohto kandidáta.
5. **Rollback bez prepisu histórie.** Najprv vypnúť `PASSPORT_VACCINE_PILOT_WRITES_ENABLED`. Pri ponechanej overenej väzbe sa už schválené doklady stále zobrazia. Keď dobehnú rozpracované požiadavky, podľa potreby obnoviť predchádzajúce preverené zostavenia admina a PWA. Pri existujúcich rozhodnutiach nevracať dátumy a nemať starý admin rozhodovať o čakajúcich pilotných položkách. Ak bolo potrebné stiahnuť aj staff RPC, použiť staff rollback až po vypnutí frontendu a zachovať zákaznícke čítanie. Odobratie väzby vypne pilotné zobrazenie, pričom sa schválené dátumy a súbory uchovajú. Základný SQL rollback je určený len pre prázdne rozšírenie a pri pilotných údajoch sa zastaví. Pred odstránením stĺpcov obnoviť push handler, ktorý ich nevyžaduje.

Jednorazová kontrola väzby pre už potvrdené UUID a ID psa v bode 2 vráti jediný boolean. Konkrétne parametre zostanú v chránenom prostredí.

```sql
select exists (
  select 1 from auth.users u
  join public.customer_profiles p on p.user_id=u.id
  join public.customer_owner_links l on l.user_id=u.id
  join public.dogs d on d.owner_id=l.owner_id and d.id=$2::bigint
  where u.id=$1::uuid and u.email_confirmed_at is not null
    and p.status='active' and d.active
    and (l.allowed_dog_ids is null or d.id=any(l.allowed_dog_ids))
) as pilot_binding_valid;
```

## Lokálne overenie

Admin sa zostaví cez `npm run build` v izolovanom režime a bez zmeny pripnutého zdroja. Test `tests/customer-passport-single-vaccine-browser.mjs` v zákazníckom repozitári používa skutočné UI, Edge handler, sledovaný v470 dátumový trigger, tracked v427 proof-delete, proof-accept s popísaným správaním a staff list vo fixture databáze. Dispatch náhrada zachytáva `to_jsonb(new)` pri INSERT pending a pri zmene `created_at` čakajúceho záznamu a odovzdá ho skutočnému Edge handleru so simulovaným odoslaním. Kontrolný rollback test dokazuje, že obyčajný dátumový trigger reaktivuje historickú udalosť, zatiaľ čo pilotné schválenie tú istú udalosť ani dispatch nemení. Pre skutočné zostavené UI admina dostať jeho `dist/` do testu cez `PASSPORT_ADMIN_DIST`. Voliteľný `PASSPORT_SCREENSHOTS` ukladá snímky zo syntetického behu. Samostatne spustiť admin `npm test` a zákaznícke regresie `customer-vaccine-date-proof-v470.cjs`, `vaccination-first-review-l4-v420.cjs`, `customer-vaccine-wizard-v470-browser.cjs` a `vaccine-push-batch-v343.cjs`. Posielač v poslednom teste je plne simulovaný.

## Ďalšie navrhované fázy

1. Po overení e-mailu a priradení psa otvoriť onboarding v štýle preukazu. Údaje psíka zahŕňajú meno a fotku, dátum narodenia a vypočítaný vek, plemeno, pohlavie, kastráciu, váhu, alergie a povahu pre škôlku.
2. Nasledujú tri povinné očkovacie kategórie s aktuálnym pravidlom L4. Štvrtý, voliteľný krok Prevencia pokrýva odčervenie a vonkajšie parazity. Rozlíši vykonané a plánované ošetrenie, umožní pripomenutie a nepodmieňuje rezerváciu.
3. Voliteľný veterinár má názov, adresu a telefón na recepciu. Zavolanie pre seba a zdieľanie kontaktu so škôlkou pre prípad núdze sú oddelené akcie. Vlastný termín a voliteľný export do Google Kalendára patria do ďalšej etapy.

### Produkčné poradie artefaktov

Produkčný DB krok `20261207132758` je už zapísaný a overený, bez opakovania SQL. Produkčný bundle `admin-push` v44 pri preflighte obsahoval `native-dispatch.ts` a `fcm.ts`, ktoré v Git báze zákazníckej vetvy neboli. Kandidát dopĺňa pôvodné produkčné moduly a zachováva ich existujúce autorizované doručovanie. Jediná zmena oproti produkčnému handleru je potlačenie a vylúčenie pilotných udalostí v zoskupení bežných webhookov. `customer-portal-api` v72 sa pri preflighte zhodoval s Git bázou.

Pri vypnutých zápisoch najprv overiť `admin-push`, potom `customer-portal-api` a až potom nechať admin prepnúť na nový renderer. PWA v505 používa pilotnú trasu len ak autorizovaný server vráti povolené psie ID. Nasadenú verziu každej Edge funkcie aj oba frontendové commity skontrolovať priamo v príslušnej službe. Pre bežný účet overenie iba číta. Prvý ostrý doklad nahráva zákazník.

### Pilot kontaktu na veterinára

Kandidát dopĺňa jednu privátnu kartu s názvom ambulancie, adresou a telefónom na recepciu. Názov a adresa sú vedľa seba, číslo je samostatný odkaz na volanie. Úprava a uloženie sú priamo v hlavičke karty. Uloženie pozície v profile, podmienky očkovania ani push sa tým nemenia.

Po povinných kontrolách skontrolovať presnú zhodu nasadeného Edge základu, aplikovať aditívne `supabase/changes/passport-vet-contact-pilot.sql`, overiť privátnu tabuľku a EXECUTE iba pre service role, nasadiť overený Edge bundle, potom frontend. Klient používa existujúcu autorizovanú pilotnú dvojicu, nie meno psa. Bez bezpečne potvrdenej dvojice pilot neotvárať. Zápis veterinára zapína len samostatný `PASSPORT_VET_PILOT_WRITES_ENABLED`; bez neho server ukladanie odmietne. Osobitný existujúci vaccine flag ostáva oddelený; pred jeho otvorením navyše overiť ochranu referencovaných súborov pri čistke. Žiadne vzorové údaje neukladať na produkcii. Prvý reálny kontakt vkladá Marek. Pri návrate vypnúť vet flag, obnoviť predchádzajúci Edge/client podľa potreby; rollback SQL iba odoberie oprávnenie na RPC a nevymaže uložené kontakty.

### Bella v520: rozhranie schválené na prípravu 11.12.

- Zachovaný dátový kontrakt permanentky; nadpis a čerpanie vľavo, dátum s „Využite do“ vpravo, žltý trojuholník pri končiacej platnosti. Dekoratívny výrez ostáva na stavovej karte, nie na troch rýchlych akciách.
- „Pridať rezerváciu“ má rovnaké umiestnenie pod obsahom v oboch prehľadoch. Samostatný kalendár už nie je potomkom neaktívneho prehľadu. Inline kalendár a existujúce pravidlá rezervácií ostávajú.
- Hore v preukaze: údaje psíka, údaje majiteľa a veterinár. Návštevy sú nižšie: existujúca krivka, samostatný celkový počet a viditeľná mesačná tabuľka. Chýbajúci údaj neznamená nulu. Vlastné pripomienky ostávajú na danom zariadení bez push upozornení.
- Úprava je súčasťou jedného pilotného kandidáta; žiadne nové produkčné údaje, notifikácie ani plošný rollout týmto krokom.
