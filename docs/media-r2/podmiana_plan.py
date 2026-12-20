"""Podmiana Physitrack → własne nagrania (Fizjofy) w szablonach i ścieżkach — 20.12.2026.

Decyzje kliniczne (prefiksy id ćwiczeń / szablonów z bazy). Używa ich podmiana.mjs.
Zasady:
  * SWAP (w migrate-media.mjs + SWAP_EXTRA): to samo ćwiczenie, nowej pętli nie było w bazie →
    ten sam wiersz dostaje Twoją pętlę, głos i opis. Widzą to od razu wszyscy, także aktywni pacjenci.
  * REPOINT: odpowiednik jest już w bibliotece jako osobne ćwiczenie → w SZABLONACH podmieniamy
    pozycję na Twoje. Programy pacjentów, którzy teraz ćwiczą, zostają bez zmian (dostaną nowe
    przy następnej fazie / nowym programie).
  * ADD: Twoje nieużywane ćwiczenie dokładamy do szablonu, gdzie pasuje klinicznie (max 1–3,
    bez rozdmuchiwania szablonów powyżej ~9 pozycji).
  * KEEP: brak sensownego odpowiednika — zostaje Physitrack, lista „do nagrania / do zastanowienia”.
"""

# To samo ćwiczenie, pętla z Fizjofy, której nie było w bazie (uzupełnienie listy z migracja.json)
SWAP_EXTRA = {
    "d22cd063": "single-leg-bridges",  # Mostek jednonóż
}

