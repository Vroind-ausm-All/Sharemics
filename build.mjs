#!/usr/bin/env node
/**
 * Statischer Seitengenerator ohne Abhaengigkeiten.
 *
 * src/pages/*.html  → dist/*.html   (Layout + Platzhalter)
 * src/assets/**     → dist/assets/**
 * dazu: sitemap.xml, robots.txt
 *
 *   node build.mjs [--watch]
 */

import { readFile, writeFile, mkdir, readdir, copyFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, "src");
const DIST = path.join(ROOT, "dist");

const readJson = async (p) => JSON.parse(await readFile(p, "utf8"));

/* ------------------------------------------------------------------ Helfer */

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const euro = (n) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: 0 }).format(n);

/** Ersetzt {{ key }} durch Werte aus dem Kontext. Unbekannte Schluessel bleiben leer. */
const render = (template, ctx) =>
  template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key) => {
    const value = key.split(".").reduce((acc, part) => (acc == null ? acc : acc[part]), ctx);
    return value == null ? "" : String(value);
  });

/**
 * ~Wort~ in einer Ueberschrift wird zum Plueschwort, der Rest zum Stempeldruck.
 * Nur in h1/h2 mit der Klasse h-page oder h-section sowie h2 ohne Klasse.
 */
const setType = (html) =>
  html.replace(/(<h[12][^>]*>)([\s\S]*?)(<\/h[12]>)/g, (all, open, text, close) =>
    text.includes("~")
      ? open +
        text
          .split(/~([^~]+)~/)
          .map((part, i) =>
            i % 2 ? `<span class="plush">${part}</span>` : part.trim() ? `<span class="print">${part}</span>` : part
          )
          .join("") +
        close
      : all
  );

/* --------------------------------------------------------------- Fragmente */

function navHtml(site, active) {
  const links = site.nav
    .map(
      ([id, label, href]) =>
        `<li class="bereich-${id}"><a href="${href}"${id === active ? ' aria-current="page"' : ""}>${label}</a></li>`
    )
    .join("");
  return `<ul class="nav-list">${links}</ul>`;
}

const brand = `<a class="brand" href="index.html" aria-label="Sharemics, Startseite"><span class="plush">Shar</span><span class="brand-rest">emics</span></a>`;

function headerHtml(site, active) {
  return `
<a class="skip-link" href="#hauptinhalt">Zum Inhalt springen</a>
<header class="site-header" id="siteHeader">
  <div class="shell header-inner">
    ${brand}
    <nav class="site-nav" id="siteNav" aria-label="Hauptnavigation">${navHtml(site, active)}</nav>
    <div class="header-actions">
      <button class="icon-button" id="themeToggle" type="button" aria-pressed="false"
              aria-label="Zwischen hellem und dunklem Modus wechseln">
        <span class="theme-icon" aria-hidden="true"></span>
      </button>
      <button class="cart-button" id="cartButton" type="button" aria-expanded="false" aria-controls="cartDrawer">
        <span>Korb</span>
        <span class="cart-count" id="cartCount" aria-hidden="true">0</span>
        <span class="visually-hidden" id="cartCountLabel">0 Artikel im Warenkorb</span>
      </button>
      <button class="icon-button nav-toggle" id="navToggle" type="button"
              aria-expanded="false" aria-controls="siteNav" aria-label="Menü öffnen">
        <span class="burger" aria-hidden="true"></span>
      </button>
    </div>
  </div>
</header>`;
}

