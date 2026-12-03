// Recolhe da EV Database os dados de bateria e carregamento AC dos carros do guia
// e gera src/data/ev-specs.js (usado pelo site) e docs/ev-specs-revisao.csv (revisão no Excel).
//
// Uso (Node.js 22, na raiz do projeto):
//   node scripts/fetch-evdb.mjs --limit=20          primeiro lote de teste (20 páginas)
//   node scripts/fetch-evdb.mjs                     todas as páginas que faltam (retoma onde parou)
//   node scripts/fetch-evdb.mjs --from-dir=pasta    sem internet: lê páginas guardadas à mão (Ctrl+S) nessa pasta
//   node scripts/fetch-evdb.mjs --offline           só volta a gerar o JSON e o CSV a partir da cache
//   node scripts/fetch-evdb.mjs --from-list=docs/ev-database-listagem.txt   sem internet: usa uma listagem da EV Database
//        (ID, modelo, bateria útil, potência AC; separada por tabulações). Opção: --date=2026-12-03 (dia da consulta)
// Opções: --delay=20 (segundos entre pedidos, mínimo 10) · --only=bmw,renault · --ids=3458,1205 · --refresh
//
// Regras: um pedido de cada vez, com pausa aleatória; páginas guardadas em .cache/evdb/ (nunca se pedem duas vezes);
// pára logo que a EV Database bloquear ou responder com erro, sem insistir. Ver INSTRUCOES.md, secção «Dados EV Database».
import { mkdir, readFile, writeFile, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BRANDS, evUrl } from "../src/engine.js";
import ROUTES from "../src/data/routes.js";
import { parseEvdb, isBlocked } from "./evdb-parse.mjs";
import { familyCharging, POINTS } from "../src/charging.js";

/* fileURLToPath: caminhos corretos também no Windows (C:\...) */
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CACHE = join(ROOT, ".cache", "evdb");
const OUT_JSON = join(ROOT, "src", "data", "ev-specs.js");
const OUT_CSV = join(ROOT, "docs", "ev-specs-revisao.csv");
const EXTRA = join(ROOT, "docs", "evdb-ids-extra.csv");
const MANUAL = join(ROOT, "docs", "ev-specs-manual.csv");
/* Modelos com volume de pesquisa no Excel da SIDN: revisão manual obrigatória */
export const PRIORITY = ["bmw/i3", "byd/atto-3", "byd/dolphin", "byd/seal", "dacia/spring", "jaguar/i-pace", "kia/ev6", "kia/niro-ev", "nissan/leaf", "porsche/taycan", "renault/zoe", "tesla/model-3", "toyota/bz4x", "volvo/ex30"];