# X (Physitrack / GIF Physitracka / YouTube / Vimeo) → Y (Twoje ćwiczenie z biblioteki), w całych szablonach
REPOINT = {
    # Bark
    "b7285d9f": "b80cf5",  # Ustawienie łopatki shrug+retraction → Retrakcje łopatki z gumą
    "862e1e5b": "e77ede",  # ER z gumą, łokieć przy tułowiu → Rotacje z łokciem przy tułowiu
    "a32b1b0d": "cfce9d",  # Push-up plus → Pompka łopatkowa
    "d869d7da": "c11f45",  # Doorway stretch → Rozciąganie piersiowego większego
    "07daf83a": "45e8cf",  # Rozciąganie ER barku → Ślizgi łokciem po ścianie (rozciąganie w rotacji zewn.)
    # Biodro
    "9e3192c6": "c6db57",  # Clamshell z gumą → Clamshell (Twój)
    "2dda727b": "c6db57",  # Clamshell → Clamshell (Twój)
    "aa780098": "1ce898",  # Odwodzenie w leżeniu bokiem → Odwodzenie z rotacją w leżeniu bokiem
    "04eb86ae": "32f717",  # RDL jednonóż → Martwy ciąg jednonóż
    "b6763488": "af3e00",  # Rozciąganie kulszowo-goleniowych → z gumą
    "3ba1a02f": "4f1fb9",  # Glute set → Napięcia pośladków w leżeniu
    "0b10e042": "b2daf2",  # Adductor squeeze → Izometria przywodzicieli z piłką (Twoje nagranie)
    "7d6e75f4": "8537fc",  # Lateral Band Walk (Vimeo — znika 6.01) → Chód bokiem z gumą
    "85b98246": "791d1b",  # Hip Hinge → HBC RDL (kij na plecach)
    "d9ff18": "4038a522",  # Hip flexor stretch pogłębiony → Rozciąganie zginaczy biodra (po SWAP: Twoje)
    "7f2195": "4038a522",  # j.w.
    "ada1d6d2": "d22cd063",  # Most jednonożny → Mostek jednonóż (po SWAP: Twoje)
    # Kolano / łydka
    "72958898": "1b1a80",  # TKE z gumą → Wyprost kolana w staniu z gumą
    "31802108": "c1077e",  # Wall sit → Przysiad izometryczny przy ścianie
    "4877c6fa": "c1077e",  # Wall squat z gumą → j.w. (Twój ma gumę na kolanach)
    "2347bdd5": "7861d2",  # Rozciąganie pasma IT → Rozciąganie pośladka średniego i TFL
    "a17e9ffe": "39f687",  # Rozciąganie łydki (gastrocnemius) → Rozciąganie brzuchatego o ścianę
    "88dac39c": "39f687",  # j.w.
    "9658db33": "2b5962",  # Soleus → Rozciąganie płaszczkowatego
    # Lędźwiowy
    "7ffbb4c9": "c92448",  # Plank → Plank (Twój)
    "c7313ed5": "1255c9",  # Child pose → Pozycja dziecka
    "90b4cc": "1255c9",    # Rozciąganie prostownika (child pose) → Pozycja dziecka
    "e1319240": "66e47e",  # McKenzie press-up → Up dog / press up
    "c12b062f": "8a717d",  # McKenzie extension in standing → Wyprost odcinka lędźwiowego (wariant w staniu)
    "22eedec6": "ce8776",  # Supine twist → Skręt z nogą w leżeniu
    "5e939704": "9b56a7",  # Lateral spine stretch → Rozciąganie QL w staniu
    "225317": "c7925b",    # PPT leżenie → Podwójne tilty
    "2f126a": "c7925b",    # PPT nauka → Podwójne tilty
    # Piersiowy
    "c0959b54": "e5c805",  # Thoracic extension mobilisation → Wyprost odcinka piersiowego
    "da95c1d3": "f3d223",  # Seated thoracic rotation → Rotacje górnej części tułowia
    # Szyjny / oddech
    "3e937a88": "67939d",  # Ćwiczenia oddechowe przeponowe → Oddech przeponowo-piersiowy
    "4771f661": "5e09b5",  # Suboccipital release → Rozciąganie podpotylicznych
    "1b2a846f": "3c52f0",  # Mobilizacja rotacyjna szyi → Head Pivot
    "bb7155be": "6f4c3f",  # Izometria prostowników szyi → Izometryczne wyprosty szyi na podłożu
    "1cd92154": "fb96b8",  # Retrakcja w leżeniu → Retrakcje w leżeniu (Twoje)
    "e7f85ea6": "fb96b8",  # Chin tuck → Retrakcje w leżeniu
    "46a657e9": "e292d0",  # Chin tuck isometric → Cofanie brody z oporem
    "7235f596": "d307e1",  # Izometria szyjna boczna → Izometryczne skłony boczne głowy
    "9fe545ae": "d307e1",  # j.w.
    "21529f24": "8f33e7",  # Rotacja szyjna z oporem → Rotacje głowy z oporem
    "e9b0a385": "180ff8",  # Górny trapez + dźwigacz → Rozciąganie dźwigacza łopatki
    # Stopa
    "8282621a": "e55b4c",  # Masaż rozcięgna piłką → Rolowanie stopy
    "557fc3": "e55b4c",    # Rolling piłką golfową → Rolowanie stopy
    "b7e01c9c": "1af054",  # Toe spreading → Rozstawianie palców przez obrót stopy
    "166310": "1af054",    # Toe splay → j.w.
    "596592c3": "ce1031",  # Wzmocnienie piszczelowego przedniego → Naprzemienne napięcia stóp z gumą
    "15ebdbc1": "f47b81",  # Alfabet stopą → Krążenia kostki CARS
    "b17b5528": "f47b81",  # ABC stopą → j.w.
}

# Tylko w wybranych szablonach: hiperlordoza / dolny skrzyżowany / kręgozmyk → wersja zgięciowa (Twoja metoda)
REPOINT_IN = [
    (["3d3a2d", "1a1579", "8f5e37", "151b14", "6b0909"], "20d094a9", "cf8d3c"),  # Bird-Dog → Ptak-pies w zgięciu
]

