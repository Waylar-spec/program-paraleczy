// Poradnik „naciągnięta łydka”. Każda liczba sprawdzona w pracy: zrodla/lydka.md (23.12.2026).
// Pierwsze dni po urazie szerzej: telefon-stan-ostry.mjs. Ból ścięgna: telefon-achilles.mjs.
export default {
  slug: "lydka",
  tytul: "Naciągnięta łydka",
  wstep: "Nagłe „kopnięcie” w łydkę zaskakuje, ale mięsień dobrze się goi. Zobacz, jak wrócić do chodzenia i biegania.",
  strony: [
    [
      { h: "W skrócie" },
      { kroki: [["Upewnij się, że to mięsień", "Zakrzep i zerwane ścięgno Achillesa potrafią go udawać. Na następnej stronie zobaczysz różnice."], ["Zacznij spokojnie, ale zacznij", "Najpierw zwykły chód, potem siła, na końcu bieg."], ["Patrz na mięsień, nie na kalendarz", "O kolejnym kroku decyduje to, co łydka już potrafi."]] },
    ],
    [
      { h: "Mięsień, zakrzep czy Achilles?" },
      { sytuacja: "Naciągnięty mięsień", rady: ["Ból zaczął się nagle, przy starcie, skoku lub wejściu na schody.", "Boli konkretne miejsce, zwykle po wewnętrznej stronie łydki.", "Z każdym dniem jest trochę lepiej."] },
      { sytuacja: "Możliwy zakrzep: lekarz jeszcze dziś", rady: ["Łydka boli i puchnie **bez wyraźnego urazu** albo kilka dni czy tygodni po nim **robi się gorzej**.", "Skóra jest ciepła, zaczerwieniona lub ciemniejsza.", "Czujniej po operacji, długiej podróży, w ciąży, w gipsie i przy lekach hormonalnych.", "Nie masuj tej nogi."] },
      { sytuacja: "Możliwe zerwanie Achillesa: SOR", rady: ["Trzask lub uderzenie nisko, **tuż nad piętą**.", "Nie wespniesz się na palce tej nogi albo czujesz tam przerwę.", "Czasem da się chodzić, a ból szybko słabnie. To nie wyklucza zerwania."] },
    ],
    [
      { h: "Dlaczego warto to sprawdzić" },
      { p: "Obejrzano w USG łydki 141 osób, które skierowano z podejrzeniem naciągnięcia." },
      { slupki: "Co pokazało USG (na 100 osób)", max: 100, dane: [["Naderwany mięsień brzuchaty", 66.7, "67"], ["Sam płyn między mięśniami", 21.3, "21"], ["Zakrzep, a mięsień cały", 9.9, "10"]] },
      { p: "Najczęściej był to więc mięsień. Zakrzep też się zdarzał, a leczy się go zupełnie inaczej." },
      { wniosek: "Masz wątpliwość? USG szybko ją rozwiewa. Potem możesz spokojnie skupić się na powrocie." },
    ],
    [
      { h: "Większość łydek wraca do dobrej formy" },
      { p: "W Turcji sprawdzono 78 osób średnio 2 lata po takim urazie. Prawie nikt nie był zawodowym sportowcem. Wszyscy leczyli się bez operacji i ćwiczyli w domu." },
      { slupki: "Jak oceniono sprawność nogi po około 2 latach (na 100 osób)", max: 100, dane: [["Doskonale", 75.6, "76"], ["Słabo", 7.7, "8"]] },
      { p: "Pozostałe osoby były pośrodku. Do **dawnego poziomu aktywności** wróciło 55 na 100. Dlatego warto dokończyć ćwiczenia, a nie przerwać je, gdy przestanie boleć przy chodzeniu." },
      { wniosek: "Wielkość naderwania w rezonansie nie przewidywała końcowego wyniku. Groźny opis nie przesądza o Twoim powrocie." },
    ],
    [
      { h: "Ile to potrwa" },
      { p: "Najdokładniej zmierzono to u zawodowców grających w futbol australijski. Mają opiekę każdego dnia, więc traktuj to jako punkt odniesienia, a nie termin." },
      { slupki: "Średnio dni do powrotu do gry", max: 40, dane: [["Mięsień brzuchaty (wyżej, bliżej skóry)", 19.1, "19 dni"], ["Mięsień płaszczkowaty (głębiej)", 25.4, "25 dni"]] },
      { p: "Rozrzut był duży. Poza sportem zawodowym powrót do biegania zwykle zajmuje więcej czasu, a większy uraz może goić się kilka miesięcy." },
      { wniosek: "Dobry znak na start: zwykły chód bez utykania wraca z dnia na dzień." },
    ],
    [
      { h: "Łydka lubi mieć zapas siły" },
      { p: "Przez 10 lat śledzono 359 zawodowców grających w futbol australijski, którzy mieli taki uraz." },
      { liczba: "79", opis: "na 100 urazów **nie powtórzyło się** w ciągu 2 lat, nawet przy najszerszym liczeniu." },
      { p: "Gdy uraz wracał, to w ponad połowie przypadków w pierwszym **pół roku**. Częściej u osób starszych i po wcześniejszym naciągnięciu łydki." },
      { p: "Wieku nie zmienisz. Siłę i tempo powrotu już tak." },
      { wniosek: "Zostaw wspięcia na palce w swoim planie także wtedy, gdy łydka już nie boli." },
    ],
    [
      { h: "Co radzą eksperci" },
      { p: "Zapytano 20 specjalistów z całego świata, którzy na co dzień prowadzą takie urazy. Najważniejsze zasady z tych rozmów:" },
      { lista: ["**Najpierw normalny chód,** jak najszybciej, na ile pozwala ból.", "**Wcześnie lekkie napięcia,** potem wspięcia na palce.", "**Bez długiego, mocnego rozciągania** na początku.", "**Solidna siła na jednej nodze** przed ciężarem, skokami i szybkim biegiem.", "**Kolejny krok po teście,** a nie po dacie."] },
      { p: "**Ucisk** opaską też może się przydać. W małym badaniu 30 osób mięsień szybciej się wtedy zrastał, a krwiak był mniejszy. Opaska nie może powodować drętwienia ani zimna." },
    ],
    [
      { h: "Twój program krok po kroku" },
      { kroki: [["Uspokojenie", "Krótsze kroki, but z trochę wyższą piętą, opaska, noga w górze przy siedzeniu. Bez masażu i mocnego rozciągania."], ["Spokojny ruch", "Zginaj i prostuj stopę, napinaj łydkę bez ruchu. Dalej, gdy chodzisz bez utykania."], ["Siła", "Wspięcia na dwóch nogach, potem na jednej, potem z ciężarem. Także z ugiętym kolanem, bo wtedy mocniej pracuje mięsień płaszczkowaty."], ["Sprężystość", "Lekkie podskoki i skipy. Dopiero gdy wspięcia na jednej nodze idą gładko."], ["Bieganie", "Marsz z truchtem, potem ciągły bieg. Szybkie odcinki i podbiegi na końcu."]] },
      { tydzien: "Przykładowy tydzień, gdy budujesz siłę", wiersze: [["Wspięcia na palce", "x-x-x--"], ["Spacer lub rower", "-x-x-xx"]] },
    ],
    [
      { h: "Czy mogę już truchtać?" },
      { p: "Tak, jeśli na wszystkie pytania odpowiadasz „tak”:" },
      { lista: ["Szybki marsz nie boli?", "Wspięcia na jednej nodze wychodzą prawie tak dobrze jak na drugiej?", "Kilka lekkich podskoków nie boli?", "Następnego ranka łydka jest taka jak zwykle?"] },
      { p: "Pierwszy trucht zrób krótki, wolny i po płaskim. Następny dopiero po dniu przerwy." },
      { h: "Ile bólu jest w porządku?" },
      { bol: true },
      { wniosek: "W pierwszych dniach bądź ostrożniej. Nagłe ukłucie w łydce to znak, żeby od razu przerwać." },
    ],
    [
      { h: "Co robić, gdy…" },
      { sytuacja: "Trudno chodzić", rady: ["Rób krótsze kroki i załóż but z lekką piętą.", "Utykasz mocno? Na dzień lub dwa weź kule albo kijek."] },
      { sytuacja: "Musisz wejść po schodach", rady: ["Stawiaj całą stopę, nie same palce.", "W górę zdrowa noga pierwsza, w dół ta naciągnięta."] },
      { sytuacja: "Długo siedzisz lub jedziesz", rady: ["Co jakiś czas wstań i poruszaj stopami. Łydka pompuje wtedy krew."] },
      { sytuacja: "Łapie Cię skurcz", rady: ["Oprzyj stopę o podłogę i spokojnie poczekaj. Bez szarpania i mocnego ciągnięcia."] },
      { sytuacja: "Schodzi siniak", rady: ["Może zsunąć się do kostki. To zwykle ślad po urazie, a nie nowy problem."] },
      { sytuacja: "Kusi Cię ciepło lub masaż", rady: ["Na świeżą, spuchniętą łydkę jeszcze nie. Najpierw niech zejdzie obrzęk i będzie pewne, że to nie zakrzep."] },
    ],
    [
      { h: "Łydka uczy się ufać" },
      { neuro: ["Po nagłym urazie układ nerwowy pilnuje łydki. Skraca krok i napina ją na zapas, czasem dłużej, niż trzeba.", "Na wizycie sprawdzam metodą **P-DTR**, co podtrzymuje tę ochronę. Patrzę też na stopę, kostkę i drugą nogę.", "Każde pewne wspięcie uczy mózg, że łydka znów może mocno pracować. Dlatego siła idzie przed szybkością."] },
      { p: "Lekkie ciągnięcie przy nowym ćwiczeniu jest zwyczajne. Mięsień i układ nerwowy dopiero się dogadują." },
      { wniosek: "Gorszy dzień to nie krok wstecz. Cofnij się o jedno ćwiczenie i wróć do planu, gdy łydka się uspokoi." },
    ],
    [
      { h: "Kiedy zadzwonić do lekarza" },
      { p: "Większość naciągnięć goi się spokojnie. Dobrze po prostu wiedzieć, kiedy nie czekać." },
      { lekarz: [["duszność, ból w klatce lub krwioplucie, zwłaszcza gdy boli lub puchnie noga", "trzask nad piętą i brak siły przy wspięciu na palce (możliwe zerwanie ścięgna Achillesa)", "łydka twarda i napięta, ból szybko rośnie mimo odpoczynku, a stopa drętwieje", "stopa zimna, blada lub sina", "po urazie nie zrobisz 4 kroków"], ["**jeszcze dziś:** łydka boli, puchnie, jest ciepła lub czerwona (możliwy zakrzep). Jeśli lekarz jest nieosiągalny, jedź na SOR", "**jeszcze dziś:** gorączka i gorąca, czerwona skóra", "**jeszcze dziś:** bierzesz leki przeciwkrzepliwe, a łydka szybko puchnie lub sinieje", "z dnia na dzień jest gorzej zamiast lepiej", "łydka boli przy chodzeniu zawsze po podobnym dystansie i puszcza po postoju", "stopa drętwieje albo rana się nie goi"]] },
    ],
    [
      { h: "Skąd te liczby" },
      { uwaga: "Naciągniętą łydkę zbadano słabo i głównie u sportowców. Osoby z badania USG skierowano na badanie z podejrzeniem urazu, więc wśród wszystkich naciągnięć zakrzep może być rzadszy. W badaniu z Turcji nie było grupy porównawczej, a sprawność oceniano przez telefon, ankietą stworzoną dla ścięgna Achillesa. Rady 20 ekspertów to doświadczenie, a nie wynik porównania metod. Nie ma sprawdzonego testu, który z pewnością powie, kiedy wrócić do biegu. Porady z „Co robić, gdy…” to praktyka." },
      { zrodla: ["**1.** Delgado i wsp. 2002, Radiology. USG, 141 osób.", "**2.** Kilic i wsp. 2024, BMC Musculoskelet Disord. 78 osób po około 2 latach.", "**3.** Green i wsp. 2020, Scand J Med Sci Sports. Czas powrotu, 184 urazy.", "**4.** Green i wsp. 2025, BMJ Open Sport Exerc Med. Nawroty, 563 urazy.", "**5.** Green i Pizzari 2017, Br J Sports Med. Wiek i wcześniejszy uraz.", "**6.** Green i wsp. 2022, Sports Med Open. Rozmowy z 20 ekspertami.", "**7.** Kwak i wsp. 2006, Clin Imaging. Ucisk, 30 osób.", "**8.** Pedret i wsp. 2026, Curr Rev Musculoskelet Med. Przegląd.", "**9.** NHS. Objawy zakrzepicy żył głębokich.", "**10.** NHS, szpitale w Plymouth i Sherwood Forest. Ulotki o łydce i ścięgnie Achillesa."] },
      { stopka: true },
    ],
  ],
}
