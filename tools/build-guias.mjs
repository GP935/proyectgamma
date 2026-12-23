import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "guias-fuente");
const SITE_URL = (process.env.SITE_URL || "").replace(/\/$/, "");
const V = process.env.CSS_V || "20261223b";

const TAX = {
  categories: [
    { id: "fundamentos", label: "Fundamentos" },
    { id: "estructura", label: "Estructura de mercado" },
    { id: "riesgo", label: "Gestión del riesgo" },
    { id: "plan", label: "Plan y hábitos" }
  ],
  levels: [
    { id: "inicial", label: "Inicial" },
    { id: "intermedio", label: "Intermedio" },
    { id: "avanzado", label: "Avanzado" }
  ],
  types: [
    { id: "guia", label: "Guía" },
    { id: "checklist", label: "Checklist" },
    { id: "glosario", label: "Glosario" },
    { id: "plantilla", label: "Plantilla" }
  ],
  access: [
    { id: "free", label: "Libre" },
    { id: "pro", label: "Plan Pro" },
    { id: "vip", label: "Plan VIP" }
  ]
};
const lab = (list, id) => (list.find((x) => x.id === id) || {}).label || id;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmtDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" });

const terms = JSON.parse(readFileSync(join(SRC, "_terminos.json"), "utf8"));
const guides = readdirSync(SRC)
  .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
  .map((f) => JSON.parse(readFileSync(join(SRC, f), "utf8")))
  .sort((a, b) => a.order - b.order);
const bySlug = Object.fromEntries(guides.map((g) => [g.slug, g]));
const clases = (() => {
  const src = readFileSync(join(ROOT, "clases-data.js"), "utf8");
  const w = {}; new Function("window", src)(w); return w.GAMMA_CLASES;
})();

function inline(text, up) {
  let s = esc(text);
  s = s.replace(/\{\{t:([a-z0-9-]+)\|([^}]+)\}\}/g, (_, id, label) => {
    if (!terms.some((t) => t.id === id)) throw new Error("Termino desconocido: " + id);
    return `<a class="term" href="${up}recursos/glosario-de-trading/#t-${id}" data-term="${id}">${label}</a>`;
  });
  return s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

const DIAGRAMS = {
  vela: () => `<svg viewBox="0 0 360 200" role="img" aria-label="" focusable="false" class="guide-diagram__svg">
  <g fill="none" stroke-width="2" stroke-linecap="round">
    <line x1="90" y1="24" x2="90" y2="176" class="d-wick"/><rect x="68" y="64" width="44" height="76" class="d-body d-body--up"/>
    <line x1="250" y1="30" x2="250" y2="170" class="d-wick"/><rect x="228" y="56" width="44" height="80" class="d-body d-body--down"/>
  </g>
  <g class="d-label" font-size="11" text-anchor="start">
    <text x="118" y="30">Máximo</text><text x="118" y="176">Mínimo</text>
    <text x="118" y="106">Cuerpo</text><text x="42" y="52" text-anchor="start">Mecha</text>
    <text x="278" y="66">Apertura</text><text x="278" y="130">Cierre</text>
    <text x="40" y="196" class="d-sub">Cierre sobre la apertura</text><text x="206" y="196" class="d-sub">Cierre bajo la apertura</text>
  </g></svg>`,
  niveles: () => `<svg viewBox="0 0 360 200" role="img" aria-label="" focusable="false" class="guide-diagram__svg">
  <rect x="20" y="28" width="320" height="26" class="d-zone"/><rect x="20" y="146" width="320" height="26" class="d-zone"/>
  <polyline points="20,150 70,70 110,120 160,40 200,110 250,60 290,140 340,100" fill="none" stroke-width="2.5" stroke-linejoin="round" class="d-path"/>
  <g class="d-label" font-size="11"><text x="26" y="22">Resistencia (zona)</text><text x="26" y="190">Soporte (zona)</text></g></svg>`
};

function figure(b) {
  const make = DIAGRAMS[b.id];
  if (!make) throw new Error("Diagrama desconocido: " + b.id);
  const svg = make().replace('aria-label=""', `aria-label="${esc(b.alt)}"`);
  return `<figure class="guide-diagram">${svg}<figcaption>${esc(b.caption)}</figcaption></figure>`;
}