# Dokładamy Twoje nieużywane ćwiczenia tam, gdzie pasują
ADD = {
    # Szyja
    "fc1ad4": ["f11da1"],            # CGH F1 + Roll and unroll w leżeniu
    "333751": ["3869a0"],            # CGH F2 + Retrakcje brody w klęku podpartym
    "b459d7": ["8f33e7"],            # CGH F3 + Rotacje głowy z oporem
    "33a936": ["f11da1"],            # Szyja F1 + Roll and unroll
    "74389e": ["8f33e7"],            # Szyja F2 + Rotacje głowy z oporem
    "221741": ["1357d1"],            # Szyja F3 + Skłony boczne głowy z gumą
    "6d266d": ["8f33e7", "3869a0"],  # Szyja F4
    "8a079c": ["830258", "d59f20"],  # Szyja ogólne + pochyłe, MOS
    "4bd411": ["fb96b8"],            # Radikulopatia szyjna F2 + Retrakcje w leżeniu
    "cc7549": ["3869a0"],            # Radikulopatia szyjna F3
    "e44bfd": ["4297e3"],            # Górny skrzyżowany F1 + Rozciąganie piersiowego mniejszego
    "c53e7b": ["4dc6c8"],            # Górny skrzyżowany F3 + Reverse fly w klęku
    # Piersiowy
    "1926c7": ["ae0763", "1656d7", "b58dfd"],  # Piersiowy: Open book, Windmill, Reach-through
    # Bark
    "a325a1": ["4297e3", "f9ee99"],  # Impingement F1 + piersiowy mniejszy, Scap scoop
    "7c777a": ["cfce9d"],            # Impingement F3 + Pompka łopatkowa
    "d73f56": ["cfce9d"],            # Niestabilność F3 + Pompka łopatkowa
    "09c95e": ["f9ee99"],            # Stożek F1 + Scap scoop
    "d43aa5": ["4dc6c8", "e80703"],  # Stożek F3 + Reverse fly, Protrakcje z gumą
    "2386bb": ["45e8cf"],            # Zamrożony bark F3 + Ślizgi łokciem po ścianie
    # Lędźwiowy
    "5583dd": ["04cf44"],            # Discektomia F3 + Plank z unoszeniem ręki i nogi
    "b5e9e4": ["0fa19b"],            # Dolny skrzyżowany F1 + Podwójne zgięcie
    "dcbf56": ["cf8d3c"],            # Dolny skrzyżowany F3 + Ptak-pies w zgięciu
    "453f44": ["0fa19b"],            # Hiperlordoza F1 + Podwójne zgięcie
    "ae8b86": ["6af202"],            # NLBP F1 + Kolana do klatki — ulga
    "eac1f4": ["04cf44"],            # NLBP F3
    "77b0b2": ["643605"],            # NLBP F4 + Mountain climbers z oporem
    "b148b9": ["04cf44"],            # Rwa F3
    "e5c71d": ["04cf44"],            # Przepuklina F3
    "a91838": ["0fa19b", "6af202"],  # Kręgozmyk F1 + Podwójne zgięcie, Kolana do klatki
    # Biodro
    "1031d3": ["689a9e"],            # Biodro ogólne + Monster walks
    "f3d10d": ["4ebdd3"],            # FAI F1 + Rotacje bioder w staniu
    "26ac4b": ["438b5f"],            # FAI F2 + Hip hikes
    "8e7322": ["9710d5"],            # FAI F3 + Kickbacki z rotacją
    "eb25b3": ["4f1fb9"],            # GTPS F1 + Napięcia pośladków
    "100def": ["438b5f"],            # GTPS F2 + Hip hikes
    "4cbbea": ["689a9e"],            # GTPS F3 + Monster walks
    "d2d4aa": ["4f1fb9"],            # Koksartroza F1 + Napięcia pośladków
    "e5fa76": ["438b5f"],            # Koksartroza F3 + Hip hikes
    "60f965": ["438b5f"],            # TEP F3 + Hip hikes
    "9f657c": ["689a9e"],            # TEP F4 + Monster walks
    # Kolano
    "871317": ["1b1a80"],            # Gonartroza F1 + Wyprost kolana w staniu z gumą
    "eba597": ["8ee19d"],            # Gonartroza F3 + Wykrok z asekuracją ściany
    "6ec33c": ["59a69b"],            # PFP F1 + Rolowanie czworogłowego
    "bed513": ["ba7a82"],            # PFP F3 + Przysiad twarzą do ściany
    "cc48a1": ["1b1a80"],            # Łąkotka F1 + Wyprost kolana w staniu z gumą
    "f64002": ["203320"],            # Łąkotka F2 + Przysiad z asekuracją gumy
    "4972ac": ["0e55b4"],            # Łąkotka F3 + Wykrok ze skrętem
    "d054de": ["59a69b"],            # Tendinopatia rzepki F1 + Rolowanie czworogłowego
    "b71bae": ["1b1a80"],            # Tendinopatia rzepki F2
    "530318": ["61ffd1"],            # Tendinopatia rzepki F3 + Sissy squat
    "a6181d": ["0e55b4"],            # ACL zachowawczo F4 + Wykrok ze skrętem
    "d8ed54": ["0e55b4"],            # ACL rekonstrukcja F5
    "5688c9": ["203320"],            # TKA F3 + Przysiad z asekuracją gumy
    "bf945e": ["1b1a80"],            # TKA F4
    # Stopa
    "edc5c2": ["00626f"],            # Rozcięgno F1 + Rolowanie łydki i Achillesa
    "a6c4ec": ["a5b970"],            # Rozcięgno F3 + Plank dużego palucha
    "86ecde": ["00626f"],            # Achilles F1 + Rolowanie łydki
    "a17dfb": ["92516e"],            # Shin splints F1 + Rolowanie piszczelowego i strzałkowych
    "5f2c33": ["3ca064"],            # Kostka F2 + Inwersja/ewersja z uniesionymi palcami
    "ffdd0e": ["78f14b", "a5b970"],  # Płaskostopie F1 + Pseudo-łuk, Plank dużego palucha
    "ff0208": ["ddb236"],            # Płaskostopie F2 + Napięcie łuku z oporem kciuka
    "f94a29": ["a5b970"],            # Płaskostopie F3
    "0e877f": ["1af054"],            # Płaskostopie dzieci F1 + Rozstawianie palców
    # Siłownia (rozszerzenie)
    "1831f8": ["4eff58"],            # Bark + Ściąganie drążka z gumą
    "4a3d34": ["71e1b2", "02dc5e"],  # Kolano i biodro + Przysiad przedni, Sumo
    "05a8fa": ["48491e"],            # Kręgosłup + Plank z rotacją
}