function footerHtml(site) {
  const list = (items) =>
    items.map(([label, href]) => `<li><a href="${href}">${label}</a></li>`).join("");
  const hours = site.opening.map(([d, t]) => `<div><dt>${d}</dt><dd>${t}</dd></div>`).join("");
  return `
<footer class="site-footer">
  <div class="borten-stapel" aria-hidden="true">
    <div class="bereich-shop" data-ornament></div><div class="bereich-werkstatt" data-ornament></div><div class="bereich-kurse" data-ornament></div><div class="bereich-journal" data-ornament></div>
  </div>
  <div class="footer-bahn bahn ink-tinte">
    <div class="shell footer-inner">
      <div class="footer-brand">
        ${brand}
        <p class="footer-claim">Von Shari. Von Hand. Einzelstücke und kleine Serien aus Steinzeug, dazu Wochenendkurse an der Scheibe.</p>
        <p>
          ${site.contact.street}, ${site.contact.postal} ${site.contact.city}<br>
          <a href="mailto:${site.contact.email}">${site.contact.email}</a><br>
          <a href="tel:${site.contact.phone.replace(/\s/g, "")}">${site.contact.phoneLabel}</a>
        </p>
      </div>
      <nav class="footer-col" aria-label="Entdecken"><h2>Entdecken</h2><ul>${list(site.footer.entdecken)}</ul></nav>
      <nav class="footer-col" aria-label="Service"><h2>Service</h2><ul>${list(site.footer.service)}</ul></nav>
      <div class="footer-col"><h2>Offen</h2><dl class="footer-hours">${hours}</dl></div>
    </div>
    <div class="shell footer-bottom">
      <p>© Sharemics</p>
      <ul class="footer-legal">${list(site.footer.rechtliches)}</ul>
    </div>
  </div>
</footer>`;
}

/* Shari: die Toepfermarke (gestempelt) und das Maskottchen (Pluesch) */
const MARKE_S = "M53.8 75Q48 75 44.3 73.5Q40.5 71.9 38.3 69.4L36.7 74.1H28.4V57.9H39.7Q40.3 61.4 43.2 63.7Q46.1 65.9 50.6 65.9Q53.1 65.9 54.4 64.9Q55.7 64 55.7 62.2Q55.7 60.4 54.3 59.4Q52.8 58.4 50.3 57.9Q47.9 57.3 44.9 56.8Q42 56.3 39.1 55.4Q36.1 54.5 33.7 52.7Q31.2 51 29.7 48Q28.3 44.9 28.3 40.2Q28.3 35.7 30.4 32.2Q32.6 28.8 36.8 26.9Q40.9 25 46.6 25Q51.8 25 55.2 26.5Q58.7 28 60.9 30.7L62.4 25.9H70.7V41.6H59.2Q58.3 38 55.7 36Q53.1 34.1 49.6 34.1Q47.2 34.1 45.7 35Q44.3 35.9 44.3 37.7Q44.3 39.4 45.7 40.3Q47.2 41.1 49.7 41.7Q52.1 42.2 55.1 42.8Q58 43.4 60.9 44.4Q63.9 45.4 66.3 47.2Q68.8 49 70.3 52Q71.7 55 71.7 59.6Q71.7 66.8 67 70.9Q62.2 75 53.8 75Z";
const marke = `<svg class="marke" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="7"/><path d="${MARKE_S}" fill="currentColor"/></svg>`;

