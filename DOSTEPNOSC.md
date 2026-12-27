# Dostępność – CappySimBody

Cel: WCAG 2.2, poziom AA. Wzorzec: cappy-a11y v1.
Ostatni przegląd: 2026-12-27 (axe-core w Chrome, klawiatura sprawdzona skryptem, szerokość 320 px czyli powiększenie 400%, zwiększone odstępy tekstu, ograniczony ruch, czytanie kodu).
Czytnik ekranu (NVDA) i test ręczny: jeszcze nie wykonane.

Błędy WCAG w axe przed i po poprawkach: 108 → 0. Liczone łącznie na wszystkich sprawdzonych ekranach, po polsku i angielsku, przy 1280 i 320 px. Test automatyczny wykrywa tylko część problemów.

## Spełnione

- [x] Język strony zmienia się razem z przełącznikiem PL/EN (3.1.1)
- [x] Link „Przejdź do treści”, `<main>`, nagłówek główny i tytuł strony z nazwą ekranu (1.3.1, 2.4.1, 2.4.2)
- [x] Po przerysowaniu ekranu fokus klawiatury zostaje na miejscu, a po zmianie ekranu przechodzi na treść (2.4.3)
- [x] Kontrast tekstu co najmniej 4,5 : 1 na sprawdzonych ekranach (1.4.3)
- [x] Szerokość 320 px (powiększenie 400%) i zwiększone odstępy tekstu bez przewijania strony w bok (1.4.10, 1.4.12)
- [x] Plan dnia, mapa narządów, wykresy i zadania działają z klawiatury (2.1.1)
- [x] Kafelek planu można przesunąć przyciskami −15 i +15 min, bez przeciągania (2.5.7)
- [x] Godzinę na osi dnia ustawia suwak dostępny klawiszem Tab (2.1.1)
- [x] Każdy wykres wielkości ma opis liczbami (1.1.1)
- [x] Stan kapibary jest ogłaszany po pauzie i na koniec dnia (4.1.3)
- [x] Animację zatrzymuje „Pauza” (2.2.2)
- [x] Wykresy hormonów i sygnałów nerwowych mają opis liczbami (1.1.1)
- [x] Każdy wykres można czytać punkt po punkcie strzałkami (2.1.1)

## Do zrobienia

- [ ] Test z NVDA i ręczny test klawiaturą.

## Znane ograniczenia

- Ruch kropek na mapie jest ozdobą, a zadziałane reguły są na liście „Ostatnio zadziałało”.

## Zgłaszanie problemów

Problemy z dostępnością: zakładka Issues w tym repozytorium albo kontakt przez cappysoft.pl.