const arg = (name, def = null) => { const a = process.argv.find(x => x.startsWith("--" + name)); return a ? (a.includes("=") ? a.split("=").slice(1).join("=") : true) : def; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slugOf = (b, i) => ROUTES[b.name].s + "/" + ROUTES[b.name].f[i][0];

/* CSV com ponto e vírgula (Excel em português) */
export function readCsv(txt) {
  const lines = txt.replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim() && !l.startsWith("#"));
  if (!lines.length) return [];
  const head = lines[0].split(";").map(h => h.trim());
  return lines.slice(1).map(l => Object.fromEntries(l.split(";").map((c, i) => [head[i], c.trim()])));
}
const csvCell = v => { const s = v == null ? "" : String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const pt = (x, d = 1) => (x == null ? "" : x.toFixed(d).replace(".", ","));
const hm = m => (m == null ? "" : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`);

/* Ficheiro do site: só os campos usados nas contas (o resto fica no CSV de revisão), para não pesar na página */
export function siteSpecs(specs) {
  const cars = {};
  for (const [id, c] of Object.entries(specs.cars)) {
    if (c.usableKWh == null) continue;
    const home = Object.fromEntries(Object.entries(c.home || {}).filter(([k]) => POINTS.some(p => p.key === k)));
    cars[id] = { title: c.title || null, usableKWh: c.usableKWh, acKW: c.acKW ?? null, phases: c.phases ?? null };
    if (Object.keys(home).length) cars[id].home = home; /* sem tabela da EV Database: tempo estimado a partir da potência AC */
  }
  return { source: specs.source, fetchedAt: specs.fetchedAt, cars, links: specs.links };
}

/* Módulo JavaScript (e não .json) para funcionar igual no Vite, no pré-render e nos testes do Node */
export const specsModule = specs => "// Gerado por scripts/fetch-evdb.mjs: não editar à mão (correções em docs/ev-specs-manual.csv).\n" +
  "// Dados de bateria e carregamento AC: EV Database (ev-database.org). Ver INSTRUCOES.md, secção «Dados EV Database».\n" +
  "export default " + JSON.stringify(specs, null, 1) + ";\n";

/* Listagem da EV Database (uma linha por carro: ID, modelo, bateria útil, potência AC), separada por tabulações ou «;».
   A potência AC pode ter duas opções («11 kW / 22 kW»): usa-se a de série (a primeira).
   Fases deduzidas da potência de série: até 7,4 kW = monofásico; 11 kW ou mais = trifásico. */
export function parseList(txt) {
  const num = s => { const m = String(s || "").replace(",", ".").match(/\d+(?:\.\d+)?/g); return m ? m.map(Number) : []; };
  const cars = {};
  for (const line of txt.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const c = line.split(line.includes("\t") ? "\t" : ";").map(x => x.trim());
    const id = +c[0];
    if (!id || c.length < 4) continue; /* cabeçalho ou linha vazia */
    const usable = num(c[2])[0], ac = num(c[3]);
    cars[id] = {
      id, title: c[1] || null, usableKWh: usable ?? null,
      acKW: ac.length ? ac[0] : null, acOptKW: ac.length > 1 ? Math.max(...ac) : null,
      phases: ac.length ? (ac[0] >= 11 ? 3 : 1) : null, phasesInferred: true, home: {},
      missing: [usable == null && "usableKWh", !ac.length && "acKW"].filter(Boolean),
    };
  }
  return cars;
}

/* Lista de páginas a recolher: versões com ID + versões antigas ligadas em docs/evdb-ids-extra.csv */
export function targets(extraRows = []) {
  const list = [], links = {};
  for (const b of BRANDS) b.families.forEach((f, i) => {
    for (const v of f.versions) if (v.id) list.push({ id: v.id, url: evUrl(b, v), brand: b.name, family: f.name, version: v.name, slug: slugOf(b, i) });
  });
  for (const r of extraRows) {
    const id = +r.evdb_id; if (!id) continue;
    const b = BRANDS.find(x => x.name === r.marca); const f = b && b.families.find(x => x.name === r.modelo); const v = f && f.versions.find(x => x.name === r.versao);
    if (!v) { console.warn(`! evdb-ids-extra.csv: versão não encontrada no guia: ${r.marca} | ${r.modelo} | ${r.versao}`); continue; }
    const key = [b.name, f.name, v.name].join("|");
    (links[key] = links[key] || []).push(id);
    if (!list.some(t => t.id === id)) list.push({ id, url: `https://ev-database.org/car/${id}/`, brand: b.name, family: f.name, version: v.name, slug: slugOf(b, b.families.indexOf(f)) });
  }
  return { list, links };
}

async function fetchPage(t) {
  const res = await fetch(t.url, {
    headers: { "User-Agent": "GoldenergyGuiaCarregamento/1.0 (recolha pontual, um pedido de cada vez)", "Accept": "text/html", "Accept-Language": "en" },
    redirect: "follow",
  });
  const html = await res.text();
  if (res.status === 429 || res.status === 403 || isBlocked(html)) return { stop: `a EV Database bloqueou ou limitou os pedidos (HTTP ${res.status})` };
  if (!res.ok) return { error: `HTTP ${res.status}` };
  return { html };
}