/** Das Maskottchen kommt hoechstens einmal pro Seite vor und traegt, was der Bereich braucht. */
const REQUISIT = {
  shop: `<g class="m-requisit" transform="rotate(10 168 92)"><path d="M160 70l10 24" fill="none" stroke="#1b1e4b" stroke-width="3"/><path d="M150 100l20-14 20 14v44h-40z" fill="#fbf9f4"/><circle cx="170" cy="102" r="4" fill="#cf3a22"/><path d="M158 120h24M158 130h16" stroke="#1b1e4b" stroke-width="4"/></g>`,
  kurse: `<g class="m-requisit"><ellipse cx="100" cy="190" rx="86" ry="9" fill="#1b1e4b"/><path d="M84 196h32l6 12H78z" fill="#1b1e4b"/></g>`,
  journal: `<g class="m-requisit" transform="rotate(24 164 60)"><path d="M157 14h14v66h-14z" fill="#fbf9f4"/><path d="M157 80h14l-7 17z" fill="#1b1e4b"/><path d="M157 14h14v11h-14z" fill="#cf3a22"/></g>`,
};
const maskottchen = (bereich = "") => `
<svg class="maskottchen m-${bereich || "frei"}" viewBox="0 0 200 210" aria-hidden="true">
  <g class="m-koerper">
    <g filter="url(#plueschL)">
      <path d="${bereich === "kontakt" ? "M148 100C182 98 190 66 184 30" : "M143 76C184 64 192 124 153 126"}" fill="none" stroke="#f6a9c0" stroke-width="19" stroke-linecap="round"/>
      <path d="M57 76C16 64 8 124 47 126" fill="none" stroke="#f6a9c0" stroke-width="19" stroke-linecap="round"/>
      <path d="M62 46C62 62 38 76 38 122C38 166 64 188 100 188C136 188 162 166 162 122C162 76 138 62 138 46Z" fill="#f6a9c0"/>
      <rect x="46" y="28" width="108" height="26" rx="13" fill="#f8bccd"/>
    </g>
    <g class="m-augen" fill="#1b1e4b"><circle cx="80" cy="98" r="8.5"/><circle cx="120" cy="98" r="8.5"/><g fill="#fbf9f4"><circle cx="77" cy="95" r="2.8"/><circle cx="117" cy="95" r="2.8"/></g></g>
    <path d="M91 114q9 8 18 0" fill="none" stroke="#1b1e4b" stroke-width="4" stroke-linecap="round"/>
    <g transform="translate(78 128) scale(.44)" color="#a81e57">${marke.replace('class="marke"', 'width="100" height="100"')}</g>
  </g>
  ${REQUISIT[bereich] ?? ""}
</svg>`;

/* Setzkasten der Startseite: jede Zeile ist ein Bereich und traegt nur dessen Farbe.
   voll = Farbe satt, raster = Farbe gerastert, hell = Farbe verduennt */
const zeile = (bereich, wort, druck) =>
  [...wort].map((char, i) => ({ char, bereich, druck: druck[i], plush: char === "Ä" }));
const tor = (bereich, href, label, bilder, extra = {}) => ({ bereich, href, label, bilder, ...extra });
const HERO = [
  ...zeile("shop", "TON", ["voll", "hell", "voll"]),
  tor("shop", "shop.html", "Stücke", ["produkte/becher-kanal", "produkte/krug-aue"], { stueck: true, breit: true }),
  { figur: true },
  tor("werkstatt", "werkstatt.html", "Werkstatt", ["druck/werkstatt-tisch"], { breit: true }),
  ...zeile("werkstatt", "ZEIT", ["voll", "hell", "voll", "hell"]),
  ...zeile("kurse", "HÄNDE", ["hell", "voll", "hell", "voll", "hell"]),
  tor("kurse", "kurse.html", "Kurse", ["druck/kurse-scheibe"]),
];

function heroTiles() {
  return HERO.map((t, i) => {
    const pos = `--ax:${(i * 137) % 460}px;--ay:${(i * 211) % 460}px`;
    if (t.figur) return `<span class="tile tile-figur" aria-hidden="true">${maskottchen()}</span>`;
    if (t.char)
      return `<span class="tile tile-letter block bereich-${t.bereich} druck-${t.druck}${t.plush ? " is-plush" : ""}" style="${pos}" aria-hidden="true"><span class="glyph">${t.char}</span></span>`;
    const imgs = t.bilder.map((b) => `<img src="assets/img/${b}.webp" alt="" width="600" height="600">`).join("");
    return `<a class="tile bereich-${t.bereich} ${t.stueck ? "tile-stueck block druck-raster" : "tile-foto"}${t.breit ? " breit" : ""}" href="${t.href}" style="${pos}">${imgs}<span class="tile-label">${t.label}</span></a>`;
  }).join("\n");
}

const AUSSCHNITT = [[8, 10], [92, 24], [48, 72], [96, 88], [22, 96], [60, 4], [70, 62], [0, 60], [36, 28], [84, 50]];

