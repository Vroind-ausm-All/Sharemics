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

## Bildsprache: Von Shari. Von Hand.

Das vollständige Regelblatt mit Fotoanleitung ist `intern/bildsprache.html`
(Quelle: `src/pages/bildsprache.html`). Seiten mit `"intern": true` landen nie in `dist/`.

1. **Der Druck führt:** `.druck-voll`, `.druck-raster`, `.druck-hell`.
2. **Jeder Bereich hat eine Farbe und eine Borte.** `.bereich-*` setzt beides:

   | Bereich | Farbe | Borte |
   | --- | --- | --- |
   | shop | Tomate | Palmette |
   | werkstatt | Seladon | Mäander |
   | kurse | Kobalt | laufende Welle |
   | journal | Dotter | Stufenwelle |
   | kontakt | Rosa | keine |

   Der Bereich folgt aus `nav`; `"bereich"` im meta-Block überschreibt ihn.
3. **Ein Muster, immer riesig:** Gefäße von oben, erzeugt von `tools/muster.py`, je Bereich
   ein Farbton, der von der Schriftfarbe weg tönt.
4. **Überschriften rufen zu:** `class="plakat"`, höchstens vier Wörter, eine Aufforderung.
5. **Rosa und Plüsch gehören Shari:** ein Wort je Überschrift (`~Wort~`), der wichtigste
   Knopf, das Maskottchen.
6. **Das Maskottchen** (`{{ maskottchen }}`) steht einmal pro Seite.
7. **Echte Farben hat nur, was man kaufen kann.** Werkstattfotos druckt `tools/drucke.sh`
   aus `bilder-original/` in Tinte plus Bereichsfarbe. Von Menschen nur Hände.
8. **Die Töpfermarke** (`{{ marke }}`) sitzt auf jedem Produktbild.

**Neues Stück:** Freisteller als `src/assets/img/produkte/<id>.webp` ablegen, Eintrag in
`products.json` mit `druck` (voll, raster, hell) und `alt`.

**Schriften** liegen in `src/assets/fonts/` (SIL Open Font License), nichts lädt von
fremden Servern.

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
- [ ] Sharis Geschichte auf `werkstatt.html` ergänzen; Zahlen und Anekdoten in Werkstatt
      und Journal sind Beispieltexte und müssen stimmen.
- [ ] Hosting mit deutschem Serverstandort wählen und einen
      Auftragsverarbeitungsvertrag abschließen.

## Veröffentlichen

`dist/` ist ein Ordner mit statischen Dateien und läuft überall. Der Workflow
unter `.github/workflows/pages.yml` baut bei jedem Push auf `main` und
veröffentlicht auf GitHub Pages; in den Repository-Einstellungen muss unter
*Pages → Source* „GitHub Actions" ausgewählt sein.

Alle Verweise sind relativ, deshalb funktioniert die Seite auch in einem
Unterverzeichnis — etwa unter `benutzername.github.io/Sharemics/`.
