// Poradnik „uraz ACL: operacja czy najpierw rehabilitacja”. Każda liczba sprawdzona w pracy: zrodla/acl-uraz.md (23.12.2026).
// Rehabilitacja po operacji ma osobny poradnik: telefon-acl-rehabilitacja.mjs.
export default {
  slug: "acl-uraz",
  tytul: "Uraz więzadła krzyżowego (ACL): jaką drogę wybrać",
  program: "ACL – Leczenie Zachowawcze (Bez Operacji)",
  wstep: "Do sprawnego kolana prowadzi więcej niż jedna droga. Ten poradnik pomoże Ci wybrać swoją.",
  strony: [
    [
      { h: "W skrócie" },
      { kroki: [["Masz wybór", "Część osób wraca do formy bez operacji. Innym operacja daje pewniejsze kolano."], ["Ćwiczenia przydają się na obu drogach", "Nie musisz czekać z nimi na ostateczną decyzję."], ["Decydują dwie rzeczy", "Czy kolano ucieka mimo ćwiczeń i do czego chcesz wrócić."]] },
      { wniosek: "Kolano zablokowało się i nie da się go wyprostować? Wtedy nie czekaj na ćwiczenia, tylko zgłoś się na SOR lub do ortopedy." },
    ],
    [
      { h: "Co się stało w kolanie" },
      { p: "Więzadło krzyżowe przednie (ACL) pilnuje, żeby podudzie nie wysuwało się do przodu i nie skręcało za mocno. Najczęściej zrywa się przy hamowaniu, lądowaniu albo zwrocie." },
      { p: "Więzadło to jednak nie wszystko. Kolano trzymają też mięśnie i układ nerwowy, który nimi steruje." },
      { neuro: ["Po urazie mózg włącza ochronę: przyhamowuje mięsień uda i napina to, co z tyłu. To dlatego noga „nie słucha”.", "Na wizycie szukam metodą **P-DTR** bodźców, które podtrzymują tę ochronę. Potem utrwalamy zmianę ćwiczeniami.", "Układ nerwowy uczy się przez całe życie. Nowej kontroli kolana też się nauczy."] },
    ],
    [
      { h: "Rehabilitacja na start też działa" },
      { p: "W Szwecji zbadano 121 młodych, aktywnych osób tuż po zerwaniu ACL. Los zdecydował, kto miał wczesną operację, a kto zaczął od ćwiczeń i mógł zoperować się później." },
      { slupki: "O ile punktów (na 100) poprawiło się kolano po 5 latach", max: 100, dane: [["Wczesna operacja i ćwiczenia", 42.9, "43"], ["Najpierw ćwiczenia, operacja w razie potrzeby", 44.9, "45"]] },
      { p: "Wynik był **bardzo podobny**. Po 5 latach prawie połowa osób z drugiej grupy nadal była bez operacji (49 na 100)." },
      { wniosek: "Zacząć od ćwiczeń to pełnoprawne leczenie, a nie strata czasu." },
    ],
    [
      { h: "Są też badania na korzyść operacji" },
      { p: "**Holandia,** 167 osób, uraz sprzed kilku tygodni. Po 3 miesiącach lepiej czuły się osoby, które ćwiczyły. Po 2 latach nieco lepiej wypadła wczesna operacja." },
      { slupki: "Ocena kolana po 2 latach (0–100, więcej znaczy lepiej)", max: 110, dane: [["Wczesna operacja", 84.7, "85"], ["Najpierw ćwiczenia", 79.4, "79"]] },
      { p: "**Wielka Brytania,** 316 osób, uraz starszy, a kolano **nadal niestabilne**. Tu przewaga operacji była wyraźniejsza." },
      { slupki: "Ocena kolana po 1,5 roku (0–100, więcej znaczy lepiej)", max: 110, dane: [["Operacja", 73, "73"], ["Najpierw ćwiczenia", 64.6, "65"]] },
      { wniosek: "W obu badaniach poprawiły się obie grupy. Gdy jednak kolano wciąż ucieka, operacja częściej ma przewagę." },
    ],
    [
      { h: "Skąd te różnice" },
      { p: "Badano różnych ludzi w różnym czasie. Świeży uraz to co innego niż kolano, które ucieka od miesięcy. Zawsze jednak część osób zmieniała plan po drodze." },
      { slupki: "Ile osób na 100 zaczęło od ćwiczeń, a potem miało operację", max: 100, dane: [["Szwecja, do 2 lat", 38.98, "39"], ["Holandia, do 2 lat", 50, "50"], ["Wielka Brytania, do 1,5 roku", 40.6, "41"]] },
      { p: "Dlaczego się decydowali? W Holandii 90 na 100 z nich mówiło o jednym: **kolano było niepewne.** Częściej były to osoby młodsze i bardziej aktywne przed urazem." },
      { wniosek: "Zmiana planu to nie porażka. Ćwiczenia przed operacją i tak zostają z Tobą." },
    ],
    [
      { h: "Która droga pasuje do Ciebie" },
      { p: "Tak widzą to eksperci z 18 krajów i amerykańskie towarzystwo ortopedów (AAOS)." },
      { sytuacja: "Bliżej operacji, gdy", rady: ["chcesz wrócić do sportu ze skokami i zwrotami, np. piłki nożnej lub koszykówki", "kolano ucieka mimo dobrej rehabilitacji", "jest coś jeszcze do naprawy, np. łąkotka do zszycia"] },
      { sytuacja: "Bliżej ćwiczeń, gdy", rady: ["lubisz ruch na wprost: marsz, rower, bieganie", "kolano jest pewne na co dzień", "możesz ćwiczyć regularnie przez kilka miesięcy"] },
      { p: "Jeśli z ortopedą wybierzesz operację, nie odkładaj jej bez powodu. AAOS podaje, że ryzyko dla łąkotek i chrząstki zaczyna rosnąć **w ciągu 3 miesięcy** od urazu." },
      { p: "Masz mniej niż 18 lat? Te badania dotyczyły dorosłych. Decyzję podejmijcie z ortopedą dziecięcym." },
    ],
    [
      { h: "Czy więzadło może się zrosnąć?" },
      { p: "Czasem tak to wygląda. W badaniu ze Szwecji sprawdzono rezonans 30 osób, które po 2 latach nadal były bez operacji." },
      { slupki: "U ilu osób na 100 więzadło było znów ciągłe w rezonansie", max: 100, dane: [["Po 2 latach, bez operacji", 53.3, "53"]] },
      { p: "Obraz to jednak nie wszystko. Po 2 latach osoby z ciągłym więzadłem czuły się lepiej niż pozostałe, ale po 11 latach wypadały gorzej niż osoby po operacji. **Ważniejsze jest to, jak kolano działa.**" },
      { p: "Sprawdzana jest też orteza, która przez 4 tygodnie trzyma kolano zgięte. Wyniki są obiecujące, ale nie było grupy porównawczej. Taką metodę prowadzi lekarz, bo trzeba pilnować ryzyka zakrzepu." },
      { wniosek: "W badaniu ortezę zakładano do 4 tygodni od urazu. Jeśli Cię to interesuje, zapytaj ortopedę od razu." },
    ],
    [
      { h: "Pierwsze tygodnie: wspólne dla obu dróg" },
      { kroki: [["Mniejszy obrzęk", "Noga w górze, chłodny okład przez materiał, spokojny ruch."], ["Pełny wyprost", "Jeden z najważniejszych celów, także przed operacją."], ["Praca uda", "Mięsień uczy się włączać od nowa."], ["Chód bez utykania", "Najpierw jakość kroku, potem dystans."]] },
      { p: "Wybierasz operację? Wytyczne Aspetar zalecają **przynajmniej jedną wizytę u fizjoterapeuty przed nią.** Ćwiczenia przed zabiegiem mogą poprawić siłę uda i ruch po nim." },
      { tydzien: "Przykładowy tydzień w etapie siły", wiersze: [["Trening siły z aplikacji", "x-x-x--"], ["Rower lub spacer", "-x-x-x-"], ["Równowaga i wyprost", "xxxxxxx"]] },
    ],
    [
      { h: "Co robić, gdy…" },
      { sytuacja: "Kolano uciekło", rady: ["Zatrzymaj się i oprzyj. Na kilka dni odpuść zwroty i skoki.", "Zapisz, kiedy i przy czym to się stało. To ważna wskazówka przy decyzji.", "Powtarza się? Napisz do mnie i umów ortopedę."] },
      { sytuacja: "Kolano puchnie po wysiłku", rady: ["Zrób następnym razem mniej i daj mu dzień spokojniejszego ruchu.", "Chłodny okład przez materiał może dać ulgę."] },
      { sytuacja: "Schody są niepewne", rady: ["Trzymaj się poręczy.", "W górę zdrowsza noga pierwsza, w dół ta po urazie."] },
      { sytuacja: "Kolano już nie boli i kusi Cię mecz", rady: ["Brak bólu to dobry znak, ale nie test. Najpierw sprawdzimy siłę i skoki."] },
      { sytuacja: "Idziesz do ortopedy", rady: ["Zapytaj: czy łąkotka jest cała, co zyskam dzięki operacji i co się stanie, gdy poczekam."] },
    ],
    [
      { h: "Twój program krok po kroku" },
      { tytul: "Droga bez operacji: ile tygodni trwa każdy etap", os: [["Uspokojenie", 2, "Codziennie. Mniejszy obrzęk, pełny wyprost, chód bez kul."], ["Siła i stabilność", 6, "3 razy w tygodniu. Mocne udo, biodro i łydka. Pewne stanie na jednej nodze."], ["Bieg i kontrola", 8, "3 razy w tygodniu. Trucht, lądowanie, szybkie reakcje."], ["Powrót i decyzja", 10, "3 razy w tygodniu. Twoja aktywność, testy i ocena: czy kolano jest wystarczająco stabilne."]] },
      { p: "Wybierasz operację? Wtedy po niej prowadzi Cię inny program. Opisuję go w poradniku „Po rekonstrukcji ACL”." },
    ],
    [
      { h: "Zanim zaczniesz program" },
      { kroki: [["Przygotuj sprzęt", "Guma oporowa i miniband w 2–3 oporach, krzesło bez podłokietników, ręcznik, plecak, kawałek ściany i podłogi oraz niski stopień."], ["Wypełnij ankiety w aplikacji", "Krótką ankietę wstępną i kwestionariusze Lysholm – Funkcja kolana oraz ACL-RSI – Gotowość psychiczna do powrotu do sportu. Po programie porównamy wyniki."], ["Po każdej sesji zaznacz ból i trudność", "Na tej podstawie decyduję, kiedy zmienić etap. Nowy zestaw ćwiczeń pojawi się w aplikacji sam."]] },
    ],
    [
      { h: "Ile bólu jest w porządku?" },
      { bol: true },
      { wniosek: "Patrz też na obrzęk i pewność kolana. Jeśli następnego dnia jest spokojne, obciążenie było dobre." },
      { p: "Gorszy dzień to nie krok wstecz. Porównuj tydzień do tygodnia." },
    ],
    [
      { h: "Kiedy zadzwonić do lekarza" },
      { p: "Takie sytuacje są rzadkie. Dobrze po prostu wiedzieć, kiedy nie czekać." },
      { lekarz: [["kolano zablokowało się i nie da się go wyprostować", "po urazie kolano szybko i mocno spuchło albo nie zrobisz 4 kroków", "stopa jest zimna, blada lub nagle bez czucia", "kolano jest gorące i czerwone, a do tego masz gorączkę", "duszność lub ból w klatce"], ["**jeszcze dziś:** łydka boli, puchnie i jest ciepła (możliwy zakrzep)", "kolano często ucieka", "kolano przeskakuje, zacina się lub tracisz wyprost, który już był"]] },
    ],
    [
      { h: "Skąd te liczby" },
      { uwaga: "Uczestnicy wiedzieli, jak są leczeni, a to mogło wpływać na oceny. Autorzy z Holandii piszą, że różnica 5 punktów może być w życiu nieodczuwalna. W Wielkiej Brytanii 28 na 100 osób wylosowanych do operacji nie dostało przydzielonego leczenia. W Szwecji grupy nie różniły się liczbą operacji łąkotek. Zrośnięte więzadło oceniano u 16 osób, więc to wstępna wskazówka. W badaniu ortezy 14 na 100 osób ponownie uszkodziło więzadło. Porady z „Co robić, gdy…” to praktyka." },
      { zrodla: ["**1.** Frobell i wsp. 2010, N Engl J Med. Badanie KANON, 2 lata.", "**2.** Frobell i wsp. 2013, BMJ. KANON, 5 lat.", "**3.** Reijman i wsp. 2021, BMJ. Badanie COMPARE.", "**4.** van der Graaff i wsp. 2022, Am J Sports Med. COMPARE: kto wybrał operację później.", "**5.** Beard i wsp. 2022, Lancet. Badanie ACL SNNAP.", "**6.** Diermeier i wsp. 2020, Orthop J Sports Med. Stanowisko ekspertów z 18 krajów.", "**7.** Brophy i Lowry 2023, J Am Acad Orthop Surg. Wytyczne AAOS.", "**8.** Filbay i wsp. 2023, Br J Sports Med. KANON: rezonans po 2 latach.", "**9.** Filbay i wsp. 2025, Am J Sports Med. KANON: 11 lat.", "**10.** Filbay i wsp. 2023, Br J Sports Med. Orteza, 80 osób.", "**11.** Kotsifaki i wsp. 2023, Br J Sports Med. Wytyczne Aspetar."] },
      { stopka: true },
    ],
  ],
}
