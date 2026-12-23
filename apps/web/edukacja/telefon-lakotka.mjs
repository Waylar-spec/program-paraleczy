// Poradnik „łąkotka: bez operacji lub po częściowym usunięciu”. Liczby sprawdzone: zrodla/lakotka.md (23.12.2026).
// NIE dotyczy szycia łąkotki (osobny protokół: ../protokol-szycie-lakotki.mjs).
export default {
  slug: "lakotka",
  tytul: "Łąkotka: jak odzyskać spokojne kolano",
  program: "Łąkotka (Leczenie Zachowawcze / Post-op Meniscektomia)",
  wstep: "Pęknięcie w opisie rezonansu nie przesądza o tym, co możesz robić. Ćwiczenia często pomagają.",
  strony: [
    [
      { h: "W skrócie" },
      { kroki: [["Pęknięcie nie zawsze boli", "Widać je też w wielu kolanach, które działają bez kłopotu."], ["Najpierw ćwiczenia", "Przy zmianach z wiekiem to pierwszy wybór w zaleceniach."], ["Świeży uraz ocenia ortopeda", "Niektóre pęknięcia warto zszyć, a wtedy liczy się czas."]] },
      { wniosek: "Ten poradnik jest dla osób leczonych bez operacji albo po **częściowym usunięciu** łąkotki. Po **szyciu** obowiązuje inny plan." },
    ],
    [
      { h: "Co robi łąkotka" },
      { p: "Łąkotki to dwie sprężyste podkładki między udem a podudziem. Rozkładają ciężar i pomagają prowadzić kolano. Z wiekiem zmieniają się tak jak skóra czy włosy." },
      { slupki: "Ile zdrowych, niebolesnych kolan na 100 miało pękniętą łąkotkę w rezonansie", max: 100, dane: [["Przed czterdziestką", 4, "4"], ["Po czterdziestce", 19, "19"]] },
      { p: "W innym badaniu sprawdzono kolana 991 osób w wieku 50–90 lat. Wśród tych, które miały pęknięcie, **61 na 100 nie czuło bólu ani sztywności** w ostatnim miesiącu." },
      { wniosek: "Leczymy Ciebie i Twoje kolano, a nie zdjęcie." },
    ],
    [
      { h: "Trzy różne sytuacje" },
      { sytuacja: "Zmiana z wiekiem", rady: ["Pojawia się powoli, często po czterdziestce i bez wyraźnego urazu.", "Zaczynamy od ćwiczeń."] },
      { sytuacja: "Świeży uraz", rady: ["Skręt, przysiad z ciężarem, sport. Potem ból i obrzęk.", "Pokaż kolano ortopedzie. Część pęknięć nadaje się do szycia, a część można leczyć ćwiczeniami."] },
      { sytuacja: "Zablokowane kolano", rady: ["Coś w środku nie pozwala go wyprostować.", "Zgłoś się od razu na SOR lub do ortopedy. Nie prostuj kolana na siłę i nie czekaj na efekt ćwiczeń."] },
    ],
    [
      { h: "Zmiana z wiekiem: ćwiczenia dorównują operacji" },
      { p: "W Holandii 321 osób w wieku 45–70 lat wylosowało zabieg albo 16 spotkań z ćwiczeniami. Po 5 latach obie grupy miały wyraźnie lepsze kolana." },
      { slupki: "O ile punktów (na 100) poprawiło się kolano po 5 latach", max: 50, dane: [["Częściowe usunięcie łąkotki", 29.6, "30"], ["Ćwiczenia", 25.1, "25"]] },
      { p: "Różnica była mniejsza niż próg, który badacze uznali wcześniej za ważny (11 punktów)." },
      { p: "W ciągu pierwszych 2 lat **71 na 100 osób,** które zaczęły od ćwiczeń, obyło się bez zabiegu." },
      { wniosek: "Ćwiczenia wzmacniają też udo. W norweskim badaniu po 3 miesiącach siła poprawiła się bardziej niż po zabiegu." },
    ],
    [
      { h: "Ile daje sam zabieg?" },
      { p: "W kilku badaniach część osób miała prawdziwą artroskopię, a część tylko pozorowaną. Nikt z nich nie wiedział, co dostał." },
      { slupki: "Sprawność kolana po 3 miesiącach (0–100, więcej znaczy lepiej)", max: 110, dane: [["Artroskopia", 76, "76"], ["Zabieg pozorowany", 75.9, "76"]] },
      { p: "Ból też był prawie taki sam. Dotyczy to zmian z wiekiem, **a nie świeżego urazu ani zablokowanego kolana.**" },
      { p: "Ciało i układ nerwowy mają duży udział w powrocie do formy. Pomagają im czas, ruch i poczucie bezpieczeństwa." },
      { wniosek: "Zalecenia: najpierw leczenie bez operacji, zwykle przez 3–6 miesięcy. Gdy objawy zostają, zabieg można rozważyć." },
    ],
    [
      { h: "Świeży uraz u młodszych osób" },
      { p: "W Holandii zbadano 100 osób w wieku 18–45 lat. Łąkotka pękła przy urazie, nie nadawała się do szycia, a kolano nie było zablokowane." },
      { slupki: "Ocena kolana po 2 latach (0–100, więcej znaczy lepiej)", max: 110, dane: [["Wczesny zabieg", 78, "78"], ["Najpierw ćwiczenia", 78, "78"]] },
      { p: "Wynik był taki sam. Z grupy ćwiczeń 41 na 100 osób miało zabieg później, a pozostałe obyły się bez niego." },
      { p: "Gdy kolano **przeskakuje lub się zacina,** zabieg może mieć przewagę. W duńskim badaniu po roku takie objawy miało 35 na 100 osób po operacji i 69 na 100 po ćwiczeniach. Ból i sprawność były jednak podobne." },
      { wniosek: "Pierwszy krok to ocena ortopedy: czy łąkotkę da się i warto zszyć. Potem wybieracie drogę." },
    ],
    [
      { h: "Po zabiegu: sprawdź, który masz" },
      { sytuacja: "Częściowe usunięcie", rady: ["Zwykle możesz od razu stawać na nodze i zginać kolano tak, jak pozwalają objawy.", "Kule zostają do czasu, aż chód będzie równy.", "Do sportu wraca się zwykle po 4–12 tygodniach. Decydują obrzęk, ruch i siła, a nie sama data. Po zabiegu na łąkotce bocznej bywa wolniej."] },
      { sytuacja: "Szycie", rady: ["**To inny plan i nie ten poradnik.**", "Zszyta łąkotka musi się zrosnąć. Chirurg określa, ile zginać kolano i jak obciążać nogę.", "Do sportu wraca się zwykle po 6–9 miesiącach.", "Napisz do mnie, a dostaniesz właściwy program."] },
      { wniosek: "Nie wiesz, co zrobiono? Sprawdź kartę ze szpitala: „meniscektomia” to usunięcie części, „szycie” lub „naprawa” to zszycie." },
    ],
    [
      { h: "Co pomaga na co dzień" },
      { lista: ["**Silne udo i pośladek** odciążają kolano.", "**Równowaga** uczy je pewnej pracy na schodach i w sporcie.", "**Rower i spacer** dają ruch bez skręcania.", "**Głębokie przysiady ze skrętem** zostaw na późniejszy etap."] },
      { p: "Takie połączenie zalecają też eksperci z Europy i USA: siła kolana i biodra, ruch, kontrola i ćwiczenia w domu." },
      { tydzien: "Przykładowy tydzień w etapie wzmacniania", wiersze: [["Siła i równowaga z aplikacji", "x-x-x--"], ["Rower lub spacer", "-x-x-x-"], ["Zginanie i prostowanie", "xxxxxxx"]] },
    ],
    [
      { h: "Co robić, gdy…" },
      { sytuacja: "Kolano strzela", rady: ["Bez bólu, obrzęku i blokowania zwykle nic złego to nie znaczy. Ruszaj się dalej."] },
      { sytuacja: "Musisz coś podnieść z podłogi", rady: ["Podejdź blisko, stań w rozkroku i nie skręcaj się na zgiętej nodze.", "Klękaj na miękkim, na tym kolanie, które na to pozwala."] },
      { sytuacja: "Ból budzi w nocy", rady: ["Śpij na boku z poduszką między kolanami."] },
      { sytuacja: "Kolano spuchło po wysiłku", rady: ["Przez 2–3 dni zrób połowę tego, co zwykle.", "Chłodny okład przez materiał może dać ulgę."] },
      { sytuacja: "Kolano na chwilę się zacina", rady: ["Usiądź i poruszaj nim lekko, bez siły.", "Puściło, ale wraca? Umów ortopedę. Nie puszcza? Jedź na SOR."] },
    ],
    [
      { h: "Twój program krok po kroku" },
      { tytul: "Ile tygodni trwa każdy etap", os: [["Uspokojenie", 2, "Codziennie. Mniejszy obrzęk, pełny wyprost, pobudzenie uda."], ["Wzmacnianie", 10, "3 razy w tygodniu. Uda, biodra, stopnie, równowaga."], ["Powrót", 12, "2 razy w tygodniu. Trucht, zwroty i kucanie, krok po kroku."]] },
      { h: "Ile bólu jest w porządku?" },
      { bol: true },
    ],
    [
      { h: "Zanim zaczniesz program" },
      { kroki: [["Przygotuj sprzęt", "Guma oporowa i miniband w 2–3 oporach, krzesło bez podłokietników, ręcznik, plecak, kawałek ściany i podłogi oraz niski stopień."], ["Wypełnij ankiety w aplikacji", "Krótką ankietę wstępną i kwestionariusz KOOS – Wyniki leczenia kolana. Po programie porównamy wyniki."], ["Po każdej sesji zaznacz ból i trudność", "Na tej podstawie decyduję, kiedy zmienić etap. Nowy zestaw ćwiczeń pojawi się w aplikacji sam."]] },
    ],
    [
      { h: "Kolano i układ nerwowy" },
      { neuro: ["Drażliwe kolano wysyła alarm, a mózg przyhamowuje mięsień uda. To ochrona, którą da się uspokoić.", "Na wizycie szukam metodą **P-DTR** bodźców, które ją podtrzymują. Czasem to dawny uraz, blizna po zabiegu albo stopa.", "Potem ćwiczenia. Każdy spokojny krok po schodach uczy mózg, że kolano jest bezpieczne."] },
      { p: "Gorszy tydzień się zdarza. Zrób mniej, ale zostań w ruchu. To zwykłe wahanie, a nie krok wstecz." },
      { wniosek: "Słowo „pęknięcie” brzmi groźnie, ale opisuje obraz. Nie opisuje Twoich możliwości." },
    ],
    [
      { h: "Kiedy zadzwonić do lekarza" },
      { p: "Takie sytuacje są rzadkie. Dobrze po prostu wiedzieć, kiedy nie czekać." },
      { lekarz: [["kolano zablokowało się i nie da się go wyprostować", "po urazie kolano szybko i mocno spuchło albo nie zrobisz 4 kroków", "kolano gorące, czerwone, a do tego gorączka", "stopa zimna, blada lub nagle bez czucia", "duszność lub ból w klatce"], ["**jeszcze dziś:** łydka boli, puchnie i jest ciepła (możliwy zakrzep)", "**jeszcze dziś:** po zabiegu rana sączy się lub czerwienieje", "kolano często ucieka lub się zacina", "obrzęk lub ból wraca mimo ćwiczeń"]] },
    ],
    [
      { h: "Skąd te liczby" },
      { uwaga: "W badaniach ćwiczeń uczestnicy wiedzieli, jak są leczeni, a część zmieniła grupę. W badaniach z zabiegiem pozorowanym było około 300 osób. Ból po prawdziwym zabiegu był mniejszy o 4,6 punktu na 100, co autorzy uznali za różnicę bez większego znaczenia. Badanie urazów z Holandii było małe. Wynik o przeskakiwaniu to dodatkowa analiza 63 osób. Zalecenia dotyczące czasu powrotu po zabiegu opierają się głównie na doświadczeniu ekspertów. Porady z „Co robić, gdy…” to praktyka." },
      { zrodla: ["**1.** Culvenor i wsp. 2019, Br J Sports Med. Rezonans kolan bez bólu, 63 badania.", "**2.** Englund i wsp. 2008, N Engl J Med. Rezonans 991 osób.", "**3.** Noorduyn i wsp. 2022, JAMA Netw Open. Badanie ESCAPE, 5 lat.", "**4.** van de Graaf i wsp. 2018, JAMA. ESCAPE, 2 lata.", "**5.** Kise i wsp. 2016, Br J Sports Med. Badanie z Norwegii, 140 osób.", "**6.** O’Connor i wsp. 2022, Cochrane. Artroskopia i zabieg pozorowany.", "**7.** van der Graaff i wsp. 2022, Br J Sports Med. Świeże pęknięcia, 100 osób.", "**8.** Damsted i wsp. 2023, Br J Sports Med. Badanie DREAM, przeskakiwanie.", "**9.** Prill i wsp. 2025, Orthop J Sports Med. Zalecenia EU-US, część II.", "**10.** Pujol i wsp. 2025, Orthop J Sports Med. Zalecenia EU-US, część I.", "**11.** Siemieniuk i wsp. 2018, Br J Sports Med. Wytyczne o artroskopii."] },
      { stopka: true },
    ],
  ],
}