function productCard(product, index) {
  const badge = product.badge ? `<span class="product-badge">${esc(product.badge)}</span>` : "";
  const low =
    product.stock === 1 ? "Einzelstück, nur 1 da" : product.stock <= 3 ? `noch ${product.stock} Stück` : "";
  // Jeder Klotz zeigt einen anderen Ausschnitt desselben Musters
  const [mx, my] = AUSSCHNITT[index % AUSSCHNITT.length];
  const pos = `--ax:${(index * 173) % 460}px;--ay:${(index * 97) % 460}px;--mx:${mx}%;--my:${my}%`;
  return `
<article class="product-card" data-category="${product.category}" data-price="${product.price}" data-name="${esc(product.name)}">
  <div class="product-figure bereich-shop druck-${product.druck}" style="${pos}">
    <img src="assets/img/produkte/${product.id}.webp" alt="${esc(product.alt)}" width="600" height="600" loading="lazy">
    ${badge}
    ${marke}
  </div>
  <div class="product-body">
    <h3 class="product-title">${esc(product.name)}</h3>
    <p class="product-meta">${esc(product.meta)}</p>
    <p class="product-story">${esc(product.story)}</p>
    <div class="product-foot">
      <p class="product-price">${euro(product.price)}${low ? `<span class="product-stock">${low}</span>` : ""}</p>
      <button class="button button-primary button-sm add-to-cart" type="button"
              data-id="${product.id}" data-name="${esc(product.name)}" data-price="${product.price}">
        In den Korb<span class="visually-hidden">: ${esc(product.name)}</span>
      </button>
    </div>
  </div>
</article>`;
}

const productGrid = (products) => products.map(productCard).join("\n");

function courseCards(courses) {
  return courses.formats
    .map(
      (f) => `
<article class="course-card">
  <h3>${esc(f.title)}</h3>
  <p class="course-facts"><span class="pill">${esc(f.duration)}</span><span class="pill">${esc(f.level)}</span></p>
  <p>${esc(f.text)}</p>
  <p class="course-price">${euro(f.price)} <span>pro Person</span></p>
</article>`
    )
    .join("\n");
}

function journalCards(articles) {
  return articles
    .map(
      (a) => `
<article class="article-card">
  <a class="article-link" href="${a.slug}.html">
    <div class="article-figure"><img src="assets/img/druck/${a.slug}.webp" alt="" width="1400" height="600" loading="lazy"></div>
    <div class="article-body">
      <p class="article-meta"><span class="tag">${esc(a.category)}</span><time datetime="${a.date}">${esc(a.dateLabel)}</time> · ${esc(a.reading)}</p>
      <h3>${esc(a.title)}</h3>
      <p>${esc(a.excerpt)}</p>
    </div>
  </a>
</article>`
    )
    .join("\n");
}

/* Baukasten-Bilder in Werkstattfarbe. Erst das fertige Stueck wird tomatenrot:
   Ab da gehoert es in den Shop. */
const T = 'fill="#1b1e4b"', W = 'fill="#fbf9f4"', brett = `<rect x="30" y="150" width="140" height="12" ${T}/>`;
const glasur = (x) => `<path d="M${x} 52h76v50a12.7 12.7 0 0 1-25.3 0 12.7 12.7 0 0 1-25.4 0 12.7 12.7 0 0 1-25.3 0z" ${W}/>`;
const STEPS = [
  ["#c9e6da", `${brett}<path d="M52 150a48 48 0 0 1 96 0z" ${T}/>`],
  ["#c9e6da", `${brett}<rect x="62" y="62" width="76" height="88" ${T}/>`],
  ["#c9e6da", `${brett}<rect x="62" y="62" width="76" height="88" ${T}/>${glasur(62)}`],
  ["#c9e6da", `<circle cx="100" cy="92" r="72" fill="#8ccbb0"/>${brett}<g fill="#cf3a22"><path d="M132 76h10a27 27 0 0 1 0 54h-10v-16h8a11 11 0 0 0 0-22h-8z"/><rect x="56" y="62" width="76" height="88"/></g>${glasur(56)}`],
];

