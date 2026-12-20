"""Fazy protokołów — przegląd 20.12.2026.

Kryteria przejścia dla faz 1 i 2 (faza 3 = utrzymanie, bez przejścia dalej).
Zasady pisania:
  * 3–5 punktów, każdy sprawdzalny: liczba powtórzeń / czas / próg bólu NRS ≤ x/10.
  * Punkty z „ból … ≤ x/10” aplikacja sprawdza sama z ocen bólu po sesjach,
    resztę oznacza „do oceny w gabinecie”.
  * Progi bólu wg modelu monitorowania bólu (Silbernagel): podczas ćwiczeń ≤ 3–5/10
    przy tendinopatiach, ból wraca do normy w 24 h; w bólach kręgosłupa ≤ 2–3/10.
  * Bez słowa „kryteria” w treści zasad przed tą sekcją (parser bierze pierwsze wystąpienie).

Klucz: początek nazwy protokołu → {nr fazy: dict(name=..., crit=[...], rules=..., goals=..., desc=...)}
`rules`/`goals` podajemy tylko tam, gdzie obecny tekst jest do wymiany w całości.
"""

SPEC = {
    "Ból Przedni Biodra": {
        1: dict(name="Faza 1 — Redukcja bólu i mobilizacja", crit=[
            "Ból w pachwinie w spoczynku ≤ 2/10",
            "Mostek i clamshell bez bólu w pachwinie",
            "Spacer 30 minut z bólem ≤ 3/10",
            "Siedzenie 30 minut bez narastania bólu",
        ]),
        2: dict(name="Faza 2 — Wzmocnienie stabilizatorów biodra", crit=[
            "Copenhagen plank (krótka dźwignia) 3 × 20 s z bólem ≤ 3/10",
            "Przysiad do 90° bez bólu w pachwinie",
            "Stanie na jednej nodze 30 s z poziomą miednicą",
            "Bieg 20 minut bez nasilenia bólu następnego dnia",
        ]),
    },
    "Ból Przedni Kolana": {
        1: dict(crit=[
            "Ból spoczynkowy ≤ 2/10",
            "Mostek i clamshell bez bólu",
            "Wchodzenie po schodach z bólem ≤ 3/10",
        ]),
        2: dict(desc="4–7 tygodni. Ćwiczenia 4–5× w tygodniu.", crit=[
            "Mini przysiad 15 powtórzeń bez bólu i bez schodzenia kolana do środka",
            "Stanie na jednej nodze 30 s bez bólu",
            "Schody w górę i w dół bez bólu",
            "Bieg 20 minut bez bólu następnego dnia (jeśli biegasz)",
        ]),
        3: dict(desc="Program na stałe: 2 sesje w tygodniu, ok. 15–20 minut."),
    },
    "Cervicogenny Ból Głowy": {
        1: dict(name="Faza 1 — Redukcja bólu głowy i mobilizacja górnej szyi", crit=[
            "Bóle głowy rzadsze lub słabsze niż na starcie (dziennik bólu)",
            "Rotacja głowy w obie strony bez wywołania bólu głowy",
            "Chin tuck poprawny — bez napinania mięśni z przodu szyi",
        ]),
        2: dict(name="Faza 2 — Aktywacja głębokich zginaczy szyi i stabilizacja", crit=[
            "Liczba dni z bólem głowy mniejsza o co najmniej połowę (dziennik)",
            "CCF 10 × 10 s na poziomie 26 mmHg bez kompensacji (test w gabinecie)",
            "Godzina pracy przy komputerze bez wywołania bólu głowy",
            "Znasz swoje wyzwalacze i wiesz, jak reagować na początek bólu",
        ]),
    },
    "Cieśnia Nadgarstka": {
        1: dict(name="Faza 1 — Odciążenie i mobilizacja", crit=[
            "Mrowienie budzi w nocy rzadziej niż 2× w tygodniu",
            "Ślizgi nerwu i ścięgien bez nasilania drętwienia",
            "Ból przy codziennych czynnościach ≤ 2/10",
        ]),
        2: dict(name="Faza 2 — Wzmocnienie", crit=[
            "Brak drętwienia i mrowienia w nocy",
            "Siła chwytu zbliżona do drugiej ręki (test w gabinecie)",
            "Godzina pracy ręcznej lub przy klawiaturze bez objawów",
            "Stanowisko pracy poprawione ergonomicznie",
        ]),
    },
    "Discektomia": {
        1: dict(name="Faza 1 — Ochrona i wczesna mobilizacja (tyg. 0–4)"),
        2: dict(name="Faza 2 — Stabilizacja podstawowa", crit=[
            "Spacer 45 minut bez objawów w nodze",
            "Hip hinge z lekkim obciążeniem (plecak ok. 5 kg) bez bólu",
            "Plank boczny 30 s na stronę",
            "Ból nogi ≤ 1/10",
            "Zgoda chirurga na pełne obciążenia",
        ]),
    },
    "Dolny Skrzyżowany": {
        1: dict(name="Faza 1 — Świadomość i rozluźnienie", crit=[
            "Potrafisz ustawić neutralną miednicę w leżeniu i w staniu",
            "Napięcie mięśnia poprzecznego brzucha 10 s przy swobodnym oddechu",
            "Rozciąganie zginaczy biodra z podwinięciem miednicy bez dyskomfortu w lędźwiach",
        ]),
        2: dict(name="Faza 2 — Aktywacja słabych mięśni", crit=[
            "Mostek 3 × 12 z neutralną miednicą — praca w pośladkach, nie w lędźwiach",
            "Dead bug 3 × 10 bez odrywania lędźwi od podłoża",
            "Plank 45 s bez zapadania lędźwi",
            "Hip hinge z kijem — kij dotyka głowy, pleców i kości krzyżowej",
        ]),
    },
    "Endoproteza Biodra": {
        1: dict(name="Faza 1 — Szpital (0–3 dni)", crit=[
            "Samodzielne wstawanie z łóżka i chód z kulami lub balkonikiem",
            "Znasz i przestrzegasz zasad ostrożności: bez zgięcia biodra > 90°, krzyżowania nóg i skrętu stopy do środka",
            "Pompa stawu skokowego i napięcia mięśni wykonywane co godzinę",
        ]),
        2: dict(name="Faza 2 — Dom i wczesna rehabilitacja", crit=[
            "Chód bez kuli i bez utykania przez 20–30 minut",
            "Schody naprzemiennie, z poręczą",
            "Wstawanie z krzesła bez pomocy rąk",
            "Ból przy codziennych czynnościach ≤ 2/10",
            "Zgoda chirurga na zniesienie ograniczeń ruchu",
        ]),
    },
    "Endoproteza Kolana": {
        1: dict(name="Faza 1 — Szpital (0–3 dni)", crit=[
            "Wyprost kolana pełny lub brakuje do niego najwyżej 5°",
            "Zgięcie kolana co najmniej 70–80°",
            "Samodzielny chód z kulami lub balkonikiem",
            "Napięcie mięśnia czworogłowego (quad set) bez opóźnienia",
        ]),
        2: dict(name="Faza 2 — Dom i wczesna rehabilitacja", crit=[
            "Pełny wyprost kolana (0°)",
            "Zgięcie kolana co najmniej 115°",
            "Chód bez kuli i bez utykania przez 30 minut",
            "Schody naprzemiennie, z poręczą",
            "Ból przy chodzeniu ≤ 3/10",
        ]),
    },
    "Epikondyloza Boczna": {
        1: dict(name="Faza 1 — Redukcja bólu i izometria", crit=[
            "Izometria prostowników 5 × 45 s z bólem ≤ 3/10",
            "Chwyt (kubek, klamka) z bólem ≤ 3/10",
            "Ból następnego dnia nie większy niż przed ćwiczeniami",
        ]),
        2: dict(name="Faza 2 — Ćwiczenia ekscentryczno-koncentryczne",
            goals="Stymulacja przebudowy ścięgna obciążeniem ekscentryczno-koncentrycznym\nWzmocnienie prostowników nadgarstka\nStopniowa progresja obciążenia\nPowrót do pracy i sportu\nProfilaktyka nawrotu",
            rules="• Ból podczas ćwiczeń ekscentrycznych do 4/10 — akceptowalny\n• Ból następnego dnia > 5/10 → za duże obciążenie, zmniejsz ciężar\n• Izometria z fazy 1 zostaje jako rozgrzewka\n• Ciężar zwiększaj nie częściej niż co 2 tygodnie\n\nW DRUGIEJ POŁOWIE FAZY:\n• Rozgrzewka nadgarstka przed sportem — zawsze\n• Rozciąganie prostowników po każdym treningu\n• Sprzęt: właściwy rozmiar uchwytu rakiety, odpowiednie naciągnięcie strun\n• Ergonomia: mysz i klawiatura na właściwej wysokości\n• Poranny ból bocznej strony łokcia lub ból przy pierwszym chwycie rano = sygnał przeciążenia → wróć do izometrii na 3–5 dni",
            crit=[
            "Ćwiczenie ekscentryczne 3 × 15 z obciążeniem, ból ≤ 2/10",
            "Siła chwytu bez bólu zbliżona do drugiej ręki (test w gabinecie)",
            "Praca i sport bez nasilenia bólu następnego dnia",
        ]),
    },
    "Epikondyloza Przyśrodkowa": {
        1: dict(name="Faza 1 — Redukcja bólu i izometria zginaczy", crit=[
            "Izometria zginaczy 5 × 45 s z bólem ≤ 3/10",
            "Brak mrowienia w małym i serdecznym palcu",
            "Chwyt (kubek, torba) z bólem ≤ 3/10",
        ]),
        2: dict(name="Faza 2 — Ćwiczenia ekscentryczno-koncentryczne",
            goals="Stymulacja przebudowy ścięgna zginaczy\nWzmocnienie zginaczy nadgarstka i mięśnia nawrotnego\nStopniowa progresja obciążenia\nPowrót do pracy i sportu\nKorekta techniki ruchu jako profilaktyka",
            rules="• Ból podczas ćwiczeń ekscentrycznych do 4/10 — akceptowalny\n• Ból następnego dnia > 5/10 → za duże obciążenie, zmniejsz ciężar\n• Izometria z fazy 1 zostaje jako rozgrzewka\n• Ciężar zwiększaj nie częściej niż co 2 tygodnie\n\nW DRUGIEJ POŁOWIE FAZY:\n• Rozgrzewka nadgarstka przed sportem — zawsze\n• Rozciąganie zginaczy nadgarstka po każdym treningu\n• Technika: zamach golfowy, rzut, chwyt narzędzi — skonsultuj z trenerem\n• Poranny ból przyśrodkowej strony łokcia = sygnał przeciążenia → wróć do izometrii na 3–5 dni\n• Mrowienie w małym palcu → napisz do fizjoterapeuty",
            crit=[
            "Ćwiczenia ekscentryczne zginaczy i nawracania 3 × 15, ból ≤ 2/10",
            "Siła chwytu zbliżona do drugiej ręki (test w gabinecie)",
            "Rzut, zamach lub praca narzędziami bez bólu następnego dnia",
        ]),
    },
    "Fasciitis Plantaris": {
        2: dict(crit=[
            "Ekscentryczne opuszczanie pięty 3 × 15 z bólem ≤ 3/10",
            "Spacer 30 minut bez bólu pięty",
            "Short foot opanowany w staniu",
            "Pierwsze kroki rano z bólem ≤ 2/10",
        ]),
    },
    "Gonartroza": {
        1: dict(crit=[
            "Ból spoczynkowy ≤ 3/10",
            "Spacer 20 minut z bólem ≤ 4/10",
            "Mostek bez bólu",
        ]),
        2: dict(crit=[
            "Mini przysiad 3 × 12 z bólem ≤ 3/10",
            "Spacer 30 minut z bólem ≤ 3/10",
            "Wstawanie z krzesła 10× bez pomocy rąk",
        ]),
    },
    "Górny Skrzyżowany": {
        1: dict(name="Faza 1 — Świadomość i rozluźnienie", crit=[
            "Chin tuck poprawny — bez napinania mięśni z przodu szyi",
            "Rozciąganie mięśni piersiowych bez mrowienia w rękach",
            "Potrafisz samodzielnie skorygować postawę przy biurku",
        ]),
        2: dict(name="Faza 2 — Aktywacja słabych mięśni", crit=[
            "Wall angels 10 powtórzeń z głową i plecami przy ścianie",
            "Y-T-W 3 × 10 z łopatkami ściągniętymi w dół",
            "Wiosłowanie z gumą 3 × 15 bez unoszenia barków",
            "Godzina pracy przy komputerze z bólem szyi ≤ 2/10",
        ]),
    },
    "Impingement": {
        1: dict(name="Faza 1 — Redukcja bólu i odciążenie", crit=[
            "Ból nocny rzadko lub wcale",
            "Unoszenie ramienia w bok do 90° z bólem ≤ 3/10",
            "Rotacja zewnętrzna z gumą (łokieć przy tułowiu) bez bólu",
        ]),
        2: dict(name="Faza 2 — Stabilizacja łopatki i aktywacja stożka", crit=[
            "Pełny zakres uniesienia ramienia z bólem ≤ 2/10",
            "Rotacja zewnętrzna z gumą 3 × 15 bez bólu",
            "Wyciskanie lekkiego ciężaru nad głowę bez bólu",
            "Łopatka stabilna przy opuszczaniu ramienia (nie odstaje)",
        ]),
    },
    "Koksartroza": {
        1: dict(name="Faza 1 — Redukcja bólu i aktywacja", crit=[
            "Ból spoczynkowy ≤ 3/10",
            "Spacer 20 minut z bólem ≤ 4/10",
            "Mostek i clamshell z bólem ≤ 3/10",
        ]),
        2: dict(name="Faza 2 — Wzmocnienie i stabilizacja", crit=[
            "Wstawanie z krzesła 10× bez pomocy rąk",
            "Spacer 30 minut z bólem ≤ 3/10",
            "Stanie na jednej nodze 20 s",
            "Schody z bólem ≤ 3/10",
        ]),
    },
    "Koślawe Kolana — Dorosły": {
        1: dict(name="Faza 1 — Świadomość i aktywacja",
            rules="• Kolano nad środkiem stopy w każdym ćwiczeniu\n• Ćwicz przed lustrem — obserwuj, czy kolano nie ucieka do środka\n• Jakość ważniejsza niż liczba powtórzeń",
            crit=[
            "Kolano nad środkiem stopy w przysiadzie przed lustrem",
            "Short foot w siadzie i w staniu",
            "Clamshell 3 × 15 z wyraźną pracą pośladka",
        ]),
        2: dict(name="Faza 2 — Wzmocnienie funkcjonalne", crit=[
            "Przysiad jednonóż do 45° bez schodzenia kolana do środka (5 powtórzeń)",
            "Stanie na jednej nodze 30 s z kolanem nad stopą",
            "Wejście na stopień 20 cm bez koślawienia kolana",
        ]),
    },
    "Koślawe Kolana — Dziecko": {
        1: dict(name="Faza 1 — Świadomość i zabawa", crit=[
            "Dziecko pokazuje „kolano nad stopą” w przysiadzie",
            "Ćwiczy co najmniej 4 dni w tygodniu",
            "Skoki żaby z lądowaniem na szeroko ustawionych kolanach",
        ]),
        2: dict(name="Faza 2 — Wzmocnienie i propriocepcja",
            rules="• Do 15–20 minut dziennie, w formie zabawy\n• Chwal za jakość, nie za liczbę powtórzeń\n\nW DRUGIEJ POŁOWIE FAZY:\n• Boso na trawie i piasku jak najczęściej\n• Aktywne sporty — bieganie, pływanie, rower\n• Korekta kolan przy siedzeniu — nie „składaj” nóg do środka",
            crit=[
            "Stanie na jednej nodze 20 s z kolanem nad stopą",
            "Lądowanie po skoku obunóż bez schodzenia kolan do środka",
            "Ćwiczy bez przypominania 4× w tygodniu",
        ]),
    },
    "Kręgozmyk": {
        1: dict(name="Faza 1 — Edukacja i aktywacja stabilizacji (tyg. 0–4)"),
        2: dict(name="Faza 2 — Stabilizacja podstawowa", crit=[
            "Bird-dog 10 × 10 s bez ruchu kręgosłupa",
            "Plank boczny 30 s na stronę",
            "Mostek jednonóż bez bólu lędźwi",
            "Ból przy codziennych czynnościach ≤ 2/10",
        ]),
    },
    "Niestabilność Stawu Skokowego": {
        2: dict(crit=[
            "Stanie na jednej nodze 30 s na niestabilnym podłożu",
            "Ewersja z gumą 3 × 15 bez bólu",
            "Skoki jednonóż 10× bez bólu i bez lęku",
            "Bieg ze zmianami kierunku bez bólu (jeśli uprawiasz sport)",
        ]),
    },
    "Płaskostopie Dziecięce": {
        2: dict(crit=[
            "„Mała stopa” w staniu bez pomocy",
            "Chodzenie na palcach 45 s bez utraty równowagi",
            "Stanie na jednej nodze 15 s",
            "Ćwiczy 4× w tygodniu bez przypominania",
        ]),
    },
    "Płaskostopie Nabyte": {
        2: dict(crit=[
            "Short foot w staniu — płynnie, bez dużego wysiłku",
            "Wspięcie na palce jednonóż 3 × 12 bez bólu",
            "Spacer 45 minut z bólem stopy ≤ 2/10",
        ]),
    },
    "Niestabilność Barku": {
        1: dict(name="Faza 1 — Ochrona i aktywacja", crit=[
            "Ból spoczynkowy ≤ 2/10",
            "Izometria rotatorów 5 × 10 s bez bólu",
            "Uniesienie ramienia w przód do 90° bez bólu i bez lęku",
        ]),
        2: dict(name="Faza 2 — Stabilizacja dynamiczna", crit=[
            "Rotacja zewnętrzna i wewnętrzna z gumą 3 × 15 bez bólu",
            "Pompka przy ścianie lub na kolanach 10 powtórzeń bez uczucia „wypadania”",
            "Brak epizodów niestabilności w codziennych czynnościach",
            "Zakres ruchu zgodny z zaleceniem fizjoterapeuty (ocena w gabinecie)",
        ]),
    },
    "Nieswoiste Bóle Kręgosłupa Lędźwiowego": {
        1: dict(name="Faza 1 — Uspokojenie układu nerwowego", crit=[
            "Ból spoczynkowy ≤ 3/10",
            "Spacer 20 minut bez nasilenia bólu",
            "Koci grzbiet i kolana do klatki w komfortowym, pełnym zakresie",
        ]),
        2: dict(name="Faza 2 — Stabilizacja głęboka", crit=[
            "Bird-dog 10 powtórzeń × 8 s na stronę bez bólu",
            "Plank boczny (na kolanach lub pełny) 30 s na stronę",
            "Hip hinge z kijem wykonany poprawnie",
            "Ból przy codziennych czynnościach ≤ 2/10",
        ]),
    },
    "Nieswoiste Bóle Szyi": {
        1: dict(name="Faza 1 — Redukcja bólu i mobilizacja", crit=[
            "Ból szyi w spoczynku ≤ 3/10",
            "Skręt głowy w obie strony z bólem ≤ 3/10",
            "Chin tuck poprawny — bez napinania mięśni z przodu szyi",
        ]),
        2: dict(name="Faza 2 — Aktywacja głębokich zginaczy szyi", crit=[
            "CCF 10 × 10 s na poziomie 26 mmHg bez kompensacji (test w gabinecie)",
            "Godzina pracy przy komputerze z bólem ≤ 2/10",
            "Wiosłowanie z gumą 3 × 15 bez bólu szyi",
        ]),
    },
    "Radikulopatia Szyjna": {
        1: dict(name="Faza 1 — Centralizacja i odciążenie korzenia", crit=[
            "Mrowienie lub ból cofa się z ręki w stronę szyi (centralizacja)",
            "Ból ręki ≤ 3/10",
            "Retrakcja szyi bez nasilania objawów w ręce",
        ]),
        2: dict(name="Faza 2 — Neurodynamika i stabilizacja", crit=[
            "Objawy poniżej łokcia rzadko albo wcale",
            "Ślizgi nerwowe w pełnym zakresie bez mrowienia",
            "Siła ręki porównywalna z drugą stroną (test w gabinecie)",
            "Godzina pracy przy komputerze bez objawów w ręce",
        ]),
    },
    "Rwa Kulszowa": {
        1: dict(name="Faza 1 — Centralizacja bólu", crit=[
            "Ból nogi wyraźnie mniejszy lub cofnął się do pośladka i pleców",
            "Ból nogi ≤ 3/10",
            "Spacer 15–20 minut bez nasilenia objawów w nodze",
        ]),
        2: dict(name="Faza 2 — Neurodynamika i stabilizacja", crit=[
            "Brak bólu poniżej kolana",
            "Ślizgi nerwu kulszowego w pełnym zakresie bez objawów",
            "Bird-dog i plank boczny 30 s bez bólu nogi",
            "Siedzenie 45 minut bez objawów w nodze",
        ]),
    },
    "Skolioza": {
        1: dict(name="Faza 1 — Nauka elongacji i oddechu", crit=[
            "Auto-elongacja w staniu i w siedzeniu bez podpowiedzi",
            "Oddech rotacyjny w kierunku ustalonym z fizjoterapeutą (ocena w gabinecie)",
            "Napięcie mięśnia poprzecznego brzucha utrzymane przy oddechu",
        ]),
        2: dict(name="Faza 2 — Stabilizacja w korekcji", crit=[
            "Plank boczny asymetryczny 30 s z utrzymaną elongacją",
            "Bird-dog 10 powtórzeń bez utraty korekcji",
            "Przysiad i hip hinge z elongacją",
            "Pomiar kontrolny (skoliometr lub RTG) wg zaleceń lekarza",
        ]),
    },
    "Shin Splints": {
        1: dict(name="Faza 1 — Odciążenie"),
        2: dict(name="Faza 2 — Wzmocnienie i kontrola pronacji"),
    },
    "Tendinopatia Achillesa": {
        1: dict(crit=[
            "Ból poranny ≤ 4/10",
            "Spacer 20 minut bez nasilenia bólu",
            "Rozciąganie łydki z bólem ścięgna ≤ 3/10",
        ]),
        2: dict(crit=[
            "Ekscentryczne opuszczanie pięty 3 × 15 z bólem ≤ 3/10",
            "Wspięcie na palce jednonóż 15 powtórzeń",
            "Spacer 30 minut bez bólu ścięgna",
            "Ból poranny nie rośnie z tygodnia na tydzień",
        ]),
    },
    "Tendinopatia de Quervain": {
        1: dict(name="Faza 1 — Odciążenie i mobilizacja kciuka", crit=[
            "Ból w spoczynku ≤ 2/10",
            "Izometryczne odwodzenie kciuka 5 × 30 s z bólem ≤ 3/10",
            "Rozciąganie Finkelsteina z bólem ≤ 4/10",
        ]),
        2: dict(name="Faza 2 — Wzmocnienie ekscentryczne", crit=[
            "Test Finkelsteina z bólem ≤ 2/10",
            "Pełne odwodzenie kciuka bez bólu",
            "Codzienne czynności (noszenie dziecka, otwieranie słoika) z bólem ≤ 2/10",
        ]),
    },
    "Tendinopatia Pośladkowa": {
        1: dict(name="Faza 1 — Edukacja i redukcja kompresji", crit=[
            "Sen bez budzenia się z bólu biodra",
            "Izometria odwodzicieli 5 × 45 s z bólem ≤ 3/10",
            "Spacer 20 minut z bólem ≤ 3/10",
        ]),
        2: dict(name="Faza 2 — Wzmocnienie pośladków", crit=[
            "Mostek jednonóż 3 × 10 z bólem ≤ 2/10",
            "Stanie na jednej nodze 30 s z poziomą miednicą",
            "Spacer 45 minut bez nasilenia bólu następnego dnia",
            "Schody bez bólu",
        ]),
    },
    "Tendinopatia Rzepki": {
        2: dict(crit=[
            "Ekscentryczny przysiad jednonóż 3 × 15 z bólem ≤ 3/10",
            "Ból przy codziennych czynnościach ≤ 2/10",
            "Schody bez bólu",
            "Ból po treningu wraca do normy w ciągu 24 h",
        ]),
    },
    "Zamrożony Bark": {
        1: dict(name="Faza 1 — Zamrażanie (freezing)", crit=[
            "Większość nocy przespana bez budzenia z bólu",
            "Ból spoczynkowy ≤ 3/10",
            "Ćwiczenia zakresu z bólem ≤ 3/10, ból mija w 30 minut",
        ]),
        2: dict(name="Faza 2 — Zamrożenie i odmrażanie", crit=[
            "Zakres ruchu zbliżony do zdrowej strony (ocena w gabinecie)",
            "Rotacja zewnętrzna z gumą bez bólu",
            "Sięganie ręką nad głowę i za plecy w codziennych czynnościach",
        ]),
    },
}