# Do zastanowienia — zostają na Physitracku, bo Twoje nagranie to inny ruch albo go brak
KEEP_NOTES = {
    "20d094a9": "Bird-Dog klasyczny (McGill) — Twoje wersje są celowo w zgięciu / wyproście; podmieniony tylko w hiperlordozie i kręgozmyku",
    "5c9911c4": "McGill Curl-up — Twój Curl up to inny ruch (prowadzenie mostkiem)",
    "415cf07c": "Cat-Cow — w Fizjofy jest tylko wersja na łokciach, bez pętli",
    "20b3c690": "Short Foot — Pseudo-łuk zwija palce, short foot celowo nie; dołożony obok w płaskostopiu",
    "24ed846b": "Aktywacja TrA — brak nagrania",
    "3e379c61": "CCF (Jull) — specyficzny test/ćwiczenie, brak nagrania",
    "d1e4da26": "Wahadło Codmana — po operacji/zamrożony bark, brak nagrania",
    "86448211": "Wspięcie na palce jednonóż — Twoje nagranie jest obunóż",
    "070069f6": "Single leg Balance — VIMEO, znika 6.01! Brak odpowiednika",
}

# Wyjątki od REPOINT: w tych szablonach zostaje stare ćwiczenie
REPOINT_EXCEPT = {
    # Twój plank = podwinięta miednica, zaokrąglone plecy — nie w skoliozie (Schroth: wydłużenie osiowe)
    "7ffbb4c9": ["fd9f39", "a063c9", "8da2e5", "09714d", "8291a0", "83ac3b", "7cb08e"],
}
