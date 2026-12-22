// Poradnik „zaokrąglone plecy i głowa z przodu” (kifoza). Liczby sprawdzone w pracach z ostatniej strony (22.12.2026).
export default {
  slug: "kifoza",
  tytul: "Zaokrąglone plecy i głowa z przodu",
  wstep: "Twoje plecy potrafią się zmieniać. Zobacz, co im pomaga i od czego zacząć.",
  rysunek: true,
  strony: [
    [
      { h: "W skrócie" },
      { kroki: [
        ["Kifoza jest normalna", "Każdy ma wygięte plecy na wysokości klatki piersiowej. Różnimy się tylko tym, jak mocno."],
        ["Ciało się uczy", "Postawę ustawia układ nerwowy, a on uczy się przez całe życie."],
        ["Postaw na wzmacnianie", "Silne plecy i łopatki to najlepszy kierunek."],
        ["Liczy się regularność", "W badaniu nawet 2 minuty ćwiczeń dziennie zmniejszyły ból karku i barków."],
      ] },
      { sytuacja: "Zrób to dziś", rady: ["Zrób 10 razy ściągnięcie łopatek, powoli.", "Podnieś telefon na wysokość oczu.", "Weź 5 spokojnych oddechów z długim wydechem."] },
    ],
    [
      { h: "Z wiekiem plecy zwykle się zaokrąglają" },
      { zakresy: "Kąt kifozy u zdrowych dorosłych", max: 45, jedn: "°", os: [0, 15, 30, 45], dane: [["Do 40 lat", 26.32, 21.99, 30.65], ["40–60 lat", 30.31, 26, 34.61], ["Po 60. roku życia", 32.59, 28.96, 36.22]] },
      { p: "To dane około 4 tysięcy zdrowych osób. Nie ma jednego „prawidłowego” kąta, do którego trzeba dojść." },
      { uwaga: "Pomiar między kręgami T5 i T12. Twój opis zdjęcia może używać innych kręgów, wtedy liczby wychodzą większe. Źródło 1." },
    ],
    [
      { h: "Czy taka postawa boli?" },
      { p: "Wiele osób z zaokrąglonymi plecami nic nie boli. Kształt pleców to nie wyrok." },
      { liczba: "5°", opis: "o tyle bardziej wysuniętą głowę mieli średnio **dorośli** z bólem szyi niż dorośli bez bólu." },
      { p: "U **nastolatków** takiej różnicy nie znaleziono." },
      { p: "To mała różnica i nie dowodzi, że postawa powoduje ból. Dobra wiadomość: na ból można wpływać, nawet gdy kształt pleców zostaje podobny." },
      { uwaga: "Przegląd 15 badań. Źródło 2." },
    ],
    [
      { h: "2 minuty dziennie robią różnicę" },
      { p: "W badaniu było 198 osób z częstym bólem karku i barków. Dwie grupy ćwiczyły z gumą 5 razy w tygodniu przez 10 tygodni, a trzecia nie ćwiczyła." },
      { slupki: "O ile punktów (w skali 0–10) ból spadł bardziej niż w grupie bez ćwiczeń", max: 2, dane: [["2 minuty dziennie", 1.4, "1,4"], ["12 minut dziennie", 1.9, "1,9"]] },
      { wniosek: "Nie masz dziś siły na cały trening? Zrób 2 minuty. To dużo lepsze niż nic." },
      { uwaga: "Badanie z losowym podziałem na grupy. Źródło 3." },
    ],
    [
      { h: "Czy plecy się wyprostują?" },
      { p: "Mogą się wyprostować, także po 60. roku życia. Sprawdzono to w badaniu." },
      { liczba: "3°", opis: "o tyle mniejszą kifozę mieli po pół roku ćwiczący niż osoby bez ćwiczeń." },
      { p: "Brały w tym udział osoby po 60. roku życia z dużą kifozą, średnio 57°. Ćwiczyły godzinę, 3 razy w tygodniu. Były też bardziej zadowolone ze swojego wyglądu." },
      { wniosek: "Nie musisz mieć pleców jak od linijki. Celem są plecy silne, ruchome i spokojne." },
      { uwaga: "Źródło 4. Przegląd 10 badań (źródło 5) też wskazuje, że wzmacnianie może dawać więcej niż rozciąganie." },
    ],
    [
      { h: "Ile ruchu w tygodniu?" },
      { p: "Tak mówią wytyczne Światowej Organizacji Zdrowia dla dorosłych:" },
      { lista: ["**150–300 minut** umiarkowanego ruchu, np. szybkiego marszu", "**co najmniej 2 dni** wzmacniania głównych mięśni", "**mniej siedzenia**, bo liczy się każda zamiana na ruch, nawet lekki", "**po 65. roku życia** także ćwiczenia siły i równowagi, co najmniej 3 dni w tygodniu"] },
      { tydzien: "Przykładowy tydzień na start", wiersze: [["Marsz 30 min", "xxx-xx-"], ["Siła", "x--x---"]] },
      { uwaga: "Ćwiczenia z aplikacji rób tak, jak masz w swoim planie. Źródło 6." },
    ],
    [
      { h: "Mini-zestaw na gorszy dzień" },
      { p: "Cztery ćwiczenia, które masz też na filmach w aplikacji." },
      { cwiczenia: [
        ["mid-back-extension.jpg", "Wyprost odcinka piersiowego", "8 powtórzeń", "Ruch wychodzi z górnych pleców, nie z lędźwi."],
        ["band-retractions.jpg", "Retrakcje łopatki z gumą", "10 powtórzeń", "Ściągnij łopatki do siebie i powoli puść."],
      ] },
    ],
    [
      { cwiczenia: [
        ["resisted-row.jpg", "Wiosłowanie z gumą", "10 powtórzeń", "Łokcie blisko tułowia, barki z dala od uszu."],
        ["pec-major-stretch.jpg", "Rozciąganie piersiowego większego", "20–30 sekund na stronę", "Ma ciągnąć z przodu klatki, a nie w barku."],
      ] },
      { wniosek: "Nie masz gumy pod ręką? Zrób 10 razy cofnięcie brody i 10 razy ściągnięcie łopatek." },
    ],
    [
      { h: "Co robić, gdy…" },
      { sytuacja: "Pracujesz przy biurku", rady: ["Ekran na wprost, górna krawędź na wysokości oczu lub trochę niżej.", "Przedramiona podparte, laptop na podstawce.", "Wstań mniej więcej co pół godziny, choć na minutę."] },
      { sytuacja: "Siedzisz z telefonem", rady: ["Podnieś telefon wyżej, zamiast opuszczać głowę.", "Oprzyj łokcie o brzuch, stół albo poduszkę."] },
      { sytuacja: "Prowadzisz auto", rady: ["Ustaw lusterko, gdy siedzisz wysoko. Gdy przestajesz w nim widzieć, to znak, że plecy się osunęły.", "W trasie zatrzymuj się na krótki spacer."] },
    ],
    [
      { sytuacja: "Kładziesz się spać", rady: ["Na boku: poduszka wypełnia miejsce między barkiem a głową.", "Na plecach: niższa poduszka, żeby broda nie szła do klatki."] },
      { sytuacja: "Trenujesz na siłowni", rady: ["Na każde ćwiczenie pchania zrób co najmniej jedno przyciągania.", "Zacznij od lżejszego ciężaru i pełnego ruchu."] },
      { sytuacja: "Masz stresujący dzień", rady: ["Zrób 5 spokojnych oddechów z długim wydechem.", "Opuść barki i rozluźnij szczękę."] },
      { uwaga: "To wskazówki praktyczne. Przerwy w pracy są wciąż słabo zbadane (źródło 7), więc zostaw to, co Tobie pomaga." },
    ],
    [
      { h: "Twój program krok po kroku" },
      { tytul: "Ile tygodni trwa każdy etap", os: [["Rozluźnienie", 3, "Więcej ruchu w plecach i szyi, luźniejsza klatka piersiowa."], ["Wzmacnianie", 9, "Łopatki, plecy i głębokie mięśnie szyi. Tu dzieje się najwięcej."], ["Utrzymanie", 12, "Krótszy zestaw, żeby efekt został na dłużej."]] },
      { h: "Ile bólu jest w porządku?" },
      { bol: true },
    ],
    [
      { h: "Postawę ustawia układ nerwowy" },
      { neuro: ["Napięcie mięśni to ochrona. Po urazie, przy bliźnie albo przeciążeniu układ nerwowy potrafi trzymać ją dłużej, niż trzeba. Nie trzeba więc pilnować się na siłę.", "Na wizycie szukam takich miejsc metodą **P-DTR** i wyciszam niepotrzebną ochronę.", "Ćwiczenia utrwalają zmianę. Dlatego łączę jedno z drugim."] },
      { alarm: "Zgłoś się pilnie do lekarza, jeśli pojawi się:", objawy: ["nagły, silny ból pleców po upadku albo przy osteoporozie", "narastające osłabienie lub drętwienie rąk albo nóg", "chwiejny chód, kłopot z oddawaniem moczu lub stolca", "gorączka, niewyjaśnione chudnięcie, ból budzący w nocy", "duszność albo ból w klatce piersiowej"] },
      { uwaga: "Masz osteoporozę albo wyraźnie ubyło Ci wzrostu? Powiedz mi o tym, zanim zaczniesz ćwiczyć." },
    ],
    [
      { h: "Skąd te liczby" },
      { zrodla: [
        "**1.** Zappalá i wsp. 2021, J Orthop Surg Res. Przegląd 34 badań, normy kifozy według wieku.",
        "**2.** Mahmoud i wsp. 2019, Curr Rev Musculoskelet Med. Wysunięta głowa a ból szyi.",
        "**3.** Andersen i wsp. 2011, Pain. 2 lub 12 minut ćwiczeń z gumą dziennie.",
        "**4.** Katzman i wsp. 2017, Osteoporos Int. Badanie SHEAF, 99 osób.",
        "**5.** González-Gálvez i wsp. 2019, PLoS One. Ćwiczenia a kąt kifozy, 10 badań.",
        "**6.** Wytyczne WHO 2020 o aktywności fizycznej, Br J Sports Med.",
        "**7.** Przegląd Cochrane 2025, przerwy w pracy a ból mięśni i stawów.",
      ] },
      { stopka: true },
    ],
  ],
}