function block(b, up, ctx) {
  const i = (x) => inline(x, up);
  const paras = (x) => (Array.isArray(x) ? x : [x]).map((p) => `<p>${i(p)}</p>`).join("");
  switch (b.t) {
    case "p": return `<p>${i(b.x)}</p>`;
    case "h3": return `<h3>${i(b.x)}</h3>`;
    case "ul": return `<ul>${b.items.map((x) => `<li>${i(x)}</li>`).join("")}</ul>`;
    case "ol": return `<ol>${b.items.map((x) => `<li>${i(x)}</li>`).join("")}</ol>`;
    case "def": return `<aside class="callout callout--def" role="note"><p class="callout__label">Definición</p>${paras(b.x)}</aside>`;
    case "ex": return `<aside class="callout callout--ex" role="note"><p class="callout__label">Ejemplo</p>${paras(b.x)}</aside>`;
    case "warn": return `<aside class="callout callout--warn" role="note"><p class="callout__label">Atención</p>${paras(b.x)}</aside>`;
    case "sum": return `<aside class="callout callout--sum" role="note"><p class="callout__label">Resumen</p><ul>${b.items.map((x) => `<li>${i(x)}</li>`).join("")}</ul></aside>`;
    case "table":
      return `<div class="table-wrap" role="region" aria-label="${esc(b.caption)}" tabindex="0"><table class="guide-table"><caption>${esc(b.caption)}</caption><thead><tr>${b.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c, n) => (n === 0 ? `<th scope="row">${i(c)}</th>` : `<td>${i(c)}</td>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
    case "diagram": return figure(b);
    case "check": {
      const start = ctx.check; ctx.check += b.items.length;
      return `<ul class="checklist" data-checklist>${b.items.map((x, n) => `<li><label><input type="checkbox" data-check="${start + n}"><span>${i(x)}</span></label></li>`).join("")}</ul>`;
    }
    default: throw new Error("Bloque desconocido: " + b.t);
  }
}

const sectionHtml = (s, up, ctx) =>
  `<section class="guide-sec" id="${s.id}" aria-labelledby="${s.id}-t"><h2 id="${s.id}-t">${esc(s.title)}</h2>${s.blocks.map((b) => block(b, up, ctx)).join("")}</section>`;

const tpl = readFileSync(join(ROOT, "comunidades.html"), "utf8");
const chrome = {
  header: tpl.slice(tpl.indexOf('<header class="site-header"'), tpl.indexOf("</nav>", tpl.indexOf('id="site-nav"')) + 6),
  scrim: (tpl.match(/<div class="nav-scrim"[^>]*><\/div>/) || [""])[0],
  footer: tpl.slice(tpl.indexOf('<footer class="site-footer')), 
};
chrome.footer = chrome.footer.slice(0, chrome.footer.indexOf("</footer>") + 9);
function prefixHrefs(html, up) {
  return html.replace(/href="(?!https?:|#|mailto:)([^"]+)"/g, (_, h) => `href="${up}${h}"`);
}
function chromeFor(up, current) {
  let h = chrome.header.replace(' aria-current="page"', "");
  let f = chrome.footer;
  h = h.replace(/(<a href="recursos\.html")/, current ? '$1 aria-current="page"' : "$1");
  return { header: prefixHrefs(h, up) + (chrome.scrim ? "\n    " + chrome.scrim : ""), footer: prefixHrefs(f, up) };
}

const RISK = "El trading conlleva riesgo. Contenido educativo, sin asesoramiento de inversión ni garantía de resultados.";

function relatedHtml(g, up) {
  const items = (g.related || []).map((r) => {
    if (r.kind === "guia") {
      const t = bySlug[r.slug]; if (!t) throw new Error("Relacionada inexistente: " + r.slug);
      return `<li><span class="rel__kind">Guía</span> <a href="${up}recursos/${t.slug}/">${esc(t.title)}</a></li>`;
    }
    if (r.kind === "clase") {
      const l = clases.lessons.find((x) => x.id === r.id); if (!l) throw new Error("Clase inexistente: " + r.id);
      return `<li><span class="rel__kind">Clase</span> <a href="${up}clases.html#/l/${l.id}">${esc(l.title)}</a></li>`;
    }
    return `<li><span class="rel__kind">Libro</span> <span>${esc(r.title)} <span class="rel__note">(${esc(r.note)}, próximamente)</span></span></li>`;
  });
  return `<section class="guide-related" aria-labelledby="rel-t"><h2 id="rel-t">Para seguir</h2><ul>${items.join("")}</ul></section>`;
}