async function main() {
  const extraRows = existsSync(EXTRA) ? readCsv(await readFile(EXTRA, "utf8")) : [];
  const manualRows = existsSync(MANUAL) ? readCsv(await readFile(MANUAL, "utf8")) : [];
  let { list, links } = targets(extraRows);
  const only = arg("only"), ids = arg("ids");
  if (only) { const set = String(only).split(","); list = list.filter(t => set.includes(t.slug.split("/")[0])); }
  if (ids) { const set = String(ids).split(",").map(Number); list = list.filter(t => set.includes(t.id)); }
  await mkdir(CACHE, { recursive: true });

  /* 1. Páginas guardadas à mão (Ctrl+S → «Página Web, só HTML») */
  const dir = arg("from-dir");
  if (dir) {
    let n = 0;
    for (const f of await readdir(resolve(String(dir)))) {
      if (!/\.html?$/i.test(f)) continue;
      const html = await readFile(join(resolve(String(dir)), f), "utf8");
      const id = parseEvdb(html).canonicalId || +(/(\d+)/.exec(f) || [])[1];
      if (!id) { console.warn(`! ${f}: não encontrei o ID da EV Database (o nome do ficheiro deve ter o número, ex.: 1205.html)`); continue; }
      await writeFile(join(CACHE, id + ".html"), html); n++;
    }
    console.log(`${n} páginas copiadas para a cache.`);
  }

  /* 2. Recolha pela internet, uma página de cada vez */
  const fromList = arg("from-list");
  if (!dir && !arg("offline") && !fromList) {
    const delay = Math.max(10, +arg("delay", 20)) * 1000;
    const limit = +arg("limit", 0) || Infinity;
    const todo = list.filter(t => arg("refresh") || !existsSync(join(CACHE, t.id + ".html")));
    console.log(`${list.length} páginas no guia · ${list.length - todo.length} já em cache · ${Math.min(todo.length, limit)} a recolher agora (pausa média ${delay / 1000 + 5} s).`);
    let done = 0, checked = false;
    for (const t of todo.slice(0, limit)) {
      const r = await fetchPage(t);
      if (r.stop) { console.error(`\n■ Parei: ${r.stop}. Não volte a tentar hoje. Alternativa: guardar as páginas à mão e usar --from-dir (ver INSTRUCOES.md).`); break; }
      if (r.error) { console.warn(`! ${t.id} ${t.brand} ${t.version}: ${r.error}`); }
      else {
        const p = parseEvdb(r.html);
        /* Verificação na primeira página: se a leitura falhar, a página da EV Database mudou e o script tem de ser ajustado */
        if (!checked) {
          checked = true;
          console.log(`  1.ª página: «${p.title}» · bateria útil ${p.usableKWh} kWh · AC ${p.acKW} kW · casa ${JSON.stringify(p.home)}`);
          if (p.usableKWh == null || Object.keys(p.home).length === 0) {
            await writeFile(join(ROOT, "evdb-exemplo.html"), r.html);
            console.error("■ Não consegui ler a bateria ou a tabela de carregamento. Guardei a página em evdb-exemplo.html: envie-a para ajustar o leitor.");
            process.exit(1);
          }
        }
        await writeFile(join(CACHE, t.id + ".html"), r.html);
        done++;
        process.stdout.write(`\r  ${done}/${Math.min(todo.length, limit)} · ${t.brand} ${t.version}`.padEnd(80));
      }
      await sleep(delay + Math.random() * 10000);
    }
    console.log(`\n${done} páginas novas.`);
  }

  /* 3. JSON para o site e CSV para revisão */
  /* Data de consulta = dia da página mais antiga em cache (o «i» do site mostra-a; não muda ao gerar de novo com --offline) */
  let fetchedAt = null;
  const cars = {};
  if (fromList) {
    /* Dados da listagem: data = --date ou dia em que o ficheiro foi guardado */
    const file = resolve(String(fromList));
    const listed = parseList(await readFile(file, "utf8"));
    const day = arg("date");
    fetchedAt = typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : (await stat(file)).mtime.toISOString().slice(0, 10);
    let n = 0;
    for (const t of list) {
      const c = listed[t.id];
      if (!c || cars[t.id]) continue;
      cars[t.id] = { ...c, url: t.url, source: "EV Database (listagem)" }; n++;
    }
    console.log(`Listagem: ${Object.keys(listed).length} carros · ${n} usados no guia · ${list.filter(t => !listed[t.id]).length} páginas do guia sem linha na listagem.`);
  }
  for (const t of fromList ? [] : list) {
    const file = join(CACHE, t.id + ".html");
    if (!existsSync(file)) continue;
    const day = (await stat(file)).mtime.toISOString().slice(0, 10);
    if (!fetchedAt || day < fetchedAt) fetchedAt = day;
    const p = parseEvdb(await readFile(file, "utf8"));
    cars[t.id] = { id: t.id, url: t.url, title: p.title, usableKWh: p.usableKWh, acKW: p.acKW, phases: p.phases, home: p.home, consumptionWhKm: p.consumptionWhKm, source: "EV Database", missing: p.missing };
  }
  /* Correções manuais (docs/ev-specs-manual.csv) têm prioridade sobre a EV Database */
  for (const r of manualRows) {
    const id = +r.evdb_id; if (!id) continue;
    const c = cars[id] = cars[id] || { id, url: `https://ev-database.org/car/${id}/`, title: r.titulo || null, home: {}, source: "manual", missing: [] };
    const n = k => (r[k] ? +r[k].replace(",", ".") : null);
    if (n("bateria_util_kwh") != null) c.usableKWh = n("bateria_util_kwh");
    if (n("ac_kw") != null) c.acKW = n("ac_kw");
    if (n("fases") != null) c.phases = n("fases");
    for (const k of ["1x16", "1x32", "3x16"]) if (n("p_" + k) != null) c.home[k] = n("p_" + k);
    c.reviewed = { by: r.revisto_por || "", on: r.data || "", source: r.fonte || "" };
    c.missing = c.missing.filter(m => !(m === "usableKWh" && c.usableKWh) && !(m === "acKW" && c.acKW) && !(m.startsWith("home.") && c.home[m.slice(5)] != null));
  }
  const specs = { source: "EV Database (ev-database.org)", fetchedAt, cars, links };
  await mkdir(join(ROOT, "src", "data"), { recursive: true });
  await writeFile(OUT_JSON, specsModule(siteSpecs(specs)));

  const head = ["Prioridade", "Marca", "Modelo", "Versão", "Antiga", "EVDB ID", "URL", "Título na EV Database", "Bateria útil (kWh)", "AC máx. (kW)", "Fases", ...POINTS.map(p => `Potência real ${pt(p.kw)} kW`), "Custo 20-80 % (€)", ...POINTS.map(p => `Tempo ${pt(p.kw)} kW`), "Alertas", "Revisto (nome/data)"];
  const out = [head];
  const urlById = new Map(list.map(t => [t.id, t.url]));
  let withData = 0, families = 0, famWithData = 0;
  for (const b of BRANDS) b.families.forEach((f, i) => {
    families++;
    const slug = slugOf(b, i), prio = PRIORITY.includes(slug) ? "SIM" : "";
    const sum = familyCharging(b, f, specs);
    if (sum) famWithData++;
    for (const v of f.versions) {
      const vids = v.id ? [v.id] : (links[[b.name, f.name, v.name].join("|")] || []);
      if (!vids.length) { out.push([prio, b.name, f.name, v.name, v.old ? "sim" : "", "", "", "", "", "", "", "", "", "", "", "", "", "", "SEM ID: indicar em docs/evdb-ids-extra.csv", ""]); continue; }
      for (const id of vids) {
        const c = cars[id], row = sum && sum.rows.find(r => r.id === id && r.version === v.name);
        const alerts = [];
        if (!c) alerts.push("por recolher");
        else {
          if (c.missing.length) alerts.push("falta: " + c.missing.join(", "));
          if (c.usableKWh != null && (c.usableKWh < 5 || c.usableKWh > 200)) alerts.push("bateria fora do normal");
          if (c.phases === 1) alerts.push("monofásico: em 11 kW carrega a 3,7 kW");
          if (c.phasesInferred) alerts.push("fases deduzidas da potência AC");
          if (c.acOptKW) alerts.push(`AC opcional ${pt(c.acOptKW)} kW (usado o de série)`);
          const words = v.name.toLowerCase().split(/[\s/()]+/).filter(w => w.length > 2 && !/^\d{4}/.test(w));
          if (c.title && words.length && !words.some(w => c.title.toLowerCase().includes(w))) alerts.push("título diferente da versão");
          if (row && Object.values(row.times).some(t => t.estimate)) alerts.push("tempo estimado (sem linha na EV Database)");
        }
        if (c && c.usableKWh) withData++;
        out.push([prio, b.name, f.name, v.name, v.old ? "sim" : "", id, c ? c.url : (urlById.get(id) || ""), c ? c.title : "", c ? pt(c.usableKWh) : "", c ? pt(c.acKW) : "", c ? c.phases || "" : "",
          ...POINTS.map(p => (c && c.home[p.key] != null ? pt(c.home[p.key]) : "")),
          row ? pt(row.cost, 2) : "", ...POINTS.map(p => (row && row.times[p.key] ? hm(row.times[p.key].min) : "")),
          alerts.join(" · "), c && c.reviewed ? `${c.reviewed.by} ${c.reviewed.on}`.trim() : ""]);
      }
    }
  });
  await writeFile(OUT_CSV, "\uFEFF" + out.map(r => r.map(csvCell).join(";")).join("\r\n") + "\r\n");
  console.log(`ev-specs.js: ${Object.keys(cars).length} carros com página, ${withData} com bateria útil · ${famWithData}/${families} modelos com custo e tempo.`);
  console.log(`Revisão: docs/ev-specs-revisao.csv (abrir no Excel; filtrar «Prioridade» = SIM e «Alertas»).`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
