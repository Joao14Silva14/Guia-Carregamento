/* Custo e tempo para carregar de 20 % a 80 % em casa, nas horas de vazio.
   Regras decididas: só 20–80 % da bateria útil; sem perdas (nem no custo nem no tempo); preço do vazio com IVA (src/offer.js);
   potência efetiva = a mais baixa entre a do carro (com as fases) e a da tomada ou wallbox.
   Dados dos carros: src/data/ev-specs.js (gerado por scripts/fetch-evdb.mjs). */
import { priceWithVat } from "./offer.js";
import { hoursAt } from "./hours.js";
import SPECS from "./data/ev-specs.js";

export { SPECS };
/* Sem dados recolhidos, o site não mostra custo nem tempo (regra da SIDN: sem dados, o bloco não aparece) */
export const hasSpecs = (specs = SPECS) => Object.keys((specs && specs.cars) || {}).length > 0;

export const SOC = { from: 0.2, to: 0.8 };
/* Pontos de carregamento mostrados no guia (chaves iguais às de scripts/evdb-parse.mjs) */
export const POINTS = [
  { key: "1x16", kw: 3.7, phases: 1, kind: "socket" },  /* tomada reforçada ou wallbox de 3,7 kW */
  { key: "1x32", kw: 7.4, phases: 1, kind: "wallbox" },
  { key: "3x16", kw: 11, phases: 3, kind: "wallbox" },
];
export const MAIN_POINT = "1x32"; /* valor do resumo: wallbox de 7,4 kW */

const round2 = x => Math.round(x * 100) / 100;
const range = xs => [Math.min(...xs), Math.max(...xs)];
export const energy = usable => Math.round(usable * (SOC.to - SOC.from) * 1000) / 1000;
export const cost = usable => round2(energy(usable) * priceWithVat());

/* Potência efetiva num ponto. estimate = true quando a EV Database não tem a linha desse ponto. */
export function effectivePower(spec, point) {
  const real = spec.home && spec.home[point.key];
  if (real != null) return { kw: Math.min(real, point.kw), estimate: false };
  if (spec.acKW == null) return null;
  const carMax = point.phases === 3 && spec.phases === 1 ? 3.7 : spec.acKW;
  return { kw: Math.min(carMax, point.kw), estimate: true };
}
/* Tempo em minutos, arredondado aos 5 min (como no exemplo da proposta: 4 h 50 min) */
export function minutes(usable, kw) { return Math.round((energy(usable) / kw) * 60 / 5) * 5; }

/* Duração do vazio em horas, lida do horário em vigor (não há horas escritas aqui) */
const toMin = hm => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
const span = ([s, e]) => ((toMin(e) - toMin(s) + 1440) % 1440) || 1440;
export function nightFit(mins, day) {
  const H = hoursAt(day);
  if (mins <= Math.min(span(H.diario), span(H.semanal))) return "night";      /* cabe numa noite de vazio */
  if (mins <= span(H.diario)) return "dailyNight";                            /* cabe numa noite no ciclo diário */
  return "more";                                                              /* precisa de mais de uma noite */
}

/* Ligação versão do guia → IDs da EV Database (versões antigas sem ID usam specs.links) */
export function idsFor(brand, family, version, specs) {
  if (version.id) return [version.id];
  return (specs.links && specs.links[[brand.name, family.name, version.name].join("|")]) || [];
}

/* Resumo de um modelo: uma linha por versão com dados e os intervalos de custo e de tempo */
export function familyCharging(brand, family, specs, day) {
  const rows = [], seen = new Set();
  for (const v of family.versions) {
    for (const id of idsFor(brand, family, v, specs)) {
      const s = specs.cars && specs.cars[id];
      if (!s || !s.usableKWh || seen.has(id)) continue;
      seen.add(id);
      const times = {};
      for (const p of POINTS) {
        const e = effectivePower(s, p);
        if (e) times[p.key] = { kw: e.kw, min: minutes(s.usableKWh, e.kw), estimate: e.estimate };
      }
      rows.push({ version: v.name, old: !!v.old, id, title: s.title, usableKWh: s.usableKWh, kwh: round2(energy(s.usableKWh)), cost: cost(s.usableKWh), times, phases: s.phases });
    }
  }
  if (!rows.length) return null;
  /* Versões com mais de um carro na EV Database (ex.: ZOE ZE40 e ZE50): mostrar o nome da EV Database */
  const count = {};
  rows.forEach(r => { count[r.version] = (count[r.version] || 0) + 1; });
  rows.forEach(r => { r.label = count[r.version] > 1 && r.title ? r.title : r.version; });
  const main = rows.map(r => r.times[MAIN_POINT]).filter(Boolean);
  const points = {};
  for (const p of POINTS) {
    const ts = rows.map(r => r.times[p.key]).filter(Boolean);
    if (ts.length) points[p.key] = { min: range(ts.map(t => t.min)), estimate: ts.some(t => t.estimate) };
  }
  return {
    rows, points,
    usable: range(rows.map(r => r.usableKWh)),
    cost: range(rows.map(r => r.cost)),
    time: main.length ? range(main.map(t => t.min)) : null,
    fit: main.length ? nightFit(Math.max(...main.map(t => t.min)), day) : null,
    estimate: rows.some(r => Object.values(r.times).some(t => t.estimate)),
    onePhase: rows.some(r => r.phases === 1),
    checkedAt: specs.fetchedAt || null,
  };
}

/* Todos os modelos com dados (páginas /quanto-custa/ e /quanto-tempo/), pela ordem do guia */
export function catalog(brands, specs, day) {
  const list = [];
  for (const b of brands) b.families.forEach((f, i) => {
    const sum = familyCharging(b, f, specs, day);
    if (sum) list.push({ brand: b, family: f, index: i, sum });
  });
  return list;
}
/* Intervalos para as respostas diretas e a frase «Na maioria dos carros…» */
export function catalogSummary(list) {
  if (!list.length) return null;
  const times = list.map(x => x.sum.time).filter(Boolean);
  const fits = { night: 0, dailyNight: 0, more: 0 };
  list.forEach(x => { if (x.sum.fit) fits[x.sum.fit]++; });
  const n = fits.night + fits.dailyNight + fits.more;
  const most = !n ? null : fits.night * 2 >= n ? "night" : (fits.night + fits.dailyNight) * 2 >= n ? "dailyNight" : "more";
  return {
    models: list.length,
    cost: [Math.min(...list.map(x => x.sum.cost[0])), Math.max(...list.map(x => x.sum.cost[1]))],
    time: times.length ? [Math.min(...times.map(t => t[0])), Math.max(...times.map(t => t[1]))] : null,
    fits, most,
  };
}
/* Duração das horas de vazio (em minutos) para a secção «Cabe nas horas de vazio?» */
export function vazioSpan(day) {
  const H = hoursAt(day);
  return { diario: span(H.diario), semanal: span(H.semanal) };
}

/* Catálogo do site (dados de src/data/ev-specs.js), guardado por dia: as horas de vazio entram no «cabe numa noite» */
const catalogCache = new Map();
export function siteCatalog(brands, day) {
  if (!catalogCache.has(day)) {
    const list = catalog(brands, SPECS, day);
    catalogCache.set(day, { list, summary: catalogSummary(list) });
  }
  return catalogCache.get(day);
}