function processSteps(items) {
  return items
    .map(
      (p, i) => `
<li class="process-step">
  <svg viewBox="0 0 200 200" aria-hidden="true" class="print" style="background:${STEPS[i][0]}">${STEPS[i][1]}</svg>
  <h3><span class="plush">${i + 1}</span>${esc(p.title)}</h3>
  <p>${esc(p.text)}</p>
</li>`
    )
    .join("\n");
}

function valueCards(items) {
  return items
    .map(
      (v) => `
<article class="value-card">
  <h3>${esc(v.title)}</h3>
  <p>${esc(v.text)}</p>
</article>`
    )
    .join("\n");
}

function courseIncludes(courses) {
  return courses.includes.map((i) => `<li>${esc(i)}</li>`).join("");
}

/* ----------------------------------------------------------- Strukturdaten */

function structuredData(page, site, products, courses) {
  const base = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${site.domain}/#werkstatt`,
    name: site.name,
    description: site.defaultDescription,
    url: site.domain,
    email: site.contact.email,
    telephone: site.contact.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.contact.street,
      postalCode: site.contact.postal,
      addressLocality: site.contact.city,
      addressCountry: "DE",
    },
  };

  const graph = [base];

  if (page.slug === "shop") {
    graph.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Keramik im Sharemics Shop",
      itemListElement: products.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Product",
          name: p.name,
          description: p.story,
          category: p.categoryLabel,
          image: `${site.domain}/assets/img/produkte/${p.id}.webp`,
          offers: {
            "@type": "Offer",
            price: p.price,
            priceCurrency: "EUR",
            availability:
              p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        },
      })),
    });
  }

  if (page.slug === "kurse") {
    const formats = Object.fromEntries(courses.formats.map((f) => [f.id, f]));
    graph.push(
      ...courses.dates.slice(0, 6).map((d) => {
        const f = formats[d.format];
        return {
          "@context": "https://schema.org",
          "@type": "Event",
          name: f.title,
          startDate: d.date,
          eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          location: {
            "@type": "Place",
            name: "Sharemics Werkstatt",
            address: {
              "@type": "PostalAddress",
              streetAddress: site.contact.street,
              postalCode: site.contact.postal,
              addressLocality: site.contact.city,
              addressCountry: "DE",
            },
          },
          offers: {
            "@type": "Offer",
            price: f.price,
            priceCurrency: "EUR",
            availability: d.seats > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
          },
        };
      })
    );
  }

  if (page.article) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: page.title,
      datePublished: page.article.date,
      description: page.description,
      author: { "@type": "Organization", name: site.name },
    });
  }

  return graph.map((item) => JSON.stringify(item)).join("</script>\n<script type=\"application/ld+json\">");
}

/* -------------------------------------------------------------------- Build */

async function copyDir(from, to) {
  await mkdir(to, { recursive: true });
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(src, dest);
    else await copyFile(src, dest);
  }
}

function parsePage(raw) {
  const match = raw.match(/^<!--\s*meta\s*([\s\S]*?)-->\s*/);
  if (!match) throw new Error("Seite ohne meta-Block");
  return { meta: JSON.parse(match[1]), body: raw.slice(match[0].length) };
}

