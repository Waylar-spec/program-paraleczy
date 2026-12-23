// Poradnik „rwa kulszowa”. Każda liczba sprawdzona w pracy: zrodla/rwa-kulszowa.md (23.12.2026).
export default {
  slug: "rwa-kulszowa",
  tytul: "Rwa kulszowa: gdy ból schodzi do nogi",
  wstep: "Ciało ma tu duże możliwości naprawy. Zobacz, jak zwykle wraca do formy i jak mu pomóc.",
  strony: [
    [
      { h: "W skrócie" },
      { kroki: [["Ból nogi zwykle słabnie", "Nerw potrzebuje czasu, zwykle tygodni lub miesięcy. Gorszy dzień to nie krok wstecz."], ["Przepuklina może się wchłonąć", "Ciało często samo zmniejsza ją z czasem, bez operacji."], ["Obserwuj nogę", "Dobry ruch to taki, po którym objawy w nodze są mniejsze, a nie większe."]] },
    ],
    [
      { h: "Co się dzieje?" },
      { p: "Nerw kulszowy biegnie od dolnych pleców przez pośladek aż do stopy." },
      { p: "Gdy jego korzeń przy kręgosłupie jest uciśnięty lub podrażniony, czujesz to w nodze. Często to przepuklina krążka." },
      { lista: ["ból w nodze, często mocniejszy niż w plecach", "mrowienie lub drętwienie", "czasem słabsza noga lub stopa"] },
      { p: "Nie każdy ból nogi to rwa. Bywa, że boli noga, a nerw jest w porządku. Dlatego zaczynamy od badania." },
      { neuro: ["Podrażniony nerw łatwiej wysyła alarm, a mięśnie wokół napinają się, żeby go chronić. To ochrona, którą da się uspokoić.", "Na wizycie szukam metodą **P-DTR** bodźców, które podtrzymują tę ochronę. Czasem są w zupełnie innym miejscu.", "Ćwiczenia utrwalają zmianę. Dlatego łączę jedno z drugim."] },
    ],
    [
      { h: "Czy to minie?" },
      { p: "W Wielkiej Brytanii przez rok śledzono osoby, które przyszły do lekarza rodzinnego z bólem pleców schodzącym do nogi." },
      { slupki: "Średni ból nogi w skali 0–10", max: 10, dane: [["Na początku", 5.2, "5,2"], ["Po 4 miesiącach", 2.8, "2,8"], ["Po roku", 2.4, "2,4"]] },
      { p: "Średni ból spadł **o prawie połowę w 4 miesiące** i dalej malał. Ponad połowa osób miała po roku wyraźnie lepszą sprawność." },
      { wniosek: "Twoje tempo może być inne i to jest w porządku. Jeśli stoisz w miejscu, napisz do mnie. Zmienimy plan." },
    ],
    [
      { h: "Przepuklina może się wchłonąć" },
      { slupki: "U ilu osób zmiana zmalała lub znikła bez operacji", max: 100, dane: [["Sekwestracja (oderwany fragment)", 87.77, "88%"], ["Ekstruzja (krążek mocno wysunięty)", 66.91, "67%"], ["Protruzja (wysunięty mniej)", 37.53, "38%"], ["Samo wypuklenie", 13.33, "13%"]] },
      { p: "Najczęściej malały te zmiany, które w opisie brzmią najgroźniej. Ciało samo je sprząta, zwykle w ciągu pół roku." },
      { p: "Przepuklina nie musi zniknąć, żeby było dobrze. W innym badaniu po roku widać ją było tak samo często u osób, które czuły się dobrze (**35%**), jak u pozostałych (**33%**)." },
    ],
    [
      { h: "Fizjoterapia zwiększa szanse" },
      { p: "W USA zbadano 220 osób z rwą trwającą **krócej niż 3 miesiące**. Wszyscy mieli spotkanie edukacyjne. Połowę skierowano też na 4 tygodnie ćwiczeń i terapii manualnej." },
      { slupki: "Ile osób po roku uznało, że leczenie się udało", max: 100, dane: [["Z fizjoterapią", 45.2, "45%"], ["Bez skierowania", 27.6, "28%"]] },
      { wniosek: "Warto zacząć wcześnie. Układ nerwowy lubi spokojny, regularny ruch." },
    ],
    [
      { h: "A może operacja?" },
      { p: "Masz wybór. Usunięcie przepukliny daje przeciętnie **szybszą** ulgę, ale po roku obie drogi prowadzą prawie w to samo miejsce." },
      { slupki: "O ile punktów (w skali 0–100) noga bolała mniej po operacji niż bez niej", max: 16, dane: [["Do 6 tygodni", 12.1, "12,1"], ["Do 3 miesięcy", 11.7, "11,7"], ["Między 3. a 12. miesiącem", 6.5, "6,5"], ["Po roku", 2.3, "2,3"]] },
      { p: "W badaniu z Holandii osoby z silną rwą, które zaczęły bez operacji, w większości jej nie potrzebowały: przez rok obyło się bez niej **61%**, a 39% z niej skorzystało." },
      { wniosek: "Jeśli nie ma objawów alarmowych, zwykle jest czas na spokojną decyzję z lekarzem." },
    ],
    [
      { h: "Co mówią wytyczne?" },
      { lista: ["**Zostań w ruchu** i ćwicz. Terapia manualna może być dodatkiem.", "**Rezonans** ma sens przy objawach alarmowych albo gdy wynik może zmienić leczenie.", "**Operację** rozważa się, gdy leczenie bez niej nie pomaga, a obraz pasuje do objawów. Szybciej, gdy objawy z nerwów są ciężkie."] },
      { h: "A leżenie w łóżku?" },
      { p: "Wytyczne go nie polecają, poza kilkoma dniami przy ostrym, silnym bólu. Przy rwie krótki odpoczynek nie szkodzi: badania pokazały małą różnicę między leżeniem a ruchem albo jej brak." },
      { wniosek: "Musisz się na chwilę położyć? W porządku. Wstawaj tylko co jakiś czas na krótki spacer." },
    ],
    [
      { h: "Jak czytać sygnały z nogi" },
      { sytuacja: "Dobry znak", rady: ["Ból cofa się ze stopy lub łydki w stronę pleców."] },
      { sytuacja: "Znak, żeby odpuścić", rady: ["Ból lub drętwienie schodzi niżej, w stronę stopy.", "Zmniejsz zakres i napisz do mnie."] },
      { tydzien: "Przykładowy tydzień na start", wiersze: [["Krótkie spacery", "xxxxxxx"], ["Ćwiczenia z aplikacji", "xxxxxxx"]] },
    ],
    [
      { h: "Co robić, gdy…" },
      { sytuacja: "Musisz długo siedzieć", rady: ["Wstawaj często, choć na minutę.", "W trasie rób postoje na krótki spacer."] },
      { sytuacja: "Ból nie daje spać", rady: ["Na boku: poduszka między kolanami.", "Na plecach: poduszka pod kolanami."] },
      { sytuacja: "Kaszel strzela w nogę", rady: ["Oprzyj się o coś rękami i lekko ugnij kolana."] },
      { sytuacja: "Przychodzi gorszy dzień", rady: ["Skróć ćwiczenia. Lepsze są krótkie spacery kilka razy dziennie niż jeden długi.", "Porównuj tydzień do tygodnia, a nie dzień do dnia."] },
    ],
    [
      { h: "Twój program krok po kroku" },
      { tytul: "Ile tygodni trwa każdy etap", os: [["Uspokojenie", 2, "Wygodne pozycje, ruch, który uspokaja nogę, krótkie spacery."], ["Wzmacnianie", 9, "Biodra, tułów i nogi. Dłuższy marsz."], ["Powrót", 12, "Praca, sport i dźwiganie, krok po kroku."]] },
      { h: "Ile bólu jest w porządku?" },
      { bol: true },
      { wniosek: "Przy rwie patrz też na nogę. Gdy ból schodzi niżej, odpuść nawet przy małej liczbie." },
    ],
    [
      { h: "Kiedy zadzwonić do lekarza" },
      { p: "Takie sytuacje są rzadkie. Dobrze po prostu wiedzieć, kiedy nie czekać." },
      { lekarz: [["kłopot z oddaniem moczu albo utrata kontroli nad moczem lub stolcem", "drętwienie krocza, wewnętrznej strony ud lub nowe zaburzenia seksualne", "noga szybko słabnie albo opada stopa", "objawy pojawiają się w obu nogach"], ["**pilnie:** gorączka razem z bólem kręgosłupa", "**pilnie:** ból po upadku lub wypadku", "silny ból w nocy, niezależny od pozycji", "chudniesz bez powodu"]] },
    ],
    [
      { h: "Skąd te liczby" },
      { uwaga: "W brytyjskiej obserwacji po roku odpowiedziały około 3 na 4 osoby. W badaniu fizjoterapii uczestnicy wiedzieli, co dostają, a różnica w sprawności była mała. Porównania operacji mają niską pewność." },
      { zrodla: ["**1.** NICE 2020, przegląd dowodów A do wytycznych NG59.", "**2.** Konstantinou i wsp. 2018, Spine J. Badanie ATLAS.", "**3.** Zou i wsp. 2024, Clin Spine Surg. Wchłanianie przepukliny.", "**4.** el Barzouhi i wsp. 2013, N Engl J Med. Rezonans po roku.", "**5.** Fritz i wsp. 2021, Ann Intern Med. Wczesna fizjoterapia.", "**6.** Liu i wsp. 2023, BMJ. Operacja a leczenie bez operacji.", "**7.** Peul i wsp. 2007, N Engl J Med. Badanie z Holandii.", "**8.** Corp i wsp. 2021, Eur J Pain. Przegląd wytycznych w Europie.", "**9.** Aldera i wsp. 2026, J Clin Med. Wytyczne na bazie NICE NG59.", "**10.** Nicol i wsp. 2023, J Clin Med. Przegląd wytycznych.", "**11.** Dahm i wsp. 2010, Cochrane. Leżenie czy ruch.", "**12.** Lin i wsp. 2023, Life. Praca z nerwem, 20 badań."] },
      { stopka: true },
    ],
  ],
}
