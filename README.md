# Sharemics

Website für ein Keramiklabel aus Leipzig-Plagwitz: Shop, Wochenendkurse mit
Terminkalender, Journal und Werkstattseiten.

Statisch erzeugt, ohne Framework und ohne eine einzige Abhängigkeit. Was am Ende
ausgeliefert wird, sind HTML-Dateien, ein Stylesheet, eine JavaScript-Datei,
Bilder und drei Schriften.

---

## Loslegen

```bash
node build.mjs            # baut nach dist/
node build.mjs --watch    # baut bei jeder Änderung in src/ neu
npx serve dist            # oder: python3 -m http.server -d dist 8000
node preview.mjs          # packt alles in sharemics-vorschau.html
```

`sharemics-vorschau.html` enthält die komplette Seite in einer einzigen Datei —
zum Doppelklicken, Verschicken oder Herumzeigen, ohne dass ein Server läuft.
Maßgeblich für den Betrieb bleibt `dist/`: dort liegen die Seiten einzeln, mit
eigenen URLs, eigenen Metadaten und eigener Sitemap.

Node 18 oder neuer genügt; `npm install` ist nicht nötig, weil es keine
Abhängigkeiten gibt.

## Aufbau

```
build.mjs                 Seitengenerator (~300 Zeilen, Node-Standardbibliothek)
tools/ornaments.py        erzeugt die vier griechischen Zierborten als SVG
src/
  data/                   Inhalte als JSON — hier wird gepflegt
    site.json             Kontakt, Navigation, Werte, Stimmen, Prozess
    products.json         Shop-Artikel
    courses.json          Kursformate und Termine
    journal.json          Journal-Übersicht
  layouts/base.html       Rahmen: <head>, Warenkorb, Dialog, Toast
  pages/*.html            je eine Seite, beginnend mit einem meta-Block
  assets/css/style.css    Design-System
  assets/js/app.js        Warenkorb, Kalender, Dialoge, Theme
  assets/img/             Borten, Produkte, Drucke, Farbabrieb
dist/                     Ergebnis des Builds (eingecheckt, damit Pages es findet)
```

### Eine Seite anlegen

Eine neue Datei in `src/pages/` beginnt mit einem `meta`-Kommentar und enthält
danach nur den Seiteninhalt — Kopf, Fuß, Warenkorb und Dialog kommen aus dem
Layout:

```html
<!-- meta
{ "title": "Gutscheine", "slug": "gutscheine", "nav": "", "priority": 0.5,
  "description": "Kursgutscheine für die Werkstatt." }
-->
<section class="page-header">…</section>
```

Verfügbare Platzhalter im Seiteninhalt: `{{ productsAll }}`,
`{{ productsFeatured }}`, `{{ courseCards }}`, `{{ courseIncludes }}`,
`{{ journalCards }}`, `{{ testimonials }}`, `{{ processSteps }}`,
`{{ valueCards }}`, `{{ heroTiles }}` und `{{ contact.email }}`.

### Inhalte pflegen

Produkte, Kurstermine und Journalbeiträge stehen in `src/data/*.json`. Vergangene
Kurstermine blendet der Kalender selbst aus.

## Gestaltung: der Stempelkasten

Drei Sprachen treffen in jeder Überschrift aufeinander, der Lauftext bleibt ruhig.

| Sprache | Wofür | Wo im CSS |
| --- | --- | --- |
| **Handdruck** | Bevan, Farbabrieb, unruhige Kanten, Zweifarbdruck, Zierborten | `.print`, `.ink-*`, `[data-ornament]` |
| **Baukasten** | Klötze und Grundformen, die sich zu Wörtern und Gefäßen fügen | `.setzkasten`, `.block`, `.form-*` |
| **Plüsch** | Chango mit Flor, Licht und Schatten; Knöpfe wie Kissen | `.plush`, `.button-primary` |

**Plüschwort setzen.** In `h1` und `h2` wird `~Wort~` zum Plüschwort, der Rest wird
gestempelt: `<h2 class="h-section">Weniger, aber ~gut.~</h2>`. Ein Plüschwort pro
Überschrift genügt. Es bleibt echter Text, der Flor entsteht über SVG-Filter in
`src/layouts/base.html` (`plueschS`, `plueschM`, `plueschL` für kleine bis große Grade).

