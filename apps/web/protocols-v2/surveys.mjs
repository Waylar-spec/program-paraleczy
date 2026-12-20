// Kwestionariusze dodawane w przebudowie protokołów (v2).
// Konwencja bazy: w multiple_choice opcje od NAJLEPSZEJ do najgorszej (indeks 0 = najlepiej),
// skale 0–10 ustawione tak, by 10 = najlepiej, chyba że instrument liczy odwrotnie (SPADI, PRTEE — 0 = najlepiej).
// Punktacja i progi MCID: src/lib/analytics/outcomes.ts (INSTRUMENTS).

const nrs = (question, min_label, max_label) => ({ type: "scale", question, min_value: 0, max_value: 10, min_label, max_label })
const mc = (question, options) => ({ type: "multiple_choice", question, options, min_value: 0 })
const yesno = (question) => ({ type: "yesno", question })
const text = (question) => ({ type: "text", question })

export const SURVEYS = [
  {
    key: "wywiad",
    name: "Wywiad przed rozpoczęciem protokołu",
    description:
      "Kilka pytań przed pierwszym treningiem. Dzięki nim fizjoterapeuta dopasuje ćwiczenia do Ciebie i porówna postęp po zakończeniu programu. Zajmie ok. 3 minuty.",
    questions: [
      nrs("Jak silny był Twój ból średnio w ostatnim tygodniu?", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Jak silny był najsilniejszy ból w ostatnim tygodniu?", "Brak bólu", "Najgorszy wyobrażalny"),
      text("Wpisz jedną czynność, którą przez ten problem trudno Ci wykonać (np. wchodzenie po schodach, bieganie, noszenie zakupów)."),
      nrs("Jak dobrze możesz dziś wykonać tę czynność?", "Nie mogę jej wykonać", "Jak przed problemem"),
      text("Wpisz drugą taką czynność (jeśli jest)."),
      nrs("Jak dobrze możesz dziś wykonać tę drugą czynność? (jeśli nie wpisałeś/aś — zaznacz 10)", "Nie mogę jej wykonać", "Jak przed problemem"),
      mc("Od kiedy trwa problem?", ["Krócej niż 6 tygodni", "6–12 tygodni", "3–6 miesięcy", "Dłużej niż 6 miesięcy"]),
      mc("Jaki sprzęt masz w domu?", [
        "Guma oporowa (taśma lub miniband) i stopień/schodek",
        "Tylko guma oporowa",
        "Tylko krzesło, ściana i podłoga",
      ]),
      mc("Ile razy w tygodniu realnie możesz ćwiczyć?", ["5–7 razy", "3–4 razy", "1–2 razy"]),
      mc("Ile czasu możesz poświęcić na jedną sesję?", ["30 minut lub więcej", "ok. 20 minut", "ok. 10 minut"]),
      mc("Na ile obawiasz się, że ruch i ćwiczenia pogorszą Twój stan?", ["Wcale", "Trochę", "Umiarkowanie", "Bardzo"]),
      mc("Czy ten problem zaburza Twój sen?", ["Nie", "Czasem", "Często", "Prawie każdej nocy"]),
      yesno("Czy przyjmujesz leki przeciwbólowe lub przeciwzapalne z powodu tego problemu?"),
      yesno(
        "Czy w ostatnich tygodniach wystąpiło u Ciebie którekolwiek z: niezamierzona utrata masy ciała, gorączka, silny ból w nocy niezależny od pozycji, drętwienie w okolicy krocza, problemy z kontrolą moczu lub stolca, narastające osłabienie ręki lub nogi?",
      ),
      nrs("Na ile jesteś pewien/pewna, że uda Ci się ćwiczyć regularnie przez najbliższe tygodnie?", "Wcale", "Całkowicie"),
      text("Jaki jest Twój najważniejszy cel na najbliższe 3 miesiące?"),
    ],
  },

  {
    key: "spadi",
    name: "SPADI — Ból i niepełnosprawność barku",
    description:
      "Shoulder Pain and Disability Index. Zaznacz, jak było w ostatnim tygodniu (0 = brak bólu / bez trudności, 10 = najgorszy ból / niemożliwe).",
    questions: [
      nrs("Ból: jak silny był najgorszy ból barku?", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Ból: przy leżeniu na chorym boku", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Ból: przy sięganiu po coś z wysokiej półki", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Ból: przy dotykaniu karku", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Ból: przy pchaniu chorą ręką", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Trudność: mycie włosów", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: mycie pleców", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: zakładanie podkoszulka lub swetra", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: zakładanie koszuli zapinanej z przodu", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: zakładanie spodni", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: odkładanie przedmiotu na wysoką półkę", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: noszenie ciężkiego przedmiotu (ok. 4,5 kg)", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: wyjmowanie czegoś z tylnej kieszeni spodni", "Bez trudności", "Niemożliwe"),
    ],
  },

  {
    key: "visap",
    name: "VISA-P — Ścięgno rzepki",
    description:
      "Victorian Institute of Sport Assessment – Patella. Dotyczy ostatniego tygodnia. W pytaniach 1–6 wyższa liczba = mniej bólu / mniej ograniczeń.",
    questions: [
      nrs("Ile minut możesz siedzieć bez bólu? (0 = 0 min, 10 = 100 min lub dłużej)", "0 min", "100 min+"),
      nrs("Czy schodzenie po schodach normalnym krokiem sprawia Ci ból?", "Silny, nie do zniesienia", "Bez bólu"),
      nrs("Czy pełny czynny wyprost kolana bez obciążenia sprawia Ci ból?", "Silny, nie do zniesienia", "Bez bólu"),
      nrs("Czy pełny wykrok (z obciążeniem ciałem) sprawia Ci ból?", "Silny, nie do zniesienia", "Bez bólu"),
      nrs("Czy masz problem z przysiadem?", "Nie jestem w stanie", "Bez problemu"),
      nrs("Czy po 10 jednonóżnych podskokach odczuwasz ból?", "Silny, nie mogę skakać", "Bez bólu"),
      mc("Czy obecnie uprawiasz sport lub inną aktywność fizyczną?", [
        "Tak, trenuję i rywalizuję na tym samym lub wyższym poziomie",
        "Pełny trening, ale nie na dawnym poziomie",
        "Zmodyfikowany trening",
        "Wcale",
      ]),
      mc("Jak długo możesz trenować lub ćwiczyć? Wybierz opis najbliższy Twojej sytuacji.", [
        "Bez bólu: ponad 15 minut",
        "Bez bólu: 11–15 minut",
        "Z bólem, który nie przerywa treningu: ponad 15 minut",
        "Bez bólu: 6–10 minut",
        "Z bólem, który nie przerywa treningu: 11–15 minut",
        "Z bólem, który nie przerywa treningu: 6–10 minut",
        "Z bólem, który przerywa trening: ponad 15 minut",
        "Bez bólu: 1–5 minut",
        "Z bólem, który przerywa trening: 11–15 minut",
        "Z bólem, który przerywa trening: 6–10 minut",
        "Z bólem, który nie przerywa treningu: 1–5 minut",
        "Z bólem, który przerywa trening: 1–5 minut",
        "Nie mogę trenować",
      ]),
    ],
  },

  {
    key: "kujala",
    name: "Kujala (AKPS) — Ból przedniej części kolana",
    description: "Anterior Knee Pain Scale. Wybierz odpowiedź, która najlepiej opisuje Twój stan obecnie.",
    questions: [
      mc("Utykanie", ["Nie utykam", "Lekko lub czasami", "Stale"]),
      mc("Obciążanie nogi", ["Pełne, bez bólu", "Bolesne", "Niemożliwe"]),
      mc("Chodzenie", ["Bez ograniczeń", "Ponad 2 km", "1–2 km", "Nie mogę chodzić"]),
      mc("Schody", [
        "Bez trudności",
        "Lekki ból przy schodzeniu",
        "Ból przy wchodzeniu i schodzeniu",
        "Tylko z pomocą",
        "Niemożliwe",
      ]),
      mc("Przysiad", [
        "Bez trudności",
        "Ból przy powtarzanych przysiadach",
        "Ból przy każdym przysiadzie",
        "Możliwy tylko z częściowym obciążeniem",
        "Niemożliwy",
      ]),
      mc("Bieganie", ["Bez trudności", "Ból po ponad 2 km", "Lekki ból od początku", "Silny ból", "Niemożliwe"]),
      mc("Skoki", ["Bez trudności", "Lekka trudność", "Stały ból", "Niemożliwe"]),
      mc("Długie siedzenie ze zgiętymi kolanami", [
        "Bez trudności",
        "Ból po wysiłku",
        "Stały ból",
        "Ból zmusza mnie do prostowania kolan co jakiś czas",
        "Niemożliwe",
      ]),
      mc("Ból", ["Brak", "Lekki i okazjonalny", "Zaburza sen", "Czasami silny", "Stały i silny"]),
      mc("Obrzęk", ["Brak", "Po intensywnym wysiłku", "Po codziennych czynnościach", "Każdego wieczoru", "Stały"]),
      mc("Nieprawidłowe, bolesne ruchy rzepki (podwichnięcia)", [
        "Brak",
        "Czasami przy sporcie",
        "Czasami w codziennych czynnościach",
        "Co najmniej jedno zwichnięcie rzepki",
        "Ponad dwa zwichnięcia",
      ]),
      mc("Zanik mięśni uda", ["Brak", "Niewielki", "Wyraźny"]),
      mc("Ograniczenie zginania kolana", ["Brak", "Niewielkie", "Wyraźne"]),
    ],
  },

  {
    key: "lysholm",
    name: "Lysholm — Funkcja kolana",
    description: "Skala Lysholma (po urazach więzadeł i łąkotek). Wybierz odpowiedź opisującą Twoje kolano obecnie.",
    questions: [
      mc("Utykanie", ["Nie utykam", "Lekko lub czasami", "Wyraźnie lub stale"]),
      mc("Podpieranie się", ["Nie potrzebuję", "Używam laski lub kuli", "Nie mogę obciążać nogi"]),
      mc("Blokowanie kolana", [
        "Brak blokowania i uczucia „zahaczania”",
        "Uczucie „zahaczania”, ale bez blokowania",
        "Blokowanie czasami",
        "Blokowanie często",
        "Kolano jest obecnie zablokowane",
      ]),
      mc("Niestabilność („uciekanie” kolana)", [
        "Nigdy",
        "Rzadko, przy sporcie lub dużym wysiłku",
        "Często przy sporcie lub dużym wysiłku (albo nie mogę ich uprawiać)",
        "Czasami w codziennych czynnościach",
        "Często w codziennych czynnościach",
        "Przy każdym kroku",
      ]),
      mc("Ból", [
        "Brak",
        "Lekki i okresowy przy dużym wysiłku",
        "Wyraźny przy dużym wysiłku",
        "Wyraźny w trakcie lub po marszu powyżej 2 km",
        "Wyraźny w trakcie lub po marszu poniżej 2 km",
        "Stały",
      ]),
      mc("Obrzęk", ["Brak", "Przy dużym wysiłku", "Przy zwykłym wysiłku", "Stały"]),
      mc("Wchodzenie po schodach", ["Bez problemu", "Nieznacznie utrudnione", "Krok dostawny, stopień po stopniu", "Niemożliwe"]),
      mc("Przysiad", ["Bez problemu", "Nieznacznie utrudniony", "Nie głębiej niż do kąta prostego w kolanie", "Niemożliwy"]),
    ],
  },

  {
    key: "aclrsi",
    name: "ACL-RSI — Gotowość psychiczna do powrotu do sportu",
    description:
      "ACL – Return to Sport after Injury. Odnieś się do sportu, który uprawiałeś/aś przed urazem. Wyższa liczba = większa gotowość i pewność.",
    questions: [
      nrs("Czy jesteś pewien/pewna, że możesz uprawiać sport na dawnym poziomie?", "Wcale", "Całkowicie"),
      nrs("Czy uważasz, że uprawiając sport łatwo ponownie uszkodzisz kolano?", "Bardzo łatwo", "Wcale"),
      nrs("Czy denerwujesz się na myśl o uprawianiu sportu?", "Bardzo", "Wcale"),
      nrs("Czy jesteś pewien/pewna, że kolano nie „ucieknie” podczas sportu?", "Wcale", "Całkowicie"),
      nrs("Czy jesteś pewien/pewna, że możesz uprawiać sport, nie myśląc o kolanie?", "Wcale", "Całkowicie"),
      nrs("Czy frustruje Cię, że przy sporcie musisz brać pod uwagę kolano?", "Bardzo", "Wcale"),
      nrs("Czy boisz się ponownego urazu kolana podczas sportu?", "Bardzo", "Wcale"),
      nrs("Czy jesteś pewien/pewna, że kolano wytrzyma pod presją?", "Wcale", "Całkowicie"),
      nrs("Czy obawiasz się przypadkowego urazu kolana podczas sportu?", "Bardzo", "Wcale"),
      nrs(
        "Czy myśl o ponownej operacji i rehabilitacji powstrzymuje Cię przed sportem?",
        "Całkowicie",
        "Wcale",
      ),
      nrs("Czy jesteś pewien/pewna swoich możliwości w sporcie?", "Wcale", "Całkowicie"),
      nrs("Czy czujesz się zrelaksowany/a na myśl o uprawianiu sportu?", "Wcale", "Całkowicie"),
    ],
  },

  {
    key: "prtee",
    name: "PRTEE — Łokieć (ocena przez pacjenta)",
    description:
      "Patient-Rated Tennis Elbow Evaluation. Średnio w ostatnim tygodniu: 0 = brak bólu / bez trudności, 10 = najgorszy ból / niemożliwe. Jeśli czegoś nie robiłeś/aś, oceń, jak byłoby.",
    questions: [
      nrs("Ból: w spoczynku", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Ból: przy czynności z powtarzanym ruchem ręki", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Ból: przy niesieniu reklamówki z zakupami", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Ból: gdy był najmniejszy", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Ból: gdy był najgorszy", "Brak bólu", "Najgorszy wyobrażalny"),
      nrs("Trudność: przekręcenie klamki lub klucza", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: niesienie torby lub teczki za uchwyt", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: podniesienie pełnego kubka do ust", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: odkręcenie słoika", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: podciągnięcie spodni", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: wykręcenie mokrego ręcznika", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: czynności osobiste (ubieranie, mycie)", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: prace domowe", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: praca zawodowa lub codzienne obowiązki", "Bez trudności", "Niemożliwe"),
      nrs("Trudność: rekreacja lub sport", "Bez trudności", "Niemożliwe"),
    ],
  },

  {
    key: "bctq",
    name: "BCTQ — Zespół cieśni nadgarstka (objawy)",
    description: "Boston Carpal Tunnel Questionnaire – skala nasilenia objawów. Dotyczy typowej doby w ostatnich 2 tygodniach.",
    questions: [
      mc("Jak silny jest ból ręki lub nadgarstka w nocy?", ["Brak bólu", "Łagodny", "Umiarkowany", "Silny", "Bardzo silny"]),
      mc("Jak często ból ręki lub nadgarstka budził Cię w nocy?", ["Nigdy", "Raz", "2–3 razy", "4–5 razy", "Ponad 5 razy"]),
      mc("Czy zwykle odczuwasz ból ręki lub nadgarstka w ciągu dnia?", ["Nie", "Łagodny", "Umiarkowany", "Silny", "Bardzo silny"]),
      mc("Jak często w ciągu dnia boli Cię ręka lub nadgarstek?", ["Nigdy", "1–2 razy dziennie", "3–5 razy dziennie", "Ponad 5 razy dziennie", "Stale"]),
      mc("Jak długo średnio trwa epizod bólu w ciągu dnia?", ["Nie mam bólu", "Krócej niż 10 minut", "10–60 minut", "Ponad 60 minut", "Stale przez cały dzień"]),
      mc("Czy masz drętwienie (utratę czucia) w ręce?", ["Nie", "Łagodne", "Umiarkowane", "Silne", "Bardzo silne"]),
      mc("Czy masz osłabienie ręki lub nadgarstka?", ["Nie", "Łagodne", "Umiarkowane", "Silne", "Bardzo silne"]),
      mc("Czy masz mrowienie w ręce?", ["Nie", "Łagodne", "Umiarkowane", "Silne", "Bardzo silne"]),
      mc("Jak silne jest drętwienie lub mrowienie w nocy?", ["Brak", "Łagodne", "Umiarkowane", "Silne", "Bardzo silne"]),
      mc("Jak często drętwienie lub mrowienie budziło Cię w nocy?", ["Nigdy", "Raz", "2–3 razy", "4–5 razy", "Ponad 5 razy"]),
      mc("Czy masz trudność z chwytaniem i używaniem małych przedmiotów (klucze, długopis)?", [
        "Bez trudności",
        "Niewielka",
        "Umiarkowana",
        "Duża",
        "Bardzo duża",
      ]),
    ],
  },
]

// Punkty opcji (indeks 0 = pierwsza opcja) — używane też w outcomes.ts.
export const POINTS = {
  kujala: [[5, 3, 0], [5, 3, 0], [5, 3, 2, 0], [10, 8, 5, 2, 0], [5, 4, 3, 2, 0], [10, 8, 6, 3, 0], [10, 7, 2, 0], [10, 8, 6, 4, 0], [10, 8, 6, 3, 0], [10, 8, 6, 4, 0], [10, 6, 4, 2, 0], [5, 3, 0], [5, 3, 0]],
  lysholm: [[5, 3, 0], [5, 2, 0], [15, 10, 6, 2, 0], [25, 20, 15, 10, 5, 0], [25, 20, 15, 10, 5, 0], [10, 6, 2, 0], [10, 6, 2, 0], [5, 4, 2, 0]],
  visapQ7: [10, 7, 4, 0],
  visapQ8: [30, 21, 20, 14, 14, 10, 10, 7, 7, 5, 4, 2, 0],
}
