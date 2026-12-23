// Poradnik „praca przy biurku”. Każda liczba ma cytat w zrodla/ergonomia.md (23.12.2026).
export default {
  slug: "ergonomia",
  tytul: "Praca przy biurku i ból",
  wstep: "Twoje ciało lubi zmianę pozycji i ruch. Zobacz, jak mało wystarczy na start.",
  strony: [
    [
      { h: "W skrócie" },
      { kroki: [["Ból przy biurku jest częsty", "Zwykle to prośba ciała o ruch, a nie znak, że coś się psuje."], ["Nie potrzebujesz drogiego sprzętu", "Ustaw stanowisko tak, żeby było Ci wygodnie. Resztę zrobi ruch."], ["Wzmacniaj kark i barki", "To najlepiej rokujący sposób na ból karku u osób pracujących przy biurku."], ["Mniej siedź", "Każda zamiana siedzenia na ruch służy zdrowiu, nawet lekki spacer."]] },
    ],
    [
      { h: "Nie tylko Ciebie boli" },
      { p: "W Wielkiej Brytanii zapytano o dolegliwości osoby pracujące przy biurku w urzędach. Oto odpowiedzi z początku badania:" },
      { slupki: "Ile osób na 100 miało dolegliwości w ostatnich 3 miesiącach", max: 100, dane: [["Szyja", 55, "55"], ["Dolna część pleców", 58, "58"]] },
      { p: "Zwykle nie były silne. Średnie nasilenie bólu wynosiło około 2 punktów na 9, licząc też osoby bez bólu." },
    ],
    [
      { h: "Nie ma jednej złej pozycji" },
      { p: "Możesz przestać się pilnować. Autorzy, którzy zebrali **41 przeglądów badań**, nie znaleźli zgody, że siedzenie, schylanie się czy ustawienie pleców **powoduje** ból krzyża." },
      { p: "Ból krzyża częściej zgłaszają osoby, które siedzą długo i bez ruchu. " },
      { wniosek: "Nie musisz siedzieć prosto jak struna. Opieraj się, przesuwaj i często zmieniaj pozycję." },
      { h: "A myszka i biurko?" },
      { p: "Przegląd 15 badań (2165 osób) nie dał jasnej odpowiedzi. Najlepiej wypadła **podpórka przedramion razem z inną myszką**: nowe dolegliwości karku i barków były rzadsze. Samo ustawienie stanowiska nie zmniejszyło bólu rąk i barków." },
      { p: "Inny przegląd sugeruje, że stanowisko dopasowane do osoby może zmniejszyć ból szyi." },
    ],
    [
      { h: "Biurko do pracy na stojąco" },
      { p: "Pomaga mniej siedzieć. Sprawdzono to przez rok na 756 osobach. Część dostała program zachęcający do ruchu, a część program i regulowane biurko." },
      { slupki: "O ile minut dziennie krócej siedzieli po roku niż grupa bez zmian", max: 80, dane: [["Sam program", 22.2, "22"], ["Program i biurko", 63.7, "64"]] },
      { p: "**A ból?** Autorzy opisali tylko małą poprawę w nogach. Małe badania takich biurek dają sprzeczne wyniki." },
      { p: "Najlepiej działa zmiana. Samo długie stanie nie było w badaniach wygodniejsze dla krzyża niż siedzenie." },
      { wniosek: "Masz takie biurko? Zmieniaj pozycję. Nie masz? Możesz zacząć od ruchu i ćwiczeń." },
    ],
    [
      { h: "Krótka przerwa to reset" },
      { p: "Zmiana pozycji to nowe sygnały dla układu nerwowego. Wystarczy minuta lub dwie." },
      { liczba: "40", opis: "minut dziennie krócej siedziały osoby, które robiły 1–2 minuty przerwy co pół godziny." },
      { p: "Porównano je z osobami, które miały dwie przerwy po 15 minut. Częste i krótkie wygrało." },
      { wniosek: "Krótka przerwa nic nie kosztuje i przerywa siedzenie. Jeśli daje Ci ulgę, rób ją dalej." },
    ],
    [
      { h: "Kilka minut siły dla karku" },
      { p: "484 osobom, których szyja nie bolała lub bolała lekko, sprawdzono i poprawiono stanowisko pracy. Potem przez 12 tygodni jedna grupa wzmacniała kark i barki, a druga miała zajęcia o zdrowiu." },
      { slupki: "Ile osób na 100 miało wyraźny ból szyi rok od startu", max: 25, dane: [["Stanowisko i ćwiczenia", 10, "10"], ["Stanowisko i zajęcia o zdrowiu", 20, "20"]] },
      { liczba: "2", opis: "minuty ćwiczeń z gumą dziennie zmniejszyły częsty ból karku i barków o 1,4 punktu na 10 bardziej niż brak ćwiczeń." },
      { wniosek: "Układ nerwowy lubi regularność. Zostaw sobie choć 2 minuty dziennie na stałe, bo bez ćwiczeń efekt z czasem słabnie." },
    ],
    [
      { h: "Ile ruchu w tygodniu?" },
      { p: "Tak mówią wytyczne Światowej Organizacji Zdrowia dla dorosłych:" },
      { lista: ["**150–300 minut** umiarkowanego ruchu, np. szybkiego marszu", "**co najmniej 2 dni** wzmacniania głównych mięśni", "**mniej siedzenia**, bo liczy się każda zamiana na ruch, nawet lekki", "**dużo siedzisz?** Staraj się ruszać więcej, niż wynosi to minimum"] },
      { tydzien: "Przykładowy tydzień przy pracy biurowej", wiersze: [["Marsz 30 min", "xx-xxx-"], ["Kark i barki", "x-x-x--"], ["Siła całego ciała", "-x---x-"]] },
    ],
    [
      { h: "Ustaw stanowisko w 5 minut" },
      { kroki: [["Krzesło", "Stopy na podłodze lub podnóżku, plecy oparte. Ma dać się łatwo zmieniać pozycję."], ["Ekran", "Na wprost, na odległość wyciągniętej ręki. Górna krawędź na wysokości oczu lub trochę niżej."], ["Klawiatura i mysz", "Odsuń je od brzegu blatu tak, żeby przedramiona miały podparcie. Łokcie luźno przy tułowiu, nadgarstki prosto."], ["Laptop", "Przy dłuższej pracy postaw go na podstawce i podłącz osobną klawiaturę i mysz."], ["Światło", "Okno z boku, żeby nie skręcać głowy przed odblaskiem."]] },
    ],
    [
      { h: "Co robić, gdy…" },
      { sytuacja: "Zapominasz wstawać", rady: ["Ustaw przypomnienie mniej więcej co pół godziny.", "Przez telefon rozmawiaj na stojąco lub w marszu."] },
      { sytuacja: "Kark piecze po południu", rady: ["Zrób 10 razy ściągnięcie łopatek.", "Opuść barki i weź 5 spokojnych oddechów z długim wydechem."] },
      { sytuacja: "Pracujesz z kanapy", rady: ["Zmieniaj miejsce: stół, blat w kuchni, fotel.", "Podłóż poduszkę pod laptop i pod przedramiona."] },
      { sytuacja: "Kusi Cię piłka zamiast krzesła", rady: ["Używaj jej na krótko, dla odmiany. Na cały dzień wybierz krzesło z oparciem."] },
    ],
    [
      { h: "Twój program krok po kroku" },
      { kroki: [["Przerwy", "Najpierw nawyk: co pół godziny wstań choć na minutę."], ["Siła", "Potem kark i barki, choćby 2 minuty dziennie."], ["Więcej ruchu", "Na koniec marsz, rower albo to, co lubisz. Aż do 150 minut w tygodniu."]] },
      { wniosek: "Dokładaj jedną rzecz naraz. Małe zmiany łatwiej zostają na stałe." },
      { h: "Ile bólu jest w porządku?" },
      { bol: true },
    ],
    [
      { h: "Ciało prosi o ruch" },
      { neuro: ["Gdy długo siedzisz, układ nerwowy może włączyć ochronę: sztywność, pieczenie karku, ból krzyża. To nie znaczy, że coś się psuje.", "To prośba o ruch. Czasem ochrona trwa za długo. Na wizycie szukam takich miejsc metodą **P-DTR** i wyciszam niepotrzebną ochronę.", "Ćwiczenia utrwalają zmianę. Dlatego łączę jedno z drugim."] },
    ],
    [
      { h: "Kiedy zadzwonić do lekarza" },
      { p: "Takie sytuacje są rzadkie. Dobrze po prostu wiedzieć, kiedy nie czekać." },
      { lekarz: [["utrata kontroli nad moczem lub stolcem albo drętwienie krocza", "ręka lub noga szybko słabnie", "duszność lub ból w klatce"], ["dłoń drętwieje w nocy albo drętwienie nie mija", "ręka słabnie, wypadają z niej przedmioty", "ból schodzi do ręki lub nogi i słabnie w niej siła", "boli mocno po upadku lub wypadku", "bóle głowy są nowe, częste albo narastają"]] },
    ],
    [
      { h: "Skąd te liczby" },
      { uwaga: "Długie siedzenie i ból krzyża często idą w parze, ale nie wiadomo, co jest przyczyną. Wpływ przerw na sam ból nie jest jeszcze pewny. Wynik ćwiczeń karku po roku był na granicy pewności. Rady o ustawieniu stanowiska są praktyczne." },
      { zrodla: ["**1.** Edwardson i wsp. 2022, BMJ", "**2.** Swain i wsp. 2020, J Biomech", "**3.** Alaca i wsp. 2025, J Back Musculoskelet Rehabil", "**4.** Hoe i wsp. 2018, przegląd Cochrane", "**5.** Frutiger i Borotkanics 2021, Pain Pract", "**6.** Ma i wsp. 2021, Int J Environ Res Public Health", "**7.** Brown i wsp. 2022, Int J Occup Saf Ergon", "**8.** De Carvalho i wsp. 2020, Work", "**9.** Luger i wsp. 2025, przegląd Cochrane", "**10.** Shrestha i wsp. 2018, przegląd Cochrane", "**11.** Johnston i wsp. 2022, Occup Environ Med", "**12.** Andersen i wsp. 2011, Pain", "**13.** Johnston i wsp. 2021, BMC Musculoskelet Disord", "**14.** Shiri i wsp. 2018, Am J Epidemiol", "**15.** Wytyczne WHO 2020, Br J Sports Med"] },
      { stopka: true },
    ],
  ],
}
