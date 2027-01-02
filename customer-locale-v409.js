/* Chvostíkovo SK/EN customer interface v409.
 * Presentation-only: no auth, API, profile, terms or checkout mutation.
 * Keep legally binding text and staff-written notices in their original language.
 */
(() => {
  'use strict';
  const STORAGE_KEY = 'chvostikovo-customer-locale-v408';
  const DICTIONARY = new Map([
  ["Späť na úvod","Back to welcome"],
  ["Späť","Back"],
  ["Bližšie k vášmu psíkovi","Closer to your dog"],
  ["Zákaznícky portál","Customer portal"],
  ["Permanentka, dochádzka, rezervácie aj oznamy. Všetko dôležité na jednom mieste.","Passes, attendance, bookings and announcements. Everything important in one place."],
  ["Prehľad funkcií","Features"],
  ["Permanentka","Pass"],
  ["Dochádzka","Attendance"],
  ["Oznamy","Announcements"],
  ["Zavrieť oznam","Close announcement"],
  ["Vytvoriť účet","Create an account"],
  ["Už mám účet","I already have an account"],
  ["Prihlásenie","Sign in"],
  ["Prihlásiť sa","Sign in"],
  ["Obnova hesla","Reset password"],
  ["Nové heslo","New password"],
  ["E-mail","Email"],
  ["Heslo","Password"],
  ["Zapamätať prihlásenie","Remember me"],
  ["Zapamätať prihlásenie na tomto zariadení?","Stay signed in on this device?"],
  ["Zostanete prihlásení aj po zatvorení appky. Vaše heslo sa neukladá.","You’ll stay signed in after closing the app. The app does not save your password."],
  ["Nezapamätať","Don’t stay signed in"],
  ["Zapamätať","Stay signed in"],
  ["Zabudli ste heslo?","Forgot your password?"],
  ["Meno a priezvisko","Full name"],
  ["Telefón","Phone number"],
  ["Meno psíka","Dog's name"],
  ["Podľa mena ho priradíme k vášmu účtu.","We will link your dog to your account by name."],
  ["V prípade dvoch psíkov vyplňte mená oboch oddelené čiarkou (napr. Bella, Iris).","If you have two dogs, enter both names separated by a comma (e.g. Bella, Iris)."],
  ["Minimálne 8 znakov, malé a veľké písmeno a aspoň 1 číslica.","At least 8 characters, including upper- and lower-case letters and one digit."],
  ["E-mail k účtu","Account email"],
  ["Pošleme vám odkaz na vytvorenie nového hesla.","We will email you a password reset link."],
  ["Poslať odkaz na obnovu","Send reset link"],
  ["Späť na prihlásenie","Back to sign in"],
  ["Zopakujte nové heslo","Repeat your new password"],
  ["Uložiť nové heslo","Save new password"],
  ["Skúsiť znova","Try again"],
  ["Appku sa nepodarilo načítať","The app couldn't be loaded"],
  ["Prihlásenie zostalo zachované. Skontrolujte pripojenie alebo to skúste znova o chvíľu.","Your sign-in has been preserved. Check your connection or try again shortly."],
  ["Neplatné prihlasovacie údaje.","Invalid sign-in details."],
  ["Požiadavka sa nepodarila.","The request couldn't be completed."],
  ["Prístup k účtu je zablokovaný. Kontaktujte Chvostíkovo.","Your account is blocked. Please contact Chvostíkovo."],
  ["Zadajte e-mail.","Enter your email."],
  ["Zadajte heslo.","Enter your password."],
  ["E-mail bol odoslaný.","Email sent."],
  ["Skontrolujte e-mail.","Check your email."],
  ["Zmena hesla","Change password"],
  ["Otvoriť účet","Open account"]
  ]);
  // v409: selected navigation/booking/vaccination/guide UI, never customer content.
  for(const [sk,en] of [['Súkromie','Privacy'],['Upozornenia a súkromie','Notifications and privacy'],['Oboznámenie potvrdené dňa','Notice acknowledged on']])DICTIONARY.set(sk,en);
  for(const [sk,en] of [["Môj psík","My dog"],["Správa údajov a informácií o psíkovi","Manage your dog's information"],["Údaje psíka","Dog details"],["Očkovania","Vaccinations"],["Oznamy","Announcements"],["Pravidlá škôlky","Daycare rules"],["Žiacka knižka","Report card"],["Pripravujeme","Coming soon"],["Moje kontaktné údaje","My contact details"],["Vaše osobné údaje a kontakty","Your personal and contact details"],["Nastavenia","Settings"],["Upozornenia a súhlasy","Notifications and consents"],["Upozornenia","Notifications"],["Súhlasy a podmienky","Consents and terms"],["Požiadať o vymazanie účtu","Request account deletion"],["Odhlásiť sa","Sign out"],["Všetky práva vyhradené.","All rights reserved."],["Sledujte Chvostíkovo aj na sociálnych sieťach 🐾","Follow Chvostíkovo on social media 🐾"],["Nájdete tu príbehy, fotky a videá vašich štvornohých ratolestí z ich dní v škôlke.","Enjoy stories, photos and videos from your dogs' days at daycare."],["Napíšte nám správu","Send us a message"],["Správy","Messages"],["Napíšte nám otázku k rezervácii alebo čokoľvek iné.","Ask us about a booking or anything else."],["Zavolať do Chvostíkova","Call Chvostíkovo"],["Súvisiaca rezervácia (nepovinné)","Related booking (optional)"],["Bez konkrétnej rezervácie","No specific booking"],["Správa","Message"],["Odoslať správu","Send message"],["Napíšte správu pre Chvostíkovo…","Write a message to Chvostíkovo…"],["Vyberte deň","Choose a day"],["Rezervácie na ďalší týždeň do nedele 20:00.","Book next week's visits by Sunday at 8 PM."],["Ak potrebujete individuálny termín, kontaktujte nás.","Contact us if you need an individual arrangement."],["Rezervácie","Bookings"],["Rezervovať miesto","Book a place"],["Rezervovať","Book"],["Upraviť","Edit"],["Zrušiť","Cancel"],["Potvrdiť","Confirm"],["Vybraté dni","Selected days"],["Vyberte psíka","Select a dog"],["Otvoriť údaje psíka","Open dog details"],["Moje rezervácie","My bookings"],["Dnes","Today"],["Zajtra","Tomorrow"],["Použité vstupy","Visits used"],["Platnosť od","Valid from"],["Platí do","Valid until"],["Bez aktuálnej permanentky","No active pass"],["Aktívna permanentka","Active pass"],["Plánovaný vstup","Planned visit"],["Jednorazový vstup","Single visit"],["Posledný vstup","Final visit"],["Rezervácia","Booking"],["Čaká na schválenie","Pending approval"],["Schválené","Approved"],["Zrušené","Cancelled"],["Návštevy","Visits"],["Počet návštev","Visit count"],["Príchod","Arrival"],["Odchod","Departure"],["Otvoriť Správy","Open messages"],["Zobraziť viac","Show more"],["Zobraziť všetky","Show all"],["Zavrieť","Close"],["Uložiť","Save"],["Uložiť kontaktné údaje","Save contact details"],["Uložiť očkovania","Save vaccinations"],["Údaje môžete kedykoľvek doplniť alebo upraviť.","You can complete or update these details at any time."],["Fotografie očkovacieho preukazu","Vaccination record photos"],["Nahrajte alebo odfoťte 1 až 5 fotografií strán s platnosťou očkovaní.","Upload or take 1 to 5 photos showing the validity of vaccinations."],["Kotercový kašeľ","Kennel cough"],["Besnota","Rabies"],["Infekčné ochorenia","Infectious diseases"],["Má váš psík leptospirózu zaočkovanú zvlášť?","Has your dog received a separate leptospirosis vaccination?"],["Dátum vyplňte iba pri samostatnom očkovaní L4. Ak má psík spoločné DHPPi+L, nechajte toto pole prázdne.","Enter the date only if L4 was given separately. Leave this blank for a combined DHPPi+L vaccination."],["Platí do (nepovinné)","Valid until (optional)"],["Zdravotné údaje","Health information"],["Plemeno","Breed"],["Váha","Weight"],["Pohlavie","Sex"],["Dátum narodenia","Date of birth"],["Súhlasy","Consents"],["Podmienky škôlky","Daycare terms"],["Ochrana osobných údajov","Privacy policy"],["Preskočiť","Skip"],["Pokračovať","Continue"],["Dokončiť","Finish"],["Spustiť sprievodcu","Start guide"],["Sprievodca appkou","App guide"],["Sprievodca aplikáciou","App guide"],["Ukážka rezervácie","Example booking"],["Rezervovať 2 dni","Book 2 days"],["Váš psík v Prehľade","Your dog in Overview"],["Permanentka a vaše rezervácie","Your pass and bookings"],["Vaše rezervácie","Your bookings"],["Výber dní a taxi","Choose dates and taxi"],["Všetko ostatné v Menu","Everything else in Menu"],["Ťuknutím na profil otvoríte údaje a fotografiu psíka. Očkovania rozkliknete šípkou ↗ a uvidíte ich platnosť. Pri grafe nájdete počet návštev. Upozornenia na očkovanie posielame 7 dní vopred, ak ich máte zapnuté.","Tap the profile for your dog's details and photo. Tap vaccinations (↗) to check expiry dates. The chart shows visit counts. With notifications enabled, we remind you 7 days before vaccinations expire."],["Pri permanentke vidíte použité vstupy a dátum Využiť do. Pod ňou sú vaše rezervácie, možnosť Upraviť a pripomienka termínu rezervovania. Oznamy a Správy nájdete v aplikácii.","Your pass shows used visits and its Use by date. Below are your bookings, Edit option and booking deadline reminder. Announcements and Messages are available in the app."],["Kalendár otvoríte tlačidlom v sekcii Moje rezervácie. Zelené a žlté dni ukazujú voľné miesta. Posunutím doľava zobrazíte ďalší mesiac, ak je dostupný.","Use the button in My bookings to open the calendar. Green and yellow dates show remaining places. Swipe left for the next month when available."],["Tu nájdete vytvorené rezervácie a stav schválenia. Podľa dostupných možností pridáte alebo upravíte taxi či zrušíte návštevu. Ak chcete zmeniť termín, zrušíte pôvodný a vyberiete nový.","Find your bookings and approval status here. Depending on availability, you can add or edit taxi transport or cancel a visit. To change a date, cancel the original and book a new one."],["Ukážka: voľné miesta vidíte pod dátumom. Vybraté dni a taxi sú pod kalendárom. Rezerváciu odošlete tlačidlom Rezervovať.","Example: remaining places appear below dates. Selected days and taxi are below the calendar. Tap Book to submit your booking."],["V Menu nájdete údaje psíka, očkovania, svoje kontakty aj správy pre škôlku. V Nastaveniach si môžete tohto sprievodcu kedykoľvek zopakovať. Pripravujeme aj rozšírenú žiacku knižku a odmeny.","The Menu contains your dog's details, vaccinations, contacts and messages. You can repeat this guide in Settings. More report-card features and rewards are coming."],["Ukážeme vám Prehľad, rezervácie a Menu v šiestich krátkych krokoch. Sprievodcu môžete kedykoľvek preskočiť.","We'll show you Overview, Bookings and the Menu in six short steps. You can skip the guide any time."]]) DICTIONARY.set(sk,en);
  for(const [sk,en] of [["Krok 1 z 2","Step 1 of 2"],["Krok 2 z 2","Step 2 of 2"],["Maximálne 5 fotografií","Up to 5 photos"],["Len fotografie: JPG, PNG, WebP alebo HEIC (podľa prehliadača), prípadne z fotoaparátu. Nie PDF ani dokumenty.","Photos only: JPG, PNG, WebP or HEIC (browser support varies), or take a photo. No PDFs or documents."],["JPG, PNG, HEIC alebo fotografia z fotoaparátu.","JPG, PNG, HEIC or a camera photo."],["Doplňte očkovania","Complete vaccinations"],["Doplniť očkovania","Complete vaccinations"],["Aktualizujte očkovania","Update vaccinations"],["Aktualizovať očkovania","Update vaccinations"],["Aktualizovať očkovanie","Update vaccinations"],["1 / 2 · Fotografie","1 / 2 · Photos"],["2 / 2 · Dátumy platnosti","2 / 2 · Expiry dates"],["Vymažte len starú fotografiu pôvodného očkovania a nahrajte aktuálnu. Ostatné platné doklady ponechajte.","Delete only the old photo of the vaccination being renewed and upload the new one. Keep the other valid records."],["Nahrať fotku","Upload photo"],["Maximálne 5 fotografií · JPG, PNG, HEIC alebo fotografia z fotoaparátu.","Up to 5 photos · JPG, PNG, HEIC or a camera photo."],["Ukladám fotografie…","Saving photos…"],["Späť na fotografie","Back to photos"],["Fotografie sú uložené.","Photos have been saved."],["Zatiaľ nemáte uloženú fotografiu.","No photo has been saved yet."],["Skúsiť nahratie znova","Retry upload"],["Nahrajte aspoň jednu fotografiu očkovacieho preukazu.","Upload at least one photo of the vaccination record."]]) DICTIONARY.set(sk,en);
  // v411: complete registration/legal labels and extend customer UI without data mutation.
  for (const [sk,en] of [["Permanentky, návštevy, rezervácie a novinky na jednom mieste.","Passes, visits, bookings and updates in one place."],["Zopakujte heslo","Confirm password"],["Oboznámil/a som sa so","I have read the"],["zásadami ochrany osobných údajov","privacy policy"],["Informácie o spracúvaní osobných údajov","Privacy notice"],["Prevádzkovateľ:","Data controller:"],["Marek Leder – Bellaris, IČO: 56447001, miesto podnikania: Miškovecká 1023/2, 040 11 Košice-Juh. Prevádzkareň Chvostíkovo: Poľská 2207/6, 040 01 Košice-Juh. Zapísaný v Živnostenskom registri Okresného úradu Košice, č. 820-106266. Kontakt: chvostikovo.psiaskolka@gmail.com, +421 951 069 395.","Marek Leder – Bellaris, company ID: 56447001, registered place of business: Miškovecká 1023/2, 040 11 Košice-Juh. Chvostíkovo daycare premises: Poľská 2207/6, 040 01 Košice-Juh. Registered in the Trade Register of the Košice District Office under No. 820-106266. Contact: chvostikovo.psiaskolka@gmail.com, +421 951 069 395."],["V zákazníckom portáli spracúvame údaje potrebné na poskytovanie služieb škôlky, najmä meno a priezvisko, e-mail, telefónne číslo, údaje o psíkovi, rezervácie, návštevy, permanentky, taxi službu, komunikáciu so škôlkou, údaje o očkovaniach, fotografie očkovacieho preukazu a fotografiu psíka, ak ju nahráte.","In the customer portal, we process the information necessary to provide our daycare services, in particular your full name, email address, telephone number, information about your dog, bookings, visits, passes, dog transport, communications with the daycare, vaccination details, photographs of vaccination records and a photo of your dog if you upload one."],["Údaje používame na správu účtu, organizáciu rezervácií a návštev, bezpečnú starostlivosť o psíka, komunikáciu a plnenie povinností súvisiacich s prevádzkou škôlky.","We use this information to manage your account, organise bookings and visits, care safely for your dog, communicate with you and meet the obligations associated with operating the daycare."],["Nepoužívame reklamné nástroje ani údaje nepredávame.","We do not use advertising tools or sell your information."],["Na technickú prevádzku portálu využívame poskytovateľov infraštruktúry potrebných na fungovanie aplikácie.","We use the infrastructure providers necessary for the app to operate."],["Údaje uchovávame počas trvania zákazníckeho vzťahu a následne po dobu potrebnú na splnenie zákonných povinností a ochranu právnych nárokov. V súvislosti so svojimi údajmi môžete požiadať o prístup, opravu, vymazanie alebo obmedzenie spracúvania, ak sú splnené zákonné podmienky.","We keep your information during the customer relationship and afterwards for as long as necessary to meet legal obligations and protect legal claims. You may request access, rectification, deletion or restriction of processing of your personal data where the applicable legal conditions are met."],["Potvrdením pri registrácii neudeľujete marketingový súhlas. Potvrdzujete, že ste sa s týmito informáciami oboznámili.","Acknowledging this notice during registration does not give marketing consent. It confirms that you have read this information."],["Kompletné zásady ochrany osobných údajov pre web aj zákaznícku aplikáciu sú verejne dostupné aj bez prihlásenia:","The complete privacy policy for the website and customer app is publicly available without signing in:"],["Otvoriť zásady ochrany osobných údajov","Open privacy policy"],["Rozumiem","I understand"],["Potvrdiť a pokračovať","Confirm and continue"],["Potvrdzujem, že som si Podmienky psej škôlky Chvostíkovo prečítal/a, ich obsahu rozumiem a súhlasím s nimi.","I confirm that I have read and understood Chvostíkovo's dog daycare terms and agree to them."],["Potvrdiť a prijať podmienky","Accept terms and continue"],["Podmienky psej škôlky Chvostíkovo","Chvostíkovo Dog Daycare Terms"],["Prečítajte si podmienky. Až potom sa sprístupní potvrdenie o prečítaní podmienok.","Please read the terms. The confirmation option will become available once you have reached the end."],["Teraz môžete potvrdiť, že ste si podmienky prečítali.","You can now confirm that you have read the terms."],["Zavrieť výber psíka","Close dog selection"],["Verzia:","Version:"],["Pravidlá škôlky momentálne nie sú dostupné.","Daycare rules are currently unavailable."],["Pravidlá potvrdené","Terms accepted"],["Moje potvrdené verzie","My accepted versions"],["Otvoriť alebo stiahnuť PDF","Open or download PDF"],["Otvoriť PDF","Open PDF"],["Stiahnuť PDF","Download PDF"],["Zatiaľ nemáte potvrdenú verziu podmienok.","You have not accepted a version of the terms yet."],["Najprv sa prihláste.","Please sign in first."],["Doplniť údaje","Complete details"],["Heslo nie je zhodné.","Passwords do not match."],["Heslá sa nezhodujú.","Passwords do not match."],["Heslo musí mať aspoň 8 znakov.","Password must contain at least 8 characters."],["Potvrdenie hesla","Confirm password"],["Skryť heslo","Hide password"],["Zobraziť heslo","Show password"],["Údaje psíka","Dog details"],["Aktualizovať údaje","Update details"],["Zmeniť fotografiu","Change photo"],["Vybrať fotografiu","Choose photo"],["Alergie a zdravotné obmedzenia","Allergies and health restrictions"],["Alergie","Allergies"],["Obmedzenia","Restrictions"],["Povaha","Temperament"],["Pes","Male"],["Suka","Female"],["Áno","Yes"],["Nie","No"],["Kastrovaný","Neutered"],["Nekastrovaný","Not neutered"],["Odvoz domov","Drop-off at home"],["Vyzdvihnutie","Collection"],["Vyzdvihnutie aj odvoz domov","Collection and drop-off"],["Taxi do škôlky","Taxi to daycare"],["Taxi zo škôlky","Taxi home"],["Bez taxi","No taxi"],["Už mám rezerváciu","I already have a booking"],["Mám záujem","I'm interested"],["Vybrať dni","Choose dates"],["Požiadať o rezerváciu","Request a booking"],["Na schválenie","Awaiting approval"],["Potvrdené","Confirmed"],["Čaká na potvrdenie","Awaiting confirmation"],["Požiadať o permanentku","Request a pass"],["Kúpiť permanentku","Buy a pass"],["Zostávajúce vstupy","Remaining visits"],["Zostáva","Remaining"],["Využité","Used"],["Platnosť permanentky","Pass validity"],["Bez platnej permanentky","No valid pass"],["Neprišiel","Did not attend"],["Moje údaje","My details"],["Upraviť údaje","Edit details"],["Oznamy zo škôlky","Daycare announcements"],["Oznámenia","Notifications"],["Správy od škôlky","Messages from daycare"],["Načítavam…","Loading…"],["Načítavam aktuálne pravidlá škôlky…","Loading the current daycare terms…"],["Nastavenia upozornení","Notification settings"],["Povoliť upozornenia","Enable notifications"],["Vypnúť upozornenia","Disable notifications"],["Pridať na plochu","Add to Home Screen"],["Zavrieť okno","Close window"]]) DICTIONARY.set(sk,en);
  for (const [sk,en] of [["Súkromie a osobné údaje","Privacy and personal data"],["Tieto informácie platia pre zákaznícku aplikáciu Chvostíkovo.","This notice applies to the Chvostíkovo customer app."],["Čo spracúvame a prečo","What we process and why"],["Meno, e-mail, telefón a meno psíka používame na správu účtu, priradenie psíka a komunikáciu. E-mail slúži aj na overenie účtu a obnovu hesla.","We use your name, email, phone number and your dog's name to manage your account, link your dog and communicate with you. We also use your email to verify your account and reset your password."],["Údaje o psíkovi, očkovania a nahraté doklady používame na overenie prijatia a bezpečnú starostlivosť v škôlke.","We use information about your dog, vaccinations and uploaded documents to assess admission and care for your dog safely."],["Rezervácie, dochádzku, permanentky, odvoz a správy evidujeme na poskytovanie služieb a vybavenie vašich požiadaviek.","We record bookings, attendance, passes, transport and messages to provide our services and handle your requests."],["Fotky a viditeľnosť","Photos and visibility"],["Pred odoslaním profilovej fotky psíka alebo fotky očkovacieho preukazu appka odstráni pôvodné metadáta obrázka vrátane GPS. Očkovací preukaz nezdieľame s ostatnými zákazníkmi. Zdieľanie mena a fotky psíka nastavíte v údajoch psíka.","Before uploading your dog's profile picture or a photo of its vaccination record, the app removes the original image metadata, including GPS coordinates. We do not share vaccination records with other customers. You can choose whether to share your dog's name and photo in the dog details."],["Prihlásenie a technická prevádzka","Sign-in and app operation"],["Appka si v zariadení pamätá prihlásenie. Ak povolíte upozornenia, na ich doručenie používame identifikátor zariadenia pre upozornenia. Technické záznamy o verzii appky, spustení a chybách používame na diagnostiku porúch.","The app remembers your sign-in on your device. If you enable notifications, we use a device notification identifier to deliver them. We use technical records on app versions, startup and errors to diagnose problems."],["Kto nám pomáha údaje spracúvať","Who helps us process data"],["Účet a databázu zabezpečuje Supabase. Databáza je v Írsku. Overovacie e-maily a odkazy na obnovu hesla doručuje Resend, ktorý údaje súvisiace s doručovaním e-mailov spracúva a uchováva v USA. Ochrana pri prenose sa riadi zárukami podľa GDPR.","Supabase provides account and database services. Our database is in Ireland. Resend delivers account verification emails and password reset links and processes and stores email delivery data in the United States. Transfers are subject to safeguards under the GDPR."],["Ako dlho údaje uchovávame","How long we keep data"],["Správy v zákazníckom chate sa automaticky čistia po 7 dňoch od poslednej správy v konverzácii.","Customer chat messages are automatically cleared after 7 days without a new message in the conversation."],["Technické záznamy appky uchovávame 30 dní.","We retain the app's technical records for 30 days."],["Údaje o účte, vrátane nahratých súborov, uchovávame, kým ich potrebujeme na poskytovanie služby. Potom údaje ponechávame iba v rozsahu a po dobu potrebnú na splnenie zákonných povinností alebo ochranu právnych nárokov.","We keep account data, including uploaded files, for as long as needed to provide our services. Afterwards, we retain only data required for legal obligations or legal claims, and only for as long as necessary."],["Vaše práva a kontakt","Your rights and contact"],["Môžete požiadať o prístup k údajom, opravu, vymazanie alebo obmedzenie spracúvania. Podľa okolností máte aj právo na prenos údajov alebo námietku. Sťažnosť môžete podať na Úrad na ochranu osobných údajov Slovenskej republiky.","You may request access to your data, correction, erasure or restriction. Where applicable, you also have the right to data portability or to object. You may lodge a complaint with the Office for Personal Data Protection of the Slovak Republic."],["Potvrdením pri registrácii iba potvrdzujete oboznámenie s týmito informáciami. Neudeľujete marketingový súhlas.","Acknowledging this notice during registration only confirms that you have read it. It does not give marketing consent."],["Požiadať o vymazanie účtu","Request account deletion"],["Pri aktívnej službe Resend uchováva odoslané e-maily a záznamy o doručovaní 30 dní.","While the service is active, Resend retains sent emails and delivery logs for 30 days."]]) DICTIONARY.set(sk,en);
  // v413: profile/vaccination onboarding labels; customer and staff data remain untouched.
  for(const [sk,en] of [["Zadám neskôr","I'll add them later"],["Doplňte očkovania psíka","Complete your dog's vaccinations"],["Doplniť očkovania","Add vaccinations"],["* označuje povinný údaj","* indicates a required field"],["(nepovinné)","(optional)"],["Základné údaje psíka už máte uložené. Chýbajú len platné očkovania alebo fotografia očkovacieho preukazu. Bez nich zatiaľ nie je možné rezervovať miesto.","Your dog's basic details are saved. Only valid vaccinations or a photo of the vaccination record are missing. Bookings are unavailable until they are added."],["Doplňte dátum narodenia, plemeno a pohlavie psíka. Váha je nepovinná. Platné očkovania a doklady už evidujeme.","Enter your dog's date of birth, breed and sex. Weight is optional. Valid vaccinations and records are already on file."],["Najprv doplňte dátum narodenia, plemeno a pohlavie psíka. Váha je nepovinná. Potom môžete doplniť očkovania a fotografie preukazu.","First enter your dog's date of birth, breed and sex. Weight is optional. You can then add vaccinations and record photos."]]) DICTIONARY.set(sk,en);
  for(const [sk,en] of [['Prihlásiť psíka','Book for my dog'],['Pridať rezerváciu +','Add booking +'],['Ďalšie nastavenia','More settings'],['Môj psík a Nastavenia','My dog and Settings'],['Pod položkou Môj psík nájdete údaje a očkovania. V Nastaveniach sú kontakty, upozornenia a súhlasy. V ďalších nastaveniach môžete sprievodcu zopakovať.','My dog has details and vaccinations. Settings includes contact details, notifications and consents. You can restart the guide under More settings.']]) DICTIONARY.set(sk,en);
  for(const [sk,en] of [["V Môj psík nájdete údaje, viditeľnosť mena a fotky aj očkovania. Na lište sú aj Správy a E-shop. V Nastaveniach nájdete kontakty, súkromie, podmienky škôlky, upozornenia a jazyk. Tam si môžete znova spustiť aj Sprievodcu appkou.","My dog contains your dog’s details, name and photo visibility, and vaccinations. The bar also has Messages and Shop. In Settings you can find contacts, privacy, daycare terms, notifications and language, or restart the App guide."],["V šiestich krokoch vám ukážeme Prehľad, rezervácie a novú spodnú lištu. Sprievodcu môžete kedykoľvek preskočiť.","In six steps we’ll show you Overview, bookings and the new bottom bar. You can skip the guide at any time."],["V Prehľade otvorte Moje rezervácie. Ťuknite na Prihlásiť psíka, alebo na Pridať rezerváciu +, ak už rezerváciu máte. Zelené a žlté dni ukazujú voľné miesta. Posunutím doľava otvoríte ďalší dostupný mesiac.","In Overview, find My bookings. Tap Book for my dog, or Add booking + if you already have one. Green and yellow dates show remaining places. Swipe left for the next available month."],["V Prehľade vidíte rezervácie a stav schválenia. Cez Upraviť môžete podľa dostupnosti zmeniť odvoz alebo návštevu zrušiť. Ak chcete iný termín, sprievodca zrušením vás potom presunie rovno do kalendára.","Overview shows your bookings and their approval status. Tap Edit to change transport when available or cancel a visit. If you want another date, the cancellation flow takes you straight to the calendar."]]) DICTIONARY.set(sk,en);
  // v420: remaining built-in auth, dashboard, pass and reservation UI (never staff/client content).
  for(const [sk,en] of [
    ['Poslať nový overovací odkaz','Resend verification link'],
    ['Zatiaľ nemáte vytvorenú rezerváciu.','No bookings yet.'],
    ['Najbližšia rezervácia je neskôr než o dva týždne.','Your next booking is more than two weeks away.'],
    ['Prosíme o rezerváciu miesta do nedele 20:00.','Please book by Sunday at 8 PM.'],
    ['Posuňte pre zobrazenie ďalších dní →','Swipe to see more days →'],
    ['Rezervované návštevy','Booked visits'],
    ['Najbližšia návšteva · ','Next visit · '],
    ['Najbližšia návšteva, ','Next visit, '],
    ['Upraviť rezerváciu','Edit booking'],
    ['Schválená','Approved'],
    ['Zamietnutá','Declined'],
    ['Čaká na schválenie. Spolužiakov uvidíte po schválení rezervácie.','Pending approval. Classmates will appear once your booking is approved.'],
    ['Rezervácia bola zamietnutá.','The booking was declined.'],
    ['Zatiaľ sa neprihlásil žiaden spolužiak.','No daycare classmates have booked yet.'],
    ['Zobraziť spolužiakov v škôlke','See daycare classmates'],
    ['Rezervujte miesto pre svojho psíka. Vyberte si deň/dni nižšie.','Book a place for your dog. Choose your day(s) below.'],
    ['Očkovania nie sú platné','Vaccinations are not valid'],
    ['Očkovania sú platné','Vaccinations are valid'],
    ['Platné očkovania','Valid vaccinations'],
    ['Návštevy v škôlke:','Daycare visits:'],
    ['Použité','Used'],
    ['Použité vstupy','Visits used'],
    ['Platnosť bez obmedzenia','No expiry date'],
    ['Platnosť permanentky','Pass validity'],
    ['Platnosť do','Valid until'],
    ['Jednorazový vstup','Single visit'],
    ['Plánovaná permanentka','Planned pass'],
    ['Spoločná','Shared'],
    ['Zostáva platných','Valid remaining'],
    ['Upraviť fotky','Edit photos'],
    ['Všetky očkovania platné','All vaccinations valid'],
    ['Najprv zadajte platný e-mail použitý pri registrácii.','First enter the valid email you used to register.'],
    ['Nový odkaz môžete vyžiadať najskôr o 2 minúty. Skontrolujte zatiaľ posledný e-mail.','You can request another link in two minutes. Please check your latest email.'],
    ['Ak e-mail čaká na potvrdenie, poslali sme nový odkaz. Otvorte iba najnovšiu správu a nežiadajte opakovane ďalšie odkazy.','If your email is awaiting confirmation, we sent a new link. Open only the newest email and avoid requesting several links.'],
    ['E-mail ešte nie je potvrdený. Otvorte najnovší potvrdzovací e-mail. Ak odkaz nefunguje, požiadajte nižšie o nový.','Email not verified yet. Open the latest confirmation email, or request a new link below.'],
    ['Nesprávny e-mail alebo heslo. Ak ste ešte nepotvrdili e-mail, najprv použite najnovší potvrdzovací odkaz. Inak skúste obnoviť heslo.','Incorrect email or password. If your email is unverified, use the latest confirmation link. Otherwise, try resetting your password.'],
    ['Skontrolujte formát e-mailovej adresy a skúste to znova.','Check your email address format and try again.'],
    ['Priveľa pokusov. Chvíľu počkajte a skúste to znova.','Too many attempts. Please try again later.'],
    ['Prihlásenie sa nepodarilo. Skúste to znova.','Sign-in failed. Please try again.'],
    ['Zrušiť rezerváciu','Cancel booking'],
    ['Bez udania dôvodu','Without a reason'],
    ['Chcem zmeniť termín','I want to change the date'],
    ['Po uzávierke odošlite žiadosť o zrušenie v správe škôlke.','After the deadline, ask to cancel via a message to the daycare.'],
    ['Leptospiróza L4','Leptospirosis L4'],
    ['Niektoré očkovania už nie sú platné.','Some vaccinations have expired.'],
    ['Doplňte chýbajúce očkovania alebo doklad.','Add the missing vaccinations or vaccination record.'],
    ['Blíži sa koniec platnosti očkovania.','One or more vaccinations expire soon.'],
    ['Nezabudnite preočkovať svojho psíka a aktualizovať doklad, aby ste predišli zablokovaniu ďalších rezervácií.','Please renew the vaccination and update its record to avoid future booking restrictions.'],
    ['Prihlásený škôlkar','Daycare classmate'],['Taxík pri tejto rezervácii nemožno teraz upraviť.','Transport cannot be edited for this booking right now.'],
    ['Spolužiaci v škôlke','Daycare classmates'],
    ['Zatiaľ tu nie sú ďalší spolužiaci.','No other daycare classmates are here yet.'],
    ['📅 Moje rezervácie','📅 My bookings'],
    ['Pozrite si spolužiakov v škôlke ›','See daycare classmates ›'],
    ['Vybraté dni','Selected days'],
    ['Obsadené','Fully booked']
  ]) DICTIONARY.set(sk,en);
  // v421: built-in navigation/calendar/transport labels; never translate customer text,
  // staff-written notices, chat, or signed documents.
  for(const [sk,en] of [
    ['Prehľad','Overview'],['Hlavná navigácia','Main navigation'],
    ['Otvoriť produkty Chvostíkova v prehliadači','Open Chvostíkovo products in the browser'],
    ['Rezervácia škôlky','Daycare booking'],['Vyberte deň alebo dni','Choose a day or days'],
    ['Najbližšie dva týždne','Next two weeks'],['Psík','Dog'],['Obaja psíkovia','Both dogs'],['Obaja','Both'],['Predvybraté podľa minulého týždňa.','Preselected from last week.'],['Predvybraté podľa tohto týždňa.','Preselected from this week.'],['Výber môžete zmeniť. Rezerváciu odošlete sami.','You can change the selection. Submit the booking yourself.'],
    ['Opakované dni rezervácie','Recurring booking days'],['Tento týždeň','This week'],
    ['Budúci týždeň','Next week'],['O dva týždne','In two weeks'],
    ['Už len','Just a few more'],['pár údajov','details'],['Už len pár krokov','Just a few more steps'],
    ['Potvrďte termíny','Confirm your dates'],['Už len pár krokov a ste v škôlke.','Just a few more steps to daycare.'],['Už len pár údajov a ste v škôlke.','Just a few more details and you’re in daycare.'],['Už len pár údajov a ste v škôlke…','Just a few more details and you’re in daycare…'],['Vybraté dni','Selected days'],['Taxi podľa vybraného dňa','Taxi for the selected day'],['Už len pár krokov a ste v škôlke','Just a few more steps to daycare'],['Rezervácia úspešná','Booking request sent'],['Rezervácia odoslaná','Booking request sent'],['Neplatné alebo neúplné očkovanie','Expired or incomplete vaccination'],['Blížiaci sa koniec platnosti','Vaccination nearing expiry'],['Platné očkovanie','Valid vaccination'],['Dátum platnosti nie je zadaný','Expiry date not entered'],['Platnosť končí dnes','Expires today'],['Odoslaná na schválenie','Awaiting approval'],['Rezervácia úspešne odoslaná na schválenie','Booking request sent for approval'],['Odosielam rezerváciu…','Sending booking request…'],['Rezervujte potiahnutím','Swipe to book'],
    ['Potrebujete odvoz? 🚕','Need transport? 🚕'],[' · Vybrané',' · Selected'],
    ['Vybrané','Selected'],['Bez odvozu','No transport'],['S odvozom','With transport'],['Sledujte Chvostíkovo na sociálnych sieťach','Follow Chvostíkovo on social media'],['👍 Sledujte Chvostíkovo','👍 Follow Chvostíkovo'],['Jazyk','Language'],['🚕 S odvozom','🚕 With transport'],['Vyzdvihnutie','Pickup'],['Vyzdvihnutie aj dovoz','Pickup and drop-off'],['Do škôlky','To daycare'],['Do/zo škôlky','Round trip'],['Zo škôlky','From daycare'],['Rezervujte dnes do 20:00.','Book today by 8 PM.'],['Plánované čerpanie','Planned visit'],['Predbežný plán. Skutočné čerpanie potvrdí škôlka.','Estimated visit. Daycare confirms actual use.'],
    ['Dovoz domov','Drop-off home'],['Pridať taxík','Add transport'],
    ['Upraviť taxi','Edit transport'],['Pridať taxi','Add transport'],
    ['Taxík čaká na schválenie','Transport awaiting approval'],
    ['Prajete si zmeniť typ taxíka?','Change your transport option?'],
    ['Požiadať o zmenu','Request a change'],
    ['Nestihli ste rezervovať miesto do nedele?','Missed the Sunday booking deadline?'],
    ['Kliknite na deň, odošlite žiadosť a počkajte na schválenie. Pri plnej kapacite nám napíšte správu.','Select a day and submit your request for approval. If fully booked, message us.'],['Kliknite na deň, odošlite žiadosť a počkajte na schválenie v prípade voľného miesta.','Select a day, submit a request and wait for approval if space is available.'],['Tam aj späť','Round trip'],['Naraz môžete rezervovať najviac 15 dní. Ďalšie dni vyberte po odoslaní.','You can book up to 15 days at once. Choose more dates after submitting.'],
    ['Niektoré dni nemajú dostatok voľných miest.','Some days have limited availability.'],
    ['Kliknite na požadovaný deň a napíšte nám správu. O možnosti prihlásenia vás budeme informovať.','Select your preferred day and message us. We will let you know if a place becomes available.'],
    ['Čaká','Pending'],['Uplynulo','Past'],['Zatvorené','Closed'],['Plno','Full'],
    ['Napíšte nám','Message us'],['Obsadené','Occupied'],
    ['Zatvorené pre rezervácie','Bookings closed'],['Čaká na schválenie','Awaiting approval'],
    ['Schválená','Approved'],['Zamietnutá','Declined'],
    ['Rezervujte miesto pre svojho psíka. Vyberte si deň/dni nižšie.','Book a place for your dog. Select your day(s) below.'],
    ['Pridať taxík','Add transport'],['Odvoz','Transport'],
    ['Zobraziť spolužiakov v škôlke','See daycare classmates'],
    ['Oznamy škôlky','Daycare announcements'],
    ['Načítavanie aplikácie','Loading app'],['Psia škôlka','Dog daycare']
  ]) DICTIONARY.set(sk,en);
  // Complete app-owned onboarding, legal status, photo and install presentation.
  for(const [sk,en] of [
 [
  "Preskočiť na obsah",
  "Skip to content"
 ],
 [
  "Chvostíkovo · Všetky práva vyhradené.",
  "Chvostíkovo · All rights reserved."
 ],
 [
  "Odporúčame vyplniť – psíka bude čakať narodeninové prekvapenie. 🎂",
  "We recommend entering this — your dog will have a birthday surprise. 🎂"
 ],
 [
  "Dátum narodenia nemôže byť v budúcnosti.",
  "The date of birth cannot be in the future."
 ],
 [
  "Váha (kg)",
  "Weight (kg)"
 ],
 [
  "Kastrovaný / sterilizovaná",
  "Neutered / spayed"
 ],
 [
  "(ak psík nejaké má)",
  "(if applicable)"
 ],
 [
  "Alergie, lieky a zdravotné obmedzenia",
  "Allergies, medication and health restrictions"
 ],
 [
  "Povaha a ďalšie informácie",
  "Temperament and additional information"
 ],
 [
  "Infekčné ochorenia (DHPPi+L)",
  "Infectious diseases (DHPPi+L)"
 ],
 [
  "Psinka · infekčný zápal pečene · parvoviróza",
  "Distemper · infectious hepatitis · parvovirus"
 ],
 [
  "Psia parainfluenza · leptospiróza",
  "Canine parainfluenza · leptospirosis"
 ],
 [
  "Psinka · infekčný zápal pečene · parvoviróza · psia parainfluenza · leptospiróza",
  "Distemper · infectious hepatitis · parvovirus · canine parainfluenza · leptospirosis"
 ],
 [
  "Registrácia je úspešná",
  "Registration successful"
 ],
 [
  "Účet je pripravený. Teraz čakáme na priradenie vášho psíka k profilu.",
  "Your account is ready. We are now waiting for your dog to be linked to your profile."
 ],
 [
  "Po priradení vám pošleme upozornenie a aplikácia sa automaticky sprístupní.",
  "Once your dog is linked, we will notify you and the app will become available automatically."
 ],
 [
  "Potom si vyhraďte približne 5 minút na pravidlá škôlky, kontrolu údajov psíka a doplnenie platnosti očkovaní aj fotografií očkovacieho preukazu.",
  "Then allow about 5 minutes to read the daycare rules, check your dog's details, enter vaccination expiry dates and add photos of the vaccination record."
 ],
 [
  "Zapnúť upozornenia?",
  "Enable notifications?"
 ],
 [
  "Pripomenieme vám návštevu deň vopred a upozorníme vás na rezervácie, správy a blížiaci sa koniec platnosti očkovania či permanentky.",
  "We will remind you the day before a visit and notify you about bookings, messages and upcoming vaccination or pass expiry."
 ],
 [
  "Zapnúť upozornenia",
  "Enable notifications"
 ],
 [
  "Teraz nie",
  "Not now"
 ],
 [
  "Súkromie psíka",
  "Your dog's privacy"
 ],
 [
  "Zobraziť meno a fotku psíka?",
  "Share your dog's name and photo?"
 ],
 [
  "Ak to povolíte, meno a fotku vášho psíka uvidia ostatní majitelia, ktorí majú psíka prihláseného v rovnaký deň. Toto nastavenie môžete kedykoľvek neskôr zmeniť.",
  "If you allow this, other owners whose dogs are booked for the same day will see your dog's name and photo. You can change this setting at any time."
 ],
 [
  "Áno, zobrazovať",
  "Yes, share"
 ],
 [
  "Nie, ponechať anonymne",
  "No, keep anonymous"
 ],
 [
  "Doplňte údaje o psíkovi",
  "Complete your dog's details"
 ],
 [
  "Najprv doplňte pár základných údajov o psíkovi.",
  "First, enter some basic details about your dog."
 ],
 [
  "Potom doplníte povinné očkovania. Bez nich nie je možné využívať rezervačný systém ani vytvárať rezervácie do škôlky.",
  "Then add the required vaccinations. Until they are added, the booking system and daycare bookings are unavailable."
 ],
 [
  "Pridať fotku psíka?",
  "Add a photo of your dog?"
 ],
 [
  "Ak chcete, môžete si do svojho účtu pridať fotku psíka. Fotku môžete pridať alebo zmeniť aj neskôr v časti Môj psík.",
  "You can add a photo of your dog to your account if you wish. You can also add or change it later under My dog."
 ],
 [
  "Pridať fotku",
  "Add photo"
 ],
 [
  "Ochrana údajov",
  "Data protection"
 ],
 [
  "Otvoriť súhlas",
  "View consent"
 ],
 [
  "Otvoriť pravidlá škôlky",
  "View daycare rules"
 ],
 [
  "Overujem potvrdenie…",
  "Checking acceptance…"
 ],
 [
  "Čakajú na potvrdenie",
  "Awaiting acceptance"
 ],
 [
  "Dokument zatiaľ nie je aktívny",
  "The document is not active yet"
 ],
 [
  "Odsúhlasené",
  "Accepted"
 ],
 [
  "Overujem…",
  "Checking…"
 ],
 [
  "Nepotvrdené",
  "Not accepted"
 ],
 [
  "Potvrdené verzie sa nepodarilo načítať.",
  "Accepted versions could not be loaded."
 ],
 [
  "Pripravujem PDF potvrdenej verzie…",
  "Preparing the accepted document PDF…"
 ],
 [
  "Kontrola historického dokumentu zlyhala.",
  "The historical document could not be verified."
 ],
 [
  "PDF sa nepodarilo vytvoriť.",
  "The PDF could not be created."
 ],
 [
  "Podmienky škôlky boli potvrdené.",
  "Daycare terms accepted."
 ],
 [
  "Podmienky sa nepodarilo potvrdiť.",
  "The terms could not be accepted."
 ],
 [
  "Pravidlá sa nepodarilo načítať.",
  "The daycare rules could not be loaded."
 ],
 [
  "Fotka psíka",
  "Dog photo"
 ],
 [
  "Vyberte, čo chcete s fotkou urobiť.",
  "Choose what you would like to do with the photo."
 ],
 [
  "Upraviť aktuálnu fotku",
  "Edit current photo"
 ],
 [
  "Nahrať novú fotku",
  "Upload a new photo"
 ],
 [
  "Zmazať fotku",
  "Delete photo"
 ],
 [
  "Upraviť fotku",
  "Edit photo"
 ],
 [
  "Fotku posuňte jedným prstom. Dvoma prstami ju priblížte.",
  "Drag the photo with one finger. Pinch with two fingers to zoom."
 ],
 [
  "Použiť fotku",
  "Use photo"
 ],
 [
  "Fotka je uložená.",
  "Photo saved."
 ],
 [
  "Fotka bola zmazaná.",
  "Photo deleted."
 ],
 [
  "Aktuálnu fotku sa nepodarilo otvoriť na úpravu. Skúste nahrať novú.",
  "The current photo could not be opened for editing. Try uploading a new one."
 ],
 [
  "Návštevy v škôlke",
  "Daycare visits"
 ],
 [
  "Návštevy celkovo",
  "Total visits"
 ],
 [
  "Mesačné návštevy",
  "Monthly visits"
 ],
 [
  "Mesačné štatistiky zatiaľ nie sú k dispozícii.",
  "Monthly statistics are not available yet."
 ],
 [
  "Návštevy psíka v škôlke",
  "Your dog's daycare visits"
 ],
 [
  "Účet, upozornenia a súhlasy",
  "Account, notifications and consents"
 ],
 [
  "Vyberiem sám",
  "I'll choose myself"
 ],
 [
  "Dni sa len označia, rezerváciu odošlete sami.",
  "The days are only selected; you submit the booking yourself."
 ],
 [
  "Pre dodatočné prihlásenie kliknite na požadovaný deň a napíšte nám správu.",
  "For a late booking, select the desired day and send us a message."
 ],
 [
  "Zrušiť taxík",
  "Cancel transport"
 ],
 [
  "Požiadať o taxi",
  "Request transport"
 ],
 [
  "🐶 Pozrite si, s kým bude váš psík v škôlke...",
  "🐶 See who will be at daycare with your dog..."
 ],
 [
  "× Zrušiť rezerváciu",
  "× Cancel booking"
 ],
 [
  "🚕 Taxi čaká na schválenie",
  "🚕 Transport awaiting approval"
 ],
 [
  "Zatiaľ nemáte rezervovaný žiadny deň.",
  "You do not have any booked days yet."
 ],
 [
  "Kliknite na tlačidlo vyššie a vyberte si termín",
  "Tap the button above and choose a date"
 ],
 [
  "pre vášho psíka.",
  "for your dog."
 ],
 [
  "Posuňte doľava pre ďalší mesiac",
  "Swipe left for the next month"
 ],
 [
  "Nasledujúce dni",
  "Upcoming days"
 ],
 [
  "Prosíme o rezerváciu na ďalší týždeň do nedele 20:00.",
  "Please book next week's visits by Sunday at 8 PM."
 ],
 [
  "Jednorazový",
  "Single visit"
 ],
 [
  "Zatiaľ tu nemáte žiadne správy.",
  "You do not have any messages yet."
 ],
 [
  "🐾 Pred rezerváciou",
  "🐾 Before booking"
 ],
 [
  "Zobraziť meno psa a fotku ostatným",
  "Share your dog's name and photo with others"
 ],
 [
  "Súhlas môžete kedykoľvek vypnúť.",
  "You can withdraw consent at any time."
 ],
 [
  "Permanentka je pripravená",
  "Your pass is ready"
 ],
 ["Novú 10-vstupovú permanentku sme zaradili k vášmu psíkovi. V prehľade ju uvidíte ako 0/10 a jej platnosť sa počíta na 2 mesiace od prvého použitia. Uhradíte ju pri návšteve škôlky.", "We have assigned a new 10-visit pass to your dog. It appears as 0/10 in Overview, valid for two months from the first visit used. Pay for it during a daycare visit."],
 ["Novú 10-vstupovú permanentku sme zaradili k vášmu psíkovi. V prehľade ju uvidíte ako 0/10 a jej platnosť sa počíta na 5 týždňov od prvého použitia. Uhradíte ju pri návšteve škôlky.", "We have assigned a new 10-visit pass to your dog. It appears as 0/10 in Overview, valid for five weeks from the first visit used. Pay for it during a daycare visit."],
 ["Novú spoločnú 10-vstupovú permanentku sme zaradili k vašim psíkom. V prehľade ju uvidíte ako 0/10 a jej platnosť sa počíta na 2 mesiace od prvého použitia. Uhradíte ju pri návšteve škôlky.", "We have assigned a new shared 10-visit pass to your dogs. It appears as 0/10 in Overview, valid for two months from the first visit used. Pay for it during a daycare visit."],
 ["Novú spoločnú 10-vstupovú permanentku sme zaradili k vašim psíkom. V prehľade ju uvidíte ako 0/10 a jej platnosť sa počíta na 5 týždňov od prvého použitia. Uhradíte ju pri návšteve škôlky.", "We have assigned a new shared 10-visit pass to your dogs. It appears as 0/10 in Overview, valid for five weeks from the first visit used. Pay for it during a daycare visit."],
 ["Novú 20-vstupovú permanentku sme zaradili k vášmu psíkovi. V prehľade ju uvidíte ako 0/20 a jej platnosť sa počíta na 2 mesiace od prvého použitia. Uhradíte ju pri návšteve škôlky.", "We have assigned a new 20-visit pass to your dog. It appears as 0/20 in Overview, valid for two months from the first visit used. Pay for it during a daycare visit."],
 ["Novú spoločnú 20-vstupovú permanentku sme zaradili k vašim psíkom. V prehľade ju uvidíte ako 0/20 a jej platnosť sa počíta na 2 mesiace od prvého použitia. Uhradíte ju pri návšteve škôlky.", "We have assigned a new shared 20-visit pass to your dogs. It appears as 0/20 in Overview, valid for two months from the first visit used. Pay for it during a daycare visit."],
 ["Platí 5 týždňov od prvého použitia", "Valid for five weeks from the first visit used"],
 ["5 týždňov od 1. vstupu", "5 weeks from the first visit"],
 ["Platí 2 mesiace od prvého použitia", "Valid for two months from the first visit used"],
 ["2 mesiace od 1. vstupu", "2 months from the first visit"],
 ["Novú 10-vstupovú permanentku sme zaradili k vášmu psíkovi. V prehľade ju uvidíte ako 0/10 a jej platnosť začne prvým použitím. Uhradíte ju pri návšteve škôlky.", "We have assigned a new 10-visit pass to your dog. It appears as 0/10 in Overview, with validity starting at the first visit used. Pay for it during a daycare visit."],
 [
  "Novú 10-vstupovú permanentku sme zaradili k vášmu psíkovi. V prehľade ju uvidíte ako 0/10 a jej platnosť sa počíta na 2 mesiace od prvého naplánovaného vstupu. Uhradíte ju pri návšteve škôlky.",
  "We have assigned a new 10-visit pass to your dog. It appears as 0/10 in Overview, with validity calculated as two months from the first scheduled visit. Pay for it during a daycare visit."
 ],
 [
  "Ďakujem",
  "Thank you"
 ],
 [
  "Počet vstupov",
  "Number of visits"
 ],
 [
  "Platnosť začne prvým využitím. Kúpu potvrdí personál.",
  "Validity starts with the first visit used. Staff will confirm the purchase."
 ],
 [
  "Máte záujem o novú permanentku?",
  "Would you like a new pass?"
 ],
 [
  "Predchádzajúca permanentka sa skončila alebo už má rezervované všetky vstupy. Chcete pokračovať s novou 10-vstupovou permanentkou?",
  "Your previous pass has expired or all its visits are already booked. Would you like to continue with a new 10-visit pass?"
 ],
 [
  "Rezervácie sa budú počítať ako vstupy z novej 10-vstupovej permanentky. Permanentku uhradíte pri najbližšej návšteve škôlky.",
  "Bookings will count towards the new 10-visit pass. Pay for it at your next daycare visit."
 ],
 [
  "Áno, mám záujem",
  "Yes, I'm interested"
 ],
 [
  "Pokračovať jednorazovo",
  "Continue with a single visit"
 ],
 [
  "Posledný vstup z permanentky",
  "Last visit on your pass"
 ],
 [
  "Dajte nám vedieť tlačidlom nižšie.",
  "Let us know using the button below."
 ],
 [
  "Platnosť novej permanentky začne až jej prvým použitím.",
  "The new pass will only become valid from its first use."
 ],
 [
  "Odoslaním záujmu nevzniká povinnosť platby ani automatický nákup permanentky. Ide iba o informáciu pre Chvostíkovo, že máte o novú permanentku záujem.",
  "Expressing interest does not create a payment obligation or automatically purchase a pass. It only tells Chvostíkovo that you are interested in a new pass."
 ],
 [
  "Mám záujem o novú permanentku",
  "I'm interested in a new pass"
 ],
 [
  "Neskôr",
  "Later"
 ],
 [
  "Vybrané nové fotografie",
  "New photos selected"
 ],
 [
  "Upraviť fotky očkovania",
  "Edit vaccination photos"
 ],
 [
  "Cez ceruzku nahraďte pôvodnú fotku aktuálnou alebo vymažte nepotrebnú fotku.",
  "Use the pencil to replace the original photo with a current one or delete a photo you no longer need."
 ],
 [
  "Vyberte fotografiu na výmenu.",
  "Select a photo to replace."
 ],
 [
  "Nahradiť fotku",
  "Replace photo"
 ],
 [
  "Vymazať fotku",
  "Delete photo"
 ],
 [
  "Dátumy očkovaní zostali nezmenené. Nie je potrebná ďalšia kontrola škôlkou.",
  "Vaccination dates are unchanged. No further daycare review is needed."
 ],
 [
  "Údaje psíka sú uložené. Platné očkovania ostali zachované.",
  "Your dog's details are saved. Valid vaccinations have been retained."
 ],
 [
  "Údaje sú uložené. Očkovania môžete doplniť aj neskôr.",
  "Details saved. You can add vaccinations later."
 ],
 [
  "Fotografie očkovacieho preukazu sú uložené.",
  "Vaccination record photos saved."
 ],
 [
  "Pridajte si Chvostíkovo ako aplikáciu",
  "Install Chvostíkovo as an app"
 ],
 [
  "Je to najjednoduchší spôsob, ako mať rezervácie, správy a upozornenia vždy poruke.",
  "It is the easiest way to keep bookings, messages and notifications close at hand."
 ],
 [
  "Nainštalovať aplikáciu",
  "Install app"
 ],
 [
  "Inštalovať aplikáciu",
  "Install app"
 ],
 [
  "Otvorte menu prehliadača.",
  "Open the browser menu."
 ],
 [
  "Vyberte možnosť",
  "Choose the option"
 ],
 [
  "⋯ → Zdieľať → Zobraziť viac",
  "⋯ → Share → View more"
 ],
 [
  "Otvoriť ako webovú apku",
  "Open as Web App"
 ],
 [
  "Pridať",
  "Add"
 ],
 [
  ", potvrďte",
  ", confirm"
 ],
 [
  "a otvorte Chvostíkovo cez ikonu na ploche.",
  "and open Chvostíkovo using its Home Screen icon."
 ],
 [
  "Chrome potvrdil pridanie aplikácie.",
  "Chrome confirmed that the app was added."
 ],
 [
  "Ikona Chvostíkova sa môže zobraziť až po chvíli. Otvorte aplikáciu cez jej ikonu v telefóne.",
  "The Chvostíkovo icon may take a moment to appear. Open the app using its icon on your phone."
 ],
 [
  "Android spracúva inštaláciu.",
  "Android is processing the installation."
 ],
 [
  "Dokončenie aj bezpečnostná kontrola môžu chvíľu trvať. Sledujte systémové upozornenia.",
  "Installation and security checks may take a moment. Follow the system notifications."
 ],
 [
  "Chrome zatiaľ nepotvrdil výsledok inštalácie.",
  "Chrome has not yet confirmed the installation result."
 ],
 [
  "Chrome nepotvrdil dokončenie inštalácie.",
  "Chrome has not confirmed that installation is complete."
 ],
 [
  "Ak už vidíte ikonu Chvostíkova, skúste ju otvoriť. Ak nie, používajte zatiaľ aplikáciu v Chrome. Pri upozornení na nebezpečnú aplikáciu ochranu neobchádzajte a dajte nám vedieť.",
  "If you already see the Chvostíkovo icon, try opening it. Otherwise, use the app in Chrome for now. If a security warning appears, do not bypass the protection and let us know."
 ],
 [
  "a potvrďte inštaláciu. Android môže aplikáciu bezpečnostne kontrolovať. Ak upozorní na nebezpečnú aplikáciu, prečítajte si podrobnosti a pri bezpečnostnom riziku inštaláciu prerušte. Chvostíkovo možno používať aj v Chrome.",
  "and confirm installation. Android may perform a security check. If it warns that the app is unsafe, read the details and stop installation if there is a security risk. You can also use Chvostíkovo in Chrome."
 ],
 [
  ". Keď prehliadač ponúkne inštaláciu, kliknite na",
  ". When the browser offers installation, tap"
 ],
 [
  "a potvrďte ju. Ak Android varuje pred nebezpečnou aplikáciou, prečítajte si podrobnosti a pri bezpečnostnom riziku inštaláciu prerušte. Chvostíkovo môžete používať aj v Chrome.",
  "and confirm. If Android warns that the app is unsafe, read the details and stop installation if there is a security risk. You can also use Chvostíkovo in Chrome."
 ],
 [
  "Odkaz je neplatný alebo jeho platnosť vypršala. Vyžiadajte si nový potvrdzovací e-mail alebo obnovenie hesla.",
  "The link is invalid or has expired. Request a new confirmation email or reset your password."
 ],
 [
  "E-mail je potvrdený. Môžete sa prihlásiť.",
  "Your email is verified. You can sign in."
 ],
 [
  "Odkaz na obnovu hesla sme poslali na váš e-mail.",
  "We have sent a password reset link to your email."
 ],
 [
  "Prihlásenie vypršalo. Prihláste sa znova.",
  "Your session has expired. Please sign in again."
 ],
 [
  "Údaje sa nepodarilo obnoviť. Skúste to znova o chvíľu.",
  "The data could not be refreshed. Try again in a moment."
 ],
 [
  "Aplikáciu sa nepodarilo načítať. Skúste to znova.",
  "The app could not be loaded. Please try again."
 ]
]) DICTIONARY.set(sk,en);
  for(const [sk,en] of [["Vitajte!", "Welcome!"], ["Prihláste sa do zákazníckej appky psej škôlky.", "Sign in to the dog daycare app."], ["Už len pár údajov a ste v škôlke.", "Just a few more details and you’re in daycare."], ["Pozrite si e-mail", "Check your email"], ["Škôlka vo vašom vrecku", "Daycare in your pocket"], ["Všetko dôležité o škôlke na jednom mieste.", "Everything you need for daycare in one place."], ["Preukaz psíka", "Dog passport"], ["Registrovať sa", "Sign up"], ["Prihlásenie alebo registrácia", "Sign in or sign up"], ["Poslali sme vám odkaz na aktiváciu účtu", "We’ve sent you an account activation link"], ["Kliknite na „Potvrdiť e-mail“. Potom sa vráťte sem a prihláste sa.", "Click “Confirm email”, then return here and sign in."], ["Správa neprišla? Skontrolujte aj spam alebo si vyžiadajte nový odkaz.", "Didn’t get the email? Check your spam folder or request a new link."], ["Účet je pripravený.", "Your account is ready."], ["Keď ho priradíme k vášmu profilu, v appke sa zobrazí jeho", "Once we link your dog to your profile, the app will show its"], ["preukaz", "dog record"], ["a budete môcť pokračovať s vyplnením", "and you will be able to continue filling in"], ["údajov a očkovaní", "details and vaccinations"], ["Termín u veterinára a aktualizácia očkovania (ak je dostupná)", "Vet appointments and vaccination updates (where available)"], ["Ešte k nemu priradíme vášho psíka.", "We still need to link your dog to it."], ["Čakáme na pridelenie psíka", "Waiting for your dog to be linked"], ["Keď ho priradíme k vášmu profilu, v appke sa zobrazí jeho preukaz a budete môcť pokračovať s vyplnením údajov a očkovaní.", "When we link your dog to your profile, the dog passport will appear in the app so you can add their details and vaccinations."], ["Zapnite si upozornenia", "Turn on notifications"], ["Aby vám nič dôležité neušlo.", "Don’t miss anything important."], ["Na čo vás aplikácia upozorní", "What we’ll notify you about"], ["Rezervácie a ich zmeny", "Bookings and changes"], ["Správy a oznamy zo škôlky", "Messages and daycare announcements"], ["Blížiaci sa koniec platnosti očkovania", "Vaccinations due to expire"], ["Blížiaci sa koniec platnosti permanentky", "Passes due to expire"], ["Možno neskôr", "Maybe later"], ["Fotku sa nepodarilo nahrať. Skúste znova.", "We could not upload the photo. Try again."]])DICTIONARY.set(sk,en);
  DICTIONARY.set('Kliknite na „Potvrdiť e-mail“.','Click “Confirm email”.');
  DICTIONARY.set('Potom sa vráťte sem a prihláste sa.','Then return here and sign in.');
  // v414: the new dock shortcut is an external catalog link, not an in-app checkout.
  DICTIONARY.set('Podľa mena vám priradíme psíka','We’ll match your dog to your account by name');
  DICTIONARY.set('V prípade dvoch psíkov vyplňte mená oddelené čiarkou.','For two dogs, separate their names with a comma.');
  DICTIONARY.set('E-mail ešte nie je potvrdený.','Your email isn’t confirmed yet.');
  DICTIONARY.set('E-shop','Shop');
  const root = document.getElementById('authView');
  const controls = document.getElementById('customerLocaleSwitchV408');
  if (!root || !controls) return;
  const original = new WeakMap();
  const knownAttributes = new WeakMap();
  let lang = 'sk';
  try {
    const requested = new URL(location.href).searchParams.get('lang');
    lang = requested === 'en' || requested === 'sk' ? requested :
      localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'sk';
  } catch (_) { lang = 'sk'; }
  try { if (new URL(location.href).searchParams.has('lang')) localStorage.setItem(STORAGE_KEY, lang); } catch (_) {}
  const dynamicRootIds=['rememberLoginDialogV500','appView','customerGuideV358','dogDetailsModal','bookingPickerV37',
    'privacyInfoModal','schoolTermsModal','schoolRulesModalV55','schoolTermsReadModal',
    'customerContactModal','customerGradebookModal','dogSettingsModalV36',
    'dogDetailsOnboardingModalV75','waitingDogAssignmentModalV75','shareOnboardingModalV75',
    'loading','toast','startupRecoveryV359','pushOnboardingModalV75','personalPhotoOnboardingV162',
    'installGuideModal','photoCropModal','photoActionsModalV89','passInterestConfirmationV44',
    'passRenewalModalV38','dogVisitsModalV99','betaVersionModal','vaccProofEditorV244',
    'customerDesignModal','bookingTaxiEditV201'];
  // The fixed dock sits outside #appView, so it must be translated as well.
  const roots=()=>[root,document.querySelector('.bottom-nav'),document.querySelector('.skip-link'),...dynamicRootIds.map(id=>document.getElementById(id))].filter(Boolean);
  // Never translate user/staff-authored content or the signed canonical terms body.
  const excluded='script,style,textarea,[contenteditable="true"],.design-roster-row:not([data-anonymous="true"]) strong,.design-friend-photo,.design-edit-dogs,.design-guidance-dog-v477,#messageThread,.message-thread,#announcementNotice,#notificationList,.customer-bulletin-dialog-v229,.customer-bulletin-history-row-v229,#schoolTermsBody,#schoolRulesBodyV55,#schoolTermsReadBody';
  // App-owned onboarding dialogs use .legal-body for layout too; only signed terms stay untranslated.
  const skip=element=>!!element?.closest?.(excluded) ||
    (!!element?.closest?.('.legal-body') &&
      !element.closest('#privacyInfoModal,#dogDetailsOnboardingModalV75,#waitingDogAssignmentModalV75,#shareOnboardingModalV75,#dogSettingsModalV36,#customerContactModal,#customerGradebookModal,#pushOnboardingModalV75,#personalPhotoOnboardingV162,#installGuideModal,#passInterestConfirmationV44,#passRenewalModalV38,#dogVisitsModalV99,#betaVersionModal'));
  const weekdayEn={pondelok:'Monday',utorok:'Tuesday',streda:'Wednesday',štvrtok:'Thursday',piatok:'Friday',sobota:'Saturday',nedeľa:'Sunday'};
  const dayShortEn={Po:'Mon',Ut:'Tue',St:'Wed','Št':'Thu',Pi:'Fri',So:'Sat',Ne:'Sun'};
  const monthsEn=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const translate = (text,element) => {
    if(element?.matches?.('.calendar-weekletters-v438 [data-weekday-index]'))return ['Mon','Tue','Wed','Thu','Fri'][Number(element.dataset.weekdayIndex)]||null;
    if(element?.matches?.('.calendar-month-v438')){const sk=['Január','Február','Marec','Apríl','Máj','Jún','Júl','August','September','Október','November','December'],en=['January','February','March','April','May','June','July','August','September','October','November','December'];const parts=text.match(/^(.+?) (\d{4})$/);const name=en[sk.indexOf(parts?parts[1]:text)];return name?(parts?name+' '+parts[2]:name):null;}
    const weekRange=text.match(/^Tento týždeň · (.+)$/);if(weekRange)return 'This week · '+weekRange[1];
    if(element?.matches?.('.selected-day-single-v499 .taxi-switch-v479 button>span')){if(text==='Bez odvozu')return 'No ride';if(text==='S odvozom')return 'With ride';}
    const exact=DICTIONARY.get(text);if(exact)return exact;
    if(element?.closest?.('#schoolTermsModal,#schoolTermsReadModal,#schoolRulesModalV55,.customer-legal-doc-v105')){
      if(/^Verzia:?\s+.+$/.test(text))return text.replace(/^Verzia/,'Version');
      if(/^Moje potvrdené verzie \(\d+\)$/.test(text))return text.replace('Moje potvrdené verzie','My accepted versions');
      if(/^(?:✓ )?Potvrdené dňa |^Pravidlá potvrdené /.test(text))return text.replace('Potvrdené dňa','Accepted on').replace('Pravidlá potvrdené','Terms accepted').replace(' · Verzia ',' · Version ');
      if(element.id==='schoolTermsDog'&&/ · Verzia /.test(text))return text.replace(/ · Verzia (.*)$/,' · Version $1');
    }
    if(/^Testujete aplikáciu Chvostíkovo Beta [\d.]+\. Ak narazíte na chybu, napíšte nám cez Správy alebo nám pošlite správu na Instagrame\.$/.test(text))return text.replace(/^Testujete aplikáciu Chvostíkovo Beta ([\d.]+)\..*$/,'You are testing Chvostíkovo Beta $1. If you find a problem, contact us via Messages or Instagram.');
    // Only calendar UI may contain short weekday abbreviations. Never map
    // ordinary names, announcements, signed text or user-entered data.
    if(element?.closest?.('#bookingPickerV37,.booking-picker-v37,.design-selected-day,#designBookingCarousel,.design-visit-card,#customerDesignModalSubtitle')){
      if(element?.matches?.('.selected-day-date-v499')){
        const compact=text.match(/^(Po|Ut|St|Št|Pi|So|Ne)\. (\d{1,2})\. (\d{1,2})\.$/);
        if(compact)return dayShortEn[compact[1]]+' '+compact[2]+'/'+compact[3];
      }
      const shortDay=text.slice(0,1).toUpperCase()+text.slice(1).toLowerCase();
      if(dayShortEn[shortDay])return dayShortEn[shortDay];
      const date=text.match(/^(pondelok|utorok|streda|štvrtok|piatok|sobota|nedeľa)\s+(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?$/i);
      if(date)return weekdayEn[date[1].toLowerCase()]+', '+Number(date[2])+' '+monthsEn[Number(date[3])-1]+' '+date[4];
      if(weekdayEn[text.toLowerCase()])return weekdayEn[text.toLowerCase()];
    }
    let availability=text.match(/^Voľné: (\d+)$/);
    if(availability)return 'Free: '+availability[1];
    availability=text.match(/^(\d+)\s+voľné$/);
    if(availability)return availability[1]+' places left';
    availability=text.match(/^Obsadené\s+(\d+)\s+z\s+(\d+)\s+miest$/);
    if(availability)return 'Occupied: '+availability[1]+' of '+availability[2]+' places';
    availability=text.match(/^(Vyzdvihnutie aj dovoz|Vyzdvihnutie|Dovoz domov|Tam aj späť)\s*·\s*(\d+\s*€)$/);
    if(availability)return (DICTIONARY.get(availability[1])||availability[1])+' · '+availability[2];
    availability=text.match(/^Potiahnite · (\d+)\s+(deň|dni|dní)$/);
    if(availability)return 'Swipe · '+availability[1]+(availability[1]==='1'?' day':' days');
    availability=text.match(/^Rezervovať\s+(\d+)\s+(deň|dni|dní)$/);
    if(availability)return 'Book '+availability[1]+' days';
    availability=text.match(/^Potrebujete odvoz\?\s*🚕(\s*·\s*Vybrané)?$/);
    if(availability)return 'Need transport? 🚕'+(availability[1]?' · Selected':'');
    availability=text.match(/^Taxi na\s+(.+)$/);
    if(availability)return 'Transport on '+availability[1];
    availability=text.match(/^Upraviť rezerváciu na\s+(.+)$/);
    if(availability)return 'Edit booking on '+availability[1];

    let match=text.match(/^([0-9]+) z ([0-9]+)$/);
    if(match)return match[1]+' of '+match[2];
    match=text.match(/^([0-9]+) z ([0-9]+) vstupov$/);
    if(match)return match[1]+' of '+match[2]+' visits';
    match=text.match(/^(?:Zostáva|Zostávajú) ([0-9]+) (deň|dni|dní)$/);
    if(match)return match[1]+(match[1]==='1'?' day remaining':' days remaining');
    match=text.match(/^Platnosť skončila pred ([0-9]+) (dňom|dňami)$/);
    if(match)return 'Expired '+match[1]+(match[1]==='1'?' day ago':' days ago');
    match=text.match(/^Platnosť: ešte ([0-9]+) (deň|dni|dní)$/);
    if(match)return Number(match[1])===1?'Valid for 1 more day':'Valid for '+match[1]+' more days';
    match=text.match(/^Návštevy v škôlke:\s*([0-9]+)$/);
    if(match)return 'Daycare visits: '+match[1];
    match=text.match(/^Vyu(?:žiť|žite) do (.+)$/);
    if(match)return 'Use by '+match[1];
    match=text.match(/^(?:(.*?) · )?Vstup (\d+) z (\d+)$/);if(match)return (match[1]?match[1]+' · ':'')+'Visit '+match[2]+' of '+match[3];
    match=text.match(/^(Na rezerváciu zostáva(?:jú)? (\d+) (?:deň|dni|dní)|Rezervujte dnes) · do nedele (.+?) do 20:00\.$/);
    if(match)return (match[2]?(Number(match[2])===1?'1 day left to book':match[2]+' days left to book'):'Book today')+' · Sunday '+match[3]+', 8:00 PM.';
    if(text==='Kliknite na Rezervovať miesto, vyberte deň, odošlite žiadosť a počkajte na schválenie v prípade voľného miesta.')return 'Tap Book a spot, choose a day, send a request and wait for approval if a spot is available.';
    match=text.match(/^Platnosť do (.+)$/);
    if(match)return 'Valid until '+match[1];
    match=text.match(/^Platí do (.+)$/);
    if(match)return 'Valid until '+match[1];
    match=text.match(/^Prosíme o rezerváciu miesta (?:na nasledujúci týždeň )?do nedele (.+?) do 20:00\.$/);
    if(match)return 'Please book by Sunday '+match[1]+', 8:00 PM.';
    return null;
  };
  const bare = node => (node?.nodeValue || '').trim();
  function updateText(node) {
    if (node.nodeType !== 3 || !node.parentElement ||
      skip(node.parentElement)) return;
    const current = bare(node);
    if (!current) return;
    let record = original.get(node);
    if (!record || (current !== record.sk && current !== record.en)) {
      const context=node.parentElement.closest('.customer-aria-bubble-v482');
      const en = context&&current==='a ste v škôlke'
        ? (context.classList.contains('customer-boot-message-v474')?'to daycare':'and you’re in daycare')
        : translate(current,node.parentElement);
      if (!en) return;
      record = {sk: current, en};
      original.set(node, record);
    }
    const next = lang === 'en' ? record.en : record.sk;
    if (current === next) return;
    const value = node.nodeValue;
    const leading = value.match(/^\s*/)?.[0] || '';
    const trailing = value.match(/\s*$/)?.[0] || '';
    node.nodeValue = leading + next + trailing;
  }
  function updateAttributes(scopes=roots()) {
    for(const scope of scopes) for(const element of [scope,...scope.querySelectorAll('[aria-label],[title],[placeholder]')]){
      if(skip(element))continue;
      let records=knownAttributes.get(element);
      if(!records){records=new Map();knownAttributes.set(element,records);}
      for(const attribute of ['aria-label','title','placeholder']){
        const current=element.getAttribute(attribute);
        if(current===null||!current.trim())continue;
        let record=records.get(attribute);
        if(!record||(current!==record.sk&&current!==record.en)){
          const en=translate(current,element);if(!en)continue;
          record={sk:current,en};records.set(attribute,record);
        }
        const next=lang==='en'?record.en:record.sk;
        if(current!==next)element.setAttribute(attribute,next);
      }
    }
  }
  // A bulletin may be active in the archive without being featured on Overview.
  // Reuse the authoritative unread counter; never infer unread from the carousel.
  const unreadSourceV421=document.getElementById('customerAnnouncementsCountV363');
  const dogSummaryV421=document.querySelector('#menuDogGroup > summary');
  let dogUnreadV421=null;
  if(unreadSourceV421&&dogSummaryV421){
    dogUnreadV421=document.createElement('span');
    dogUnreadV421.className='customer-dog-unread-v421 hidden';
    dogUnreadV421.setAttribute('aria-hidden','true');
    dogSummaryV421.insertBefore(dogUnreadV421,dogSummaryV421.querySelector('.menu-chevron'));
  }
  function syncDogUnreadV421(){
    if(!dogUnreadV421)return;
    const raw=Number(unreadSourceV421.textContent.trim());
    const count=!unreadSourceV421.classList.contains('hidden')&&Number.isFinite(raw)&&raw>0?Math.floor(raw):0;
    dogUnreadV421.classList.toggle('hidden',!count);
    const nextText=count?String(count):'';
    if(dogUnreadV421.textContent!==nextText)dogUnreadV421.textContent=nextText;
    if(count){
      const message=lang==='en'
        ? 'My dog, '+count+' unread announcement'+(count===1?'':'s')
        : 'Môj psík, '+count+' neprečítan'+(count===1?'ý oznam':count>=2&&count<=4?'é oznamy':'ých oznamov');
      if(dogSummaryV421.getAttribute('aria-label')!==message)dogSummaryV421.setAttribute('aria-label',message);
    }else if(dogSummaryV421.hasAttribute('aria-label'))dogSummaryV421.removeAttribute('aria-label');
  }
  if(unreadSourceV421){
    new MutationObserver(syncDogUnreadV421).observe(unreadSourceV421,{
      childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['class']
    });
  }
  function updateScopeText(scope){
    const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
    let node;while((node=walker.nextNode()))updateText(node);
  }
  function apply(){
    for(const scope of roots())updateScopeText(scope);
    updateAttributes();
    for(const button of document.querySelectorAll('#customerLocaleSwitchV408 button[data-customer-locale],#customerLocaleInMenuV409 button[data-customer-locale]')){
      const active=button.dataset.customerLocale===lang;
      if(button.getAttribute('aria-pressed')!==String(active))button.setAttribute('aria-pressed',String(active));
      button.classList.toggle('active',active);
    }
    if(document.documentElement.lang!==lang)document.documentElement.lang=lang;
    syncDogUnreadV421();
  }
  let queued = false;
  const requestApply = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {queued = false;apply();});
  };
  const clickLocale=event=>{
    const button=event.target.closest('button[data-customer-locale]');
    if(!button||!event.currentTarget.contains(button))return;
    const chosen=button.dataset.customerLocale;if(chosen!=='sk'&&chosen!=='en')return;
    lang=chosen;try{localStorage.setItem(STORAGE_KEY,lang)}catch(_){}
    apply();
    window.customerDesignRefreshLocaleV420?.();
    if(event.currentTarget===controls&&controls.tagName==='DETAILS')controls.open=false;
  };
  controls.addEventListener('click',clickLocale);
  if(controls.tagName==='DETAILS'){
    const closeOutside=event=>{if(controls.open&&!controls.contains(event.target))controls.open=false};
    // WebKit can focus the enclosing main before a native button click. Keep an inside pointer activation open until click; keyboard focus outside still closes.
    let pointerInside=false;
    document.addEventListener('pointerdown',event=>{pointerInside=controls.contains(event.target);if(!pointerInside)closeOutside(event);});
    document.addEventListener('focusin',event=>{if(!pointerInside)closeOutside(event);});
    document.addEventListener('click',()=>{pointerInside=false;});document.addEventListener('pointercancel',()=>{pointerInside=false;});
    controls.addEventListener('keydown',event=>{if(event.key!=='Escape'||!controls.open)return;event.preventDefault();event.stopPropagation();controls.open=false;controls.querySelector('summary')?.focus();});
  }
  document.getElementById('customerLocaleInMenuV409')?.addEventListener('click',clickLocale);
  const observer=new MutationObserver(records=>{
    if(records.some(record=>{
      const element=record.target.nodeType===1?record.target:record.target.parentElement;
      if(element?.closest?.('.lg-v3-material,.lg-v3-output')||skip(element))return false;
      if(element?.closest?.('#authView,.bottom-nav,'+dynamicRootIds.map(id=>'#'+id).join(',')))return true;
      return [...record.addedNodes].some(node=>node.nodeType===1&&
        (dynamicRootIds.includes(node.id) || node.querySelector?.(dynamicRootIds.map(id=>'#'+id).join(','))));
    }))requestApply();
  });
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','placeholder']});
  window.ChvostikovoLocale = Object.freeze({
    getLanguage: () => lang,
    refreshBooking: scope => {if(lang==='en'&&scope?.id==='bookingPickerV37'){updateScopeText(scope);updateAttributes([scope]);}},
    setLanguage: value => {
      if (value !== 'sk' && value !== 'en') return false;
      lang = value;
      try {localStorage.setItem(STORAGE_KEY,lang)} catch (_) {}
      apply();
      window.customerDesignRefreshLocaleV420?.();
      return true;
    }
  });
  apply();
})();