async function build() {
  const [site, products, courses, journal] = await Promise.all([
    readJson(path.join(SRC, "data", "site.json")),
    readJson(path.join(SRC, "data", "products.json")),
    readJson(path.join(SRC, "data", "courses.json")),
    readJson(path.join(SRC, "data", "journal.json")),
  ]);

  const layout = await readFile(path.join(SRC, "layouts", "base.html"), "utf8");

  const featured = [
    ...products.filter((p) => p.badge),
    ...products.filter((p) => !p.badge),
  ].slice(0, 4);

  const fragments = {
    productsFeatured: productGrid(featured),
    heroTiles: heroTiles(),
    marke,
    maskottchenReihe: ["shop", "kurse", "werkstatt", "journal", "kontakt"].map((b) => maskottchen(b)).join(""),
    productsAll: productGrid(products),
    courseCards: courseCards(courses),
    courseIncludes: courseIncludes(courses),
    journalCards: journalCards(journal),
    processSteps: processSteps(site.process),
    valueCards: valueCards(site.values),
    courseDataJson: JSON.stringify({ formats: courses.formats, dates: courses.dates }),
    footer: footerHtml(site),
  };


  // Alte Seiten entfernen, damit umbenannte Slugs keine Leichen hinterlassen.
  await mkdir(DIST, { recursive: true });
  for (const file of await readdir(DIST)) {
    if (file.endsWith(".html")) await rm(path.join(DIST, file));
  }

  const pageFiles = (await readdir(path.join(SRC, "pages"))).filter((f) => f.endsWith(".html"));
  const built = [];

  for (const file of pageFiles) {
    const raw = await readFile(path.join(SRC, "pages", file), "utf8");
    const { meta, body } = parsePage(raw);
    const slug = meta.slug ?? path.basename(file, ".html");
    const out = slug === "index" ? "index.html" : `${slug}.html`;

    const ctx = {
      ...site,
      ...fragments,
      ...meta,
      slug,
      site,
      header: headerHtml(site, meta.nav ?? ""),
      canonical: `${site.domain}/${out === "index.html" ? "" : out}`,
      description: meta.description ?? site.defaultDescription,
      bodyClass: meta.bodyClass ?? "",
      structuredData: structuredData({ ...meta, slug }, site, products, courses),
      contact: site.contact,
    };

    const bereich = meta.bereich ?? meta.nav ?? "";
    ctx.maskottchen = maskottchen(bereich);
    const inner = setType(render(body, ctx));
    const content = bereich ? `<div class="bereich-${bereich}">${inner}</div>` : inner;
    const html = render(setType(layout), { ...ctx, content });
    if (meta.intern) {
      // Arbeitsdokumente: nie in dist/, damit sie nicht mit veroeffentlicht werden.
      await mkdir(path.join(ROOT, "intern"), { recursive: true });
      await writeFile(path.join(ROOT, "intern", out), html.replaceAll('"assets/', '"../dist/assets/').replace(/href="(\w[\w-]*\.html)"/g, 'href="../dist/$1"'), "utf8");
      continue;
    }
    const target = path.join(DIST, out);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, html, "utf8");
    built.push({ out, priority: meta.priority ?? 0.6, noindex: Boolean(meta.noindex) });
  }

  // Assets
  await rm(path.join(DIST, "assets"), { recursive: true, force: true });
  await copyDir(path.join(SRC, "assets"), path.join(DIST, "assets"));

  // sitemap + robots
  const urls = built
    .filter((b) => !b.noindex)
    .sort((a, b) => b.priority - a.priority)
    .map(
      (b) =>
        `  <url><loc>${site.domain}/${b.out === "index.html" ? "" : b.out}</loc>` +
        `<priority>${b.priority.toFixed(1)}</priority></url>`
    )
    .join("\n");
  await writeFile(
    path.join(DIST, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    "utf8"
  );
  await writeFile(
    path.join(DIST, "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${site.domain}/sitemap.xml\n`,
    "utf8"
  );
  // GitHub Pages soll den Ordner nicht durch Jekyll schicken
  await writeFile(path.join(DIST, ".nojekyll"), "", "utf8");

  console.log(`✓ ${built.length} Seiten, ${products.length} Produkte, ${courses.dates.length} Kurstermine`);
}

await build();

if (process.argv.includes("--watch")) {
  const { watch } = await import("node:fs");
  let timer;
  watch(SRC, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => build().catch((e) => console.error(e.message)), 120);
  });
  console.log("… beobachtet src/ (Strg+C zum Beenden)");
}