**Setzkasten.** Die Buchstaben, Fotos und Stücke der Startseite stehen als `HERO`
in `build.mjs`. Antippen wechselt einen Buchstaben zwischen Stempel und Plüsch.

**Farben.** Kobalt, Tomate, Dotter, Rosa, Seladon und Tinte. Papier und Schrift
wechseln im Dunkelmodus, die Druckfarben bleiben gleich. `--grund` steuert, wie viel
Papier durch den Abrieb scheint: 0 bei Motiven, 0.86 hinter Text.

**Bilder.** Stücke sind farbige Freisteller (`img/produkte/<id>.webp`), alles aus der
Werkstatt ist Zweifarbdruck (`img/druck/`). Die Farbfassungen liegen in
`bilder-original/`. Ein neues Produkt braucht einen Freisteller mit seiner `id` als
Dateinamen sowie `ink`, `form` und `alt` in `products.json`.

**Zierborten.** `tools/ornaments.py` zeichnet die vier Vorlagen als nahtlose Kacheln.

**Schriften** liegen im Projekt (`src/assets/fonts/`, SIL Open Font License). Es wird
nichts von Google oder anderen Servern geladen.

## Formulare ohne Server

Die Seite hat kein Backend. Kontaktformular, Kursanfrage, Newsletter und
„Zur Kasse" prüfen die Eingaben und öffnen anschließend das E-Mail-Programm mit
einer fertig formulierten Nachricht an `hallo@sharemics.de`. Das funktioniert ab
dem ersten Tag, überträgt nichts an Dritte und braucht kein Cookie-Banner.

Wenn später ein Shop- oder Buchungssystem dazukommt, sind die Stellen in
`app.js` mit `location.href = mailto:` markiert — dort wird der Aufruf durch ein
`fetch` ersetzt. Die Datenschutzerklärung muss dann ergänzt werden.

## Barrierefreiheit

Sprungmarke zum Inhalt, sichtbare Fokusringe, Fokusfalle in Warenkorb und
Dialog, Schließen mit `Escape`, `aria-pressed` an Filtern, Theme-Schalter und
Kalendertagen, `aria-live` an Warenkorbzähler und Hinweisen, Pfeiltasten für den
Kurskalender, ausformulierte Fehlermeldungen an den Formularfeldern. Alle
Animationen halten sich an `prefers-reduced-motion`.

## Vor dem Livegang

- [ ] `impressum.html`, `datenschutz.html`, `agb.html` und `widerruf.html`
      vervollständigen und juristisch prüfen lassen — die Stellen in eckigen
      Klammern sind Platzhalter, der farbige Kasten oben auf jeder dieser Seiten
      weist darauf hin.
- [ ] Adresse, Telefonnummer, Öffnungszeiten und Gesellschafter in
      `src/data/site.json` gegen die echten Angaben tauschen.
- [ ] `domain` in `src/data/site.json` setzen — daraus entstehen Canonical-URLs,
      Open-Graph-URLs und `sitemap.xml`.
- [ ] Produktpreise, Bestände und Kurstermine prüfen.
- [ ] KI-Beispielbilder durch Fotos der echten Stücke ersetzen, bevor verkauft wird.
- [ ] Die drei Kundenstimmen in `site.json` durch echte, belegbare ersetzen oder löschen.
- [ ] Hosting mit deutschem Serverstandort wählen und einen
      Auftragsverarbeitungsvertrag abschließen.

## Veröffentlichen

`dist/` ist ein Ordner mit statischen Dateien und läuft überall. Der Workflow
unter `.github/workflows/pages.yml` baut bei jedem Push auf `main` und
veröffentlicht auf GitHub Pages; in den Repository-Einstellungen muss unter
*Pages → Source* „GitHub Actions" ausgewählt sein.

Alle Verweise sind relativ, deshalb funktioniert die Seite auch in einem
Unterverzeichnis — etwa unter `benutzername.github.io/Sharemics/`.
