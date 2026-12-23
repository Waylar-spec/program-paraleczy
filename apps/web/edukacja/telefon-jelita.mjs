// Poradnik „zdrowe jelita”. Każda liczba sprawdzona w źródle: zrodla/jelita.md (23.12.2026).
// 12 tygodni pochodzi ze starej ulotki. To plan zmian w jedzeniu, a nie tygodnie protokołu z bazy, dlatego `kroki`, nie `os`.
export default {
  slug: "jelita",
  tytul: "Spokojne jelita",
  wstep: "12 tygodni małych kroków. Bez głodówek i bez listy zakazów.",
  strony: [
    [
      { h: "W skrócie" },
      { kroki: [["Jelita i mózg rozmawiają", "Stres działa na brzuch, a brzuch na samopoczucie. Na tę rozmowę masz wpływ."], ["Małe kroki wystarczą", "Regularne posiłki, błonnik dokładany powoli i ruch."], ["Dokładaj, zanim odejmiesz", "Różnorodne jedzenie to cel. Diety z wykluczaniem zostaw na później i na rozmowę z dietetykiem."]] },
    ],
    [
      { h: "Wrażliwy brzuch to częsta sprawa" },
      { liczba: "40%", opis: "osób w ankiecie internetowej miało objawy zaburzeń na linii jelita i mózg." },
      { p: "Tak wyszło w dużym badaniu w wielu krajach świata. To na przykład zaparcia, wzdęcia, niestrawność czy zespół jelita drażliwego, w skrócie **IBS**." },
      { p: "W takich zaburzeniach jelita są bardziej czułe, a sygnały między brzuchem a mózgiem głośniejsze. To realne objawy, a nie wymysł." },
      { wniosek: "Czułość można zmieniać. Pomagają jedzenie, ruch, sen i mniej stresu." },
    ],
    [
      { h: "Jedzenie po śródziemnomorsku może pomóc" },
      { p: "139 osób z IBS przez 6 tygodni jadło po śródziemnomorsku albo według tradycyjnych porad dla IBS." },
      { slupki: "Ile osób na 100 poczuło wyraźną poprawę", max: 100, dane: [["Styl śródziemnomorski", 62, "62"], ["Tradycyjne porady", 42, "42"]] },
      { p: "Styl śródziemnomorski to warzywa, owoce, kasze, strączki, ryby, orzechy i oliwa. Po polsku: krupnik, śledź, surówka i olej rzepakowy też pasują." },
      { wniosek: "Dieta nie musi być skomplikowana, żeby brzuch to docenił." },
    ],
    [
      { h: "Ruch uspokaja też jelita" },
      { p: "102 osoby z IBS podzielono losowo. Jedna grupa ruszała się więcej z pomocą fizjoterapeuty, druga żyła jak dotąd. Badanie ukończyło 75 osób." },
      { slupki: "O ile punktów zmalały objawy IBS (skala 0–500)", max: 60, dane: [["Więcej ruchu", 51, "51"], ["Bez zmian", 5, "5"]] },
      { p: "Polskie wytyczne też sugerują umiarkowany ruch, na przykład jogę." },
      { wniosek: "Marsz i Twoje ćwiczenia z aplikacji liczą się podwójnie." },
    ],
    [
      { h: "Zaparcia? Spróbuj zwykłego owocu" },
      { liczba: "1,7", opis: "o tyle pełnych wypróżnień w tygodniu przybyło osobom z zaparciami, które jadły 2 zielone kiwi dziennie." },
      { p: "Badanie trwało 4 tygodnie w każdej części, a kiwi porównano z błonnikiem z babki płesznik. U osób z zaparciami kiwi wypadło trochę lepiej. Badanie prowadzono z udziałem producenta kiwi." },
      { p: "Brytyjskie wytyczne wymieniają też **żytni chleb**, choć przy wrażliwym brzuchu może dawać gazy. Pomocne bywają również **suszone śliwki**." },
      { wniosek: "Zacznij od jednego produktu. Dodaj wodę, marsz i stałą porę na toaletę." },
    ],
    [
      { h: "Błonnik i kiszonki: powoli" },
      { p: "Światowa Organizacja Zdrowia zaleca dorosłym co najmniej **25 g błonnika** i **400 g warzyw i owoców** dziennie. Dochodź do tego stopniowo, bo nagły skok daje wzdęcia." },
      { lista: ["**Przy wrażliwym brzuchu** zacznij od błonnika rozpuszczalnego: płatki owsiane, siemię lniane, gotowana marchew. Zalecają go polskie wytyczne.", "**Otręby** mogą nasilać objawy IBS. Nie są potrzebne.", "**Kefir, jogurt, kiszonki:** w małym badaniu zdrowych osób taka dieta zwiększyła różnorodność bakterii i obniżyła część wskaźników zapalenia."] },
      { p: "Kapusta, cebula i fasola dają gazy? Jedz mniejsze porcje i częściej gotowane. Nie musisz z nich rezygnować na zawsze." },
    ],
    [
      { h: "Zanim coś odstawisz" },
      { lista: ["**Gluten:** najpierw badania w kierunku celiakii, a dopiero potem dieta. Bez glutenu wynik może wyjść fałszywie dobry.", "**Testy z krwi na „nietolerancje”:** polskie wytyczne nie zalecają układania diety na podstawie przeciwciał przeciw pokarmom.", "**Dieta low FODMAP:** może pomóc przy IBS, ale jest czasowa. Rób ją z dietetykiem."] },
      { p: "Podejrzewasz jeden produkt? Odstaw tylko jego na 2–3 tygodnie, a potem wróć do niego i sprawdź, co się dzieje." },
      { h: "Kto najpierw pyta lekarza" },
      { lista: ["masz **chorobę jelit**, np. Crohna, wrzodziejące zapalenie lub celiakię, albo operację brzucha za sobą", "masz **cukrzycę i bierzesz leki** albo chorobę **nerek lub serca** (także zanim zaczniesz więcej pić)", "bierzesz **lek przeciwkrzepliwy** lub inne stałe leki", "jesteś **w ciąży**", "masz za sobą **zaburzenia odżywiania**: plan jedzenia ustal ze specjalistą i pomiń diety z wykluczaniem"] },
    ],
    [
      { h: "Układ nerwowy też trawi" },
      { p: "Brzuch pracuje spokojniej, gdy ciało nie jest w pośpiechu." },
      { lista: ["Zrób kilka spokojnych oddechów przed posiłkiem. Wydech dłuższy niż wdech.", "Jedz na siedząco, powoli i bez telefonu.", "Nie pomijaj posiłków.", "Po jedzeniu przejdź się kilka minut.", "Śpij o stałych porach."] },
      { tydzien: "Przykładowy tydzień", wiersze: [["Posiłki o stałych porach", "xxxxxxx"], ["Kefir lub kiszonka", "x-x-x-x"], ["Marsz", "xx-xx-x"]] },
    ],
    [
      { h: "Co robić, gdy…" },
      { sytuacja: "Brzuch jest wzdęty", rady: ["Wróć na kilka dni do mniejszej porcji błonnika.", "Ogranicz napoje gazowane i produkty ze słodzikiem sorbitolem.", "Idź na krótki spacer."] },
      { sytuacja: "Nie masz czasu", rady: ["Owsianka zalana wieczorem jest gotowa rano.", "Zupa z kaszą i warzywami wystarczy na dwa dni."] },
      { sytuacja: "Jesz na mieście", rady: ["Wybierz zwykłe danie: ryba lub mięso, ziemniaki i gotowane warzywa.", "Przy wrażliwym brzuchu omijaj w ten dzień bardzo tłuste i ostre potrawy."] },
      { sytuacja: "Masz ochotę na słodkie", rady: ["Zjedz małą porcję po posiłku, a nie na głodno.", "Nie karz się za to głodówką."] },
      { sytuacja: "Wyjeżdżasz", rady: ["Zabierz płatki owsiane i suszone śliwki.", "Pij wodę i ruszaj się w przerwach.", "Rano daj sobie czas na toaletę."] },
    ],
    [
      { h: "Twój program krok po kroku" },
      { p: "12 tygodni to propozycja tempa. Możesz iść wolniej." },
      { kroki: [["Tygodnie 1–2: rytm", "Stałe pory posiłków, spokojne jedzenie, woda. Mniej alkoholu i słodkich napojów."], ["Tygodnie 3–5: błonnik", "Co kilka dni mała porcja: owsianka, kasza, warzywa, owoce, potem strączki."], ["Tygodnie 6–8: fermentowane", "Kefir, jogurt naturalny, kiszona kapusta lub ogórki. Zacznij od kilku łyżek."], ["Tygodnie 9–10: różnorodność", "Co tydzień jedno nowe warzywo, kasza, orzechy albo zioła."], ["Tygodnie 11–12: utrwalenie", "Zostaw to, co Ci służy i co da się utrzymać."]] },
      { wniosek: "Brzuch protestuje? Zostań na tym samym kroku tydzień dłużej. To też postęp." },
    ],
    [
      { h: "Mniej czujności, więcej spokoju" },
      { neuro: ["Układ nerwowy zbiera sygnały z całego ciała, także z brzucha. Gdy długo jest w pogotowiu, wszystko odczuwa mocniej.", "Uczy się jednak przez całe życie. Regularny posiłek, sen i spokojny oddech codziennie mówią mu: jest bezpiecznie.", "Pracą jelit steruje między innymi układ współczulny, czyli Twój tryb „alarm”. Na wizycie metodą **P-DTR** sprawdzam też strefy odruchowe związane z brzuchem i szukam tego, co trzyma ciało w napięciu.", "Cel: więcej spokoju w układzie nerwowym, a przez to lepsze warunki do pracy jelit. Badania i leki zostają u lekarza."] },
    ],
    [
      { h: "Kiedy zadzwonić do lekarza" },
      { p: "Większość kłopotów z brzuchem jest niegroźna. Te sygnały warto jednak sprawdzić." },
      { lekarz: [["obfite lub nieustające krwawienie z odbytu", "stolec czarny jak smoła", "silny ból brzucha, który nie mija, zwłaszcza z twardym brzuchem, gorączką lub wymiotami", "brzuch jest wzdęty, wymiotujesz i nie odchodzą gazy ani stolec", "nagle nie czujesz krocza albo nie trzymasz moczu lub stolca"], ["**pilnie:** krew w stolcu lub krwawa biegunka", "**pilnie:** chudniesz bez powodu albo czujesz guz w brzuchu", "rytm wypróżnień zmienił się i trwa to około 3 tygodni, szczególnie po 50. roku życia", "biegunka lub ból budzą Cię w nocy", "gorączka, bladość, duże zmęczenie lub niedokrwistość", "w rodzinie był rak jelita grubego, celiakia lub zapalna choroba jelit"]] },
    ],
    [
      { h: "Skąd te liczby" },
      { uwaga: "Większość badań dotyczy osób z IBS lub zaparciami i trwała kilka tygodni. Uczestnicy zwykle wiedzieli, co jedzą, więc część poprawy mogła wynikać z oczekiwań. W krajach, gdzie pytano ludzi osobiście, zaburzenia miało około 2 na 10 osób. Badanie kefiru i kiszonek miało po 18 zdrowych osób w grupie. Nie wiemy, czy spokojniejsze jelita zmniejszają ból pleców lub stawów. Plan 12 tygodni to propozycja praktyczna, nie badany program." },
      { zrodla: ["**1.** Sperber i wsp. 2021, Gastroenterology. Jak częste.", "**2.** Bamidele i wsp. 2025, Ann Intern Med. Dieta przy IBS.", "**3.** Johannesson i wsp. 2011, Am J Gastroenterol. Ruch przy IBS.", "**4.** Pietrzak i wsp. 2018, Prz Gastroenterol. Polskie wytyczne IBS.", "**5.** Gearry i wsp. 2023, Am J Gastroenterol. Kiwi.", "**6.** Dimidi i wsp. 2025, J Hum Nutr Diet. Wytyczne o zaparciach.", "**7.** Dimidi 2025, Proc Nutr Soc. Przegląd o zaparciach.", "**8.** WHO, Healthy diet. Błonnik, warzywa i owoce.", "**9.** Wastyk i wsp. 2021, Cell. Produkty fermentowane.", "**10.** Cuffe i wsp. 2025, Lancet Gastroenterol Hepatol. Diety przy IBS.", "**11.** NHS, strony o IBS, celiakii i krwawieniu. Porady i objawy."] },
      { stopka: true },
    ],
  ],
}
