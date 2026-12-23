import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const load = (f, k) => { const w = {}; new Function("window", readFileSync(join(ROOT, f), "utf8"))(w); return w[k]; };
const M = load("metodo-data.js", "GAMMA_METODO");
const PLANS = load("plans-config.js", "GAMMA_PLANS");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const L = M.labels;
const mod = (id) => M.modules.find((m) => m.id === id);
const mentor = (id) => M.mentors.find((m) => m.id === id);
const pillar = (id) => M.pillars.find((p) => p.id === id);
const planName = (id) => (PLANS.plans[id] || {}).name || M.planNames[id] || id;

const AV = {
  squares: '<rect x="8" y="8" width="48" height="48" rx="6" class="av-a"/><rect x="18" y="18" width="28" height="28" rx="4" class="av-b"/><rect x="27" y="27" width="10" height="10" rx="2" class="av-c"/>',
  steps: '<path d="M8 52 H24 V38 H38 V24 H56 V52 Z" class="av-a"/><path d="M8 52 H24 V38 H38 V24" class="av-b" fill="none"/><circle cx="47" cy="14" r="5" class="av-c"/>',
  hex: '<path d="M32 6 L55 19 V45 L32 58 L9 45 V19 Z" class="av-a"/><path d="M32 18 L45 25.5 V38.5 L32 46 L19 38.5 V25.5 Z" class="av-b" fill="none"/><circle cx="32" cy="32" r="4" class="av-c"/>'
};
const avatar = (m) => `<svg class="mentor-avatar mentor-avatar--${esc(m.avatar)}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${AV[m.avatar] || AV.squares}</svg>`;

const mentorChip = (m) => `<a class="mentor-chip" href="#mentor-${m.id}">${avatar(m)}<span><span class="mentor-chip__k">${esc(L.mentor)}</span> <span class="mentor-chip__alias">${esc(m.alias)}</span></span></a>`;