function guidePage(g) {
  const up = "../../";
  const free = g.access === "free";
  const url = SITE_URL ? `${SITE_URL}/recursos/${g.slug}/` : "";
  const ctx = { check: 0 };
  const c = chromeFor(up, true);
  const accessLabel = lab(TAX.access, g.access);
  let toc, body;
  if (g.glossary) {
    const sorted = [...terms].sort((a, b) => a.term.localeCompare(b.term, "es"));
    toc = `<ol>${[...new Set(sorted.map((t) => t.term[0].toUpperCase()))].map((l) => `<li><a href="#letra-${l}">${l}</a></li>`).join("")}</ol>`;
    let cur = "";
    body = `<dl class="glossary" data-glossary>` + sorted.map((t) => {
      const l = t.term[0].toUpperCase(); const head = l !== cur ? `<div class="glossary__letter" id="letra-${l}" aria-hidden="true">${l}</div>` : ""; cur = l;
      return head + `<div class="glossary__item" id="t-${t.id}"><dt>${esc(t.term)}</dt><dd>${esc(t.def)}</dd></div>`;
    }).join("") + `</dl>`;
  } else if (free) {
    toc = `<ol>${g.sections.map((s) => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join("")}</ol>`;
    body = g.sections.map((s) => sectionHtml(s, up, ctx)).join("");
  } else {
    toc = `<ol>${g.outline.map((t) => `<li><span class="toc__locked">${esc(t)}</span></li>`).join("")}</ol>`;
    body = `<div class="guide-teaser">${g.teaser.map((b) => block(b, up, ctx)).join("")}</div>
      <section class="guide-gate" data-guide-gate aria-labelledby="gate-t">
        <h2 id="gate-t">Esta guía es parte del ${esc(accessLabel.toLowerCase())}</h2>
        <p>Aquí termina el fragmento visible. El contenido completo se desbloquea al mejorar de plan.</p>
        <p class="guide-gate__list">Incluye: ${g.outline.map(esc).join(" · ")}.</p>
        <a class="btn btn--neon btn--pill" href="${up}planes.html">Ver planes</a>
      </section>
      <div data-guide-body data-content-endpoint="/api/guias/${g.slug}" hidden></div>`;
  }
  const ld = free ? `
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.description,
    inLanguage: "es", dateModified: g.updated, datePublished: g.updated,
    author: { "@type": "Organization", name: "Triarc Global Academy" }, publisher: { "@type": "Organization", name: "Triarc Global Academy" },
    isAccessibleForFree: true, ...(url ? { mainEntityOfPage: url } : {})
  })}</script>` : "";
  const robots = free ? "" : `\n  <meta name="robots" content="noindex,follow">`;
  const canon = url && free ? `\n  <link rel="canonical" href="${url}">\n  <meta property="og:url" content="${url}">` : "";
  return `<!DOCTYPE html>
<html lang="es-PE">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(g.title)} | Recursos | Triarc Global Academy</title>
  <meta name="description" content="${esc(g.description)}">${robots}${canon}
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(g.title)}">
  <meta property="og:description" content="${esc(g.description)}">
  <meta name="theme-color" content="#0D0E11">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;700&display=swap">
  <link rel="stylesheet" href="${up}style.css?v=${V}">
  <link rel="stylesheet" href="${up}print.css?v=${V}" media="print">
  <script src="${up}plans-config.js?v=20261219a"></script>
  <script src="${up}recursos-data.js?v=${V}" defer></script>
  <script src="${up}script.js?v=20261223a" defer></script>${ld}
</head>
<body>
  <a class="skip-link" href="#contenido">Saltar al contenido</a>
  <div class="read-progress" aria-hidden="true"><div class="read-progress__bar" data-read-progress></div></div>

  ${c.header}

  <main id="contenido" class="guide" data-guide data-slug="${g.slug}" data-access="${g.access}" data-category="${g.category}">
    <nav class="guide-crumbs" aria-label="Ruta"><a href="${up}recursos.html">Recursos</a><span aria-hidden="true"> / </span><span>${esc(lab(TAX.categories, g.category))}</span></nav>
    <header class="guide-head">
      <p class="guide-kicker">${esc(lab(TAX.types, g.type))} · <span class="guide-access guide-access--${g.access}">${esc(accessLabel)}</span></p>
      <h1>${esc(g.title)}</h1>
      <p class="guide-lede">${inline(g.intro, up)}</p>
      <ul class="guide-meta">
        <li><span class="guide-meta__k">Nivel</span> ${esc(lab(TAX.levels, g.level))}</li>
        <li><span class="guide-meta__k">Lectura</span> ${g.readMin} min</li>
        <li><span class="guide-meta__k">Actualizada</span> <time datetime="${g.updated}">${fmtDate(g.updated)}</time></li>
      </ul>
      <div class="guide-actions" data-guide-actions>
        <button type="button" class="btn btn--outline-neon btn--pill" data-guide-save aria-pressed="false"><span data-guide-save-label>Guardar para después</span></button>
        <button type="button" class="btn btn--outline-neon btn--pill" data-guide-read aria-pressed="false"><span data-guide-read-label>Marcar como leída</span></button>
        <button type="button" class="btn btn--outline-neon btn--pill" data-guide-print${free ? "" : " hidden"}>Imprimir o guardar en PDF</button>
      </div>
      <p class="edu-note" role="note">${RISK}</p>
    </header>
    <div class="guide-layout">
      <aside class="guide-toc" aria-label="Índice de la guía">
        <p class="guide-toc__title">En esta guía</p>
        <nav data-toc>${toc}</nav>
      </aside>
      <article class="guide-body" data-guide-article>${body}
      </article>
    </div>
    ${relatedHtml(g, up)}
    <p class="guide-disclaimer">${RISK}</p>
  </main>

  ${c.footer}
</body>
</html>
`;
}

