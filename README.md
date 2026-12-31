# CappySimBody

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappySimBody na CappySoft.pl](https://cappysoft.pl/2026/12/25/cappysimbody/)

**Organizm kapibary jako układ reguł.** Narządy wysyłają sygnały, hormony płyną z krwią, nerwy działają w ułamku sekundy, a organizm sam wraca do równowagi. Aż ktoś po cichu zepsuje jedną regułę. Działa w przeglądarce, bez instalacji, konta i internetu, po polsku i po angielsku. Dla klas 7–8 i szkoły średniej.

**Uruchom:** otwórz `index.html` albo jednoplikową wersję `dist/CappySimBody.html`.

## Co jest w środku

- **Pięć pętli:** cukier, temperatura, woda, stres i oddech. Można je włączać pojedynczo.
- **Mapa ciała** w stylu planu metra: 13 narządów, 6 hormonów i nerwy. Czas od 0,1 sekundy do godziny na sekundę.
- **Dzień kapibary:** 18 zdarzeń do ułożenia na osi czasu, 8 gotowych dni, wykresy z polem normy, eksport CSV.
- **Piaskownica** z suwakami.
- **Zepsuta reguła:** 16 przypadków, przypadki losowe i własne, wysyłane linkiem.
- **30 zadań:** układanie dnia, przewidywanie, składanie pętli i pisanie reguł.
- **Edytor reguł i graf pętli** z policzonymi sprzężeniami ujemnymi i dodatnimi.
- **Jaszczurka:** porównanie ze zwierzęciem zmiennocieplnym.
- **Dla nauczyciela:** generator linku, karty ról do druku, scenariusze lekcji, źródła i lista uproszczeń.

## Pokój klasowy

Nauczyciel zakłada pokój (panel „Nauczyciel” albo ekran diagnozy), klasa wchodzi kodem, linkiem lub QR. Wszyscy badają na telefonach ten sam przypadek i wysyłają diagnozę: regułę i rodzaj usterki. Rozkład odpowiedzi pokazuje się dopiero po odsłonięciu.

- Usterkę zna tylko komputer nauczyciela. Telefony dostają warunki i policzony przebieg, a nowe próby liczy im komputer nauczyciela. Kto ma dostęp do kodu, może jednak odtworzyć model u siebie i porównywać usterki po kolei.
- Na telefonie widać jedną część naraz. Dolny pasek przełącza: Zadanie, Mapa, Próby, Wykresy.
- Pokój wymaga internetu i otwartej karty nauczyciela. Szkolny filtr może blokować publiczne serwery pośredniczące. Widzą one adresy IP, ale nie treść.
- Bez kont i nazwisk: pseudonimy są losowane. Cała reszta aplikacji działa bez pokoju i bez internetu.

## Dla programistów

- `js/model.js` – wielkości, sygnały, reguły i zdarzenia; `js/content.js` – zadania, przypadki, źródła
- `js/map.js` – mapa ciała, `js/app.js` – przebieg i ekran, `js/pages.js` – pozostałe ekrany
- `js/klasa.js` – tryb klasowy, `js/kapi-room.js` – niezmieniona kopia modułu CappyRoom
- `js/core/` – kopia wspólnego silnika CappySimCore, tego samego co w CappySimPlant
- `node tools/test.js` – testy modelu, usterek i zadań
- `node tools/bundle.js` – buduje `dist/CappySimBody.html`

To model uproszczony, a nie narzędzie medyczne. Liczby są umowne i nie odpowiadają wynikom badań. Licencja MIT. © 2026 [CappySoft.pl](https://cappysoft.pl)

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CappySimBody/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.