const path = `<section class="sec sec--graphite metodo-path" id="recorrido" aria-labelledby="path-title">
  <h2 id="path-title" class="sec__title">${esc(L.pathTitle)}</h2>
  <ol class="path-steps" data-metodo-path>
${M.modules.map((m) => {
  const mt = mentor(m.mentor);
  return `    <li class="path-step" id="modulo-${m.id}" data-module="${m.id}" data-step="${m.order}">
      <p class="path-step__kicker">${esc(L.module)} ${m.order} · ${esc(m.level)}</p>
      <h3 class="path-step__title">${esc(m.name)}</h3>
      ${mentorChip(mt)}
      <dl class="path-step__facts">
        <div><dt>${esc(L.audience)}</dt><dd>${esc(m.audience)}</dd></div>
        <div><dt>${esc(L.works)}</dt><dd><ul>${m.works.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></dd></div>
        <div><dt>${esc(L.skill)}</dt><dd><strong>${esc(m.skill.verb)}.</strong> ${esc(m.skill.text)}</dd></div>
      </dl>
      ${m.pillars.length ? `<p class="path-step__pillars"><span class="path-step__pk">${esc(L.pillars)}</span> ${m.pillars.map((p) => `<a class="pillar-chip" href="#${p}">${esc(pillar(p).name)}</a>`).join(" ")}</p>` : ""}
      <p class="path-step__access"><span class="plan-chip">${esc(L.from)} ${esc(planName(m.minPlan))}</span>${m.accessNote ? ` <span class="path-step__access-note">${esc(m.accessNote)}</span>` : ""}</p>
    </li>`;
}).join("\n")}
  </ol>
</section>`;

const pillars = `<section class="sec sec--bone metodo-pillars" id="pilares" aria-labelledby="pillars-title">
  <h2 id="pillars-title" class="sec__title">${esc(L.pillarsTitle)}</h2>
  <p class="sec__lede">${esc(L.pillarsLede)}</p>
  <ol class="pillar-list" data-metodo-pillars>
${M.pillars.map((p, n) => { const m = mod(p.module); return `    <li class="pillar-item" id="${p.id}" data-pillar="${p.id}" data-module="${m.id}">
      <span class="pillar-item__n" aria-hidden="true">${n + 1}</span>
      <h3 class="pillar-item__title">${esc(p.name)}</h3>
      <p class="pillar-item__short">${esc(p.short)}</p>
      <p class="pillar-item__where">${esc(L.worksIn)} <a href="#modulo-${m.id}">${esc(L.module)} ${m.order} · ${esc(m.name)}</a></p>
    </li>`; }).join("\n")}
  </ol>
</section>`;

const mentors = `<section class="sec sec--graphite metodo-mentors" id="mentores" aria-labelledby="mentors-title">
  <h2 id="mentors-title" class="sec__title">${esc(L.mentorsTitle)}</h2>
  <ul class="mentor-grid" data-metodo-mentors>
${M.mentors.map((m) => { const md = mod(m.module); return `    <li class="mentor-card" id="mentor-${m.id}" data-mentor="${m.id}">
      ${avatar(m)}
      <h3 class="mentor-card__alias">${esc(m.alias)}</h3>
      <p class="mentor-card__spec">${esc(m.specialty)}</p>
      <p class="mentor-card__line">${esc(m.line)}</p>
      <p class="mentor-card__module"><a href="#modulo-${md.id}">${esc(L.module)} ${md.order} · ${esc(md.name)}</a></p>
    </li>`; }).join("\n")}
  </ul>
  <p class="sec__note">${esc(M.mentorsNote)}</p>
</section>`;

const PS = M.plansSection;
function cell(v, f, plan) {
  if (v === true) return `<td data-plan="${plan}" data-has="true"><span class="has-yes" aria-hidden="true">✓</span><span class="sr-only">${esc(L.included)}</span></td>`;
  if (v === false) return `<td data-plan="${plan}" data-has="false"><span class="has-no" aria-hidden="true">–</span><span class="sr-only">${esc(L.notIncluded)}</span></td>`;
  return `<td data-plan="${plan}" data-has="text">${esc(v)}${f.limit && plan === "vip" ? ` · <span data-plan-limit="${f.limit}">${esc(PLANS.limits[f.limit] || "")}</span> al mes` : ""}</td>`;
}
const table = `<section class="sec sec--bone metodo-plans" id="planes-acceso" aria-labelledby="plans-title">
  <h2 id="plans-title" class="sec__title">${esc(PS.title)}</h2>
  <p class="sec__lede">${esc(PS.lede)}</p>
  <div class="table-wrap" role="region" aria-label="${esc(PS.title)}" tabindex="0">
  <table class="plans-matrix" data-metodo-plans>
    <caption class="sr-only">${esc(PS.title)}</caption>
    <thead><tr><th scope="col">${esc(PS.rowHeader)}</th>${PS.plans.map((p) => `<th scope="col" data-plan-ref="${p}"><span class="plans-matrix__name" data-plan-field="name">${esc(planName(p))}</span> <span class="plans-matrix__price"><span data-plan-field="amount">${esc(PLANS.plans[p].amount)}</span> <span data-plan-field="unit"${PLANS.plans[p].unit ? "" : " hidden"}>${esc(PLANS.plans[p].unit)}</span></span></th>`).join("")}</tr></thead>
    <tbody>
${PS.features.map((f) => `      <tr><th scope="row">${esc(f.label)}${f.detail ? `<span class="plans-matrix__detail">${esc(f.detail)}</span>` : ""}</th>${PS.plans.map((p) => cell(f[p], f, p)).join("")}</tr>`).join("\n")}
    </tbody>
  </table>
  </div>
  <p class="sec__note">${esc(PS.note)}</p>
  <div class="metodo-cta">
    <a class="btn btn--outline-neon btn--pill" href="index.html#clase-muestra">${esc(PS.ctaSample)}</a>
    <a class="btn btn--primary btn--pill" href="planes.html">${esc(PS.ctaPlans)}</a>
  </div>
</section>`;

const head = `<section class="sec sec--graphite metodo-head" aria-labelledby="metodo-h1">
  <p class="sec__label">${esc(M.head.label)}</p>
  <h1 id="metodo-h1" class="sec__title">${esc(M.head.title)}</h1>
  <p class="sec__lede">${esc(M.head.lede)}</p>
  <p class="edu-note" role="note">${esc(M.head.note)}</p>
</section>`;

const out = [head, path, pillars, mentors, table].join("\n\n");
const file = join(ROOT, "metodo.html");
let html = readFileSync(file, "utf8");
const a = "<!--metodo:start-->", b = "<!--metodo:end-->";
html = html.slice(0, html.indexOf(a) + a.length) + "\n" + out + "\n    " + html.slice(html.indexOf(b));
writeFileSync(file, html);
console.log("metodo.html regenerado");