function cardHtml(g, up, n) {
  const kw = [g.title, g.summary, lab(TAX.categories, g.category), lab(TAX.types, g.type)].join(" ");
  const locked = g.access !== "free";
  return `<li class="rec-card" data-card data-slug="${g.slug}" data-category="${g.category}" data-level="${g.level}" data-type="${g.type}" data-access="${g.access}" data-keywords="${esc(kw.toLowerCase())}">
  <p class="rec-card__tags"><span class="rec-tag">${esc(lab(TAX.categories, g.category))}</span><span class="rec-tag">${esc(lab(TAX.types, g.type))}</span></p>
  <h3 class="rec-card__title"><a href="${up}recursos/${g.slug}/">${n ? `<span class="rec-card__n" aria-hidden="true">${String(n).padStart(2, "0")}</span>` : ""}${esc(g.title)}</a></h3>
  <p class="rec-card__summary">${esc(g.summary)}</p>
  <ul class="rec-card__meta"><li>${esc(lab(TAX.levels, g.level))}</li><li>${g.readMin} min</li><li><time datetime="${g.updated}">Act. ${fmtDate(g.updated)}</time></li></ul>
  <p class="rec-card__foot"><span class="rec-access rec-access--${g.access}">${locked ? "Con " : ""}${esc(lab(TAX.access, g.access)).replace("Plan ", "plan ").replace(/^Libre$/, "Libre")}</span><span class="rec-card__read" data-card-read hidden>Leída</span>
  <button type="button" class="rec-card__save" data-card-save aria-pressed="false" aria-label="Guardar para después: ${esc(g.title)}"><span data-card-save-label>Guardar</span></button></p>
</li>`;
}

mkdirSync(join(ROOT, "recursos"), { recursive: true });
for (const g of guides) {
  const dir = join(ROOT, "recursos", g.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), guidePage(g));
}

let rec = readFileSync(join(ROOT, "recursos.html"), "utf8");
const swap = (name, html) => {
  const a = `<!--${name}:start-->`, b = `<!--${name}:end-->`;
  const i = rec.indexOf(a), j = rec.indexOf(b);
  if (i < 0 || j < 0) throw new Error("Falta marcador " + name);
  rec = rec.slice(0, i + a.length) + "\n" + html + "\n" + rec.slice(j);
};
swap("featured", guides.filter((g) => g.recommended).map((g, n) => cardHtml(g, "", n + 1)).join("\n"));
swap("cards", guides.map((g) => cardHtml(g, "", 0)).join("\n"));
rec = rec.replace(/(<span data-rec-total>)\d+(<\/span>)/, `$1${guides.length}$2`);
writeFileSync(join(ROOT, "recursos.html"), rec);

const pub = guides.map((g) => ({
  slug: g.slug, title: g.title, type: g.type, category: g.category, level: g.level, access: g.access,
  readMin: g.readMin, updated: g.updated, recommended: !!g.recommended, order: g.order, summary: g.summary
}));
writeFileSync(join(ROOT, "recursos-data.js"),
`/* Generado por tools/build-guias.mjs desde guias-fuente/. No editar a mano. Solo metadatos de las guias; el contenido de pago no se incluye. */
window.GAMMA_RECURSOS = ${JSON.stringify({
  version: 1,
  planOrder: ["free", "pro", "vip"],
  currentPlan: null,
  progress: { store: "local", key: "gamma.recursos.v1", shape: { saved: ["slug"], read: { slug: "ISO-8601" }, checks: { slug: [0] } } },
  contentEndpoint: "/api/guias/{slug}",
  taxonomy: TAX,
  guides: pub,
  terms: terms.map((t) => ({ id: t.id, term: t.term, def: t.def }))
}, null, 2)};
`);

if (SITE_URL) {
  const urls = [`${SITE_URL}/recursos.html`, ...guides.filter((g) => g.access === "free").map((g) => `${SITE_URL}/recursos/${g.slug}/`)];
  writeFileSync(join(ROOT, "sitemap-recursos.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${u}</loc><lastmod>${guides[0].updated}</lastmod></url>`).join("\n") + `\n</urlset>\n`);
} else console.warn("SITE_URL sin definir: sin canonical ni sitemap-recursos.xml");
console.log("guias:", guides.length);
