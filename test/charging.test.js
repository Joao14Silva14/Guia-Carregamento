import test from "node:test";
import assert from "node:assert/strict";
import { BRANDS } from "../src/engine.js";
import { energy, cost, minutes, effectivePower, nightFit, familyCharging, catalog, catalogSummary, vazioSpan, POINTS, hasSpecs, SPECS } from "../src/charging.js";
import { parseEvdb, isBlocked } from "../scripts/evdb-parse.mjs";
import { targets, readCsv, siteSpecs, specsModule, PRIORITY } from "../scripts/fetch-evdb.mjs";
import SAMPLE from "./fixtures/ev-specs.sample.js";

const P = Object.fromEntries(POINTS.map(p => [p.key, p]));
const fam = (b, f) => { const B = BRANDS.find(x => x.name === b); return [B, B.families.find(x => x.name === f)]; };

test("formulas da proposta: 60 kWh uteis -> 36 kWh, 3,93 €, 9 h 45 / 4 h 50 / 3 h 15", () => {
  assert.equal(energy(60), 36);
  assert.equal(cost(60), 3.93);
  assert.equal(minutes(60, 3.7), 585);
  assert.equal(minutes(60, 7.4), 290);
  assert.equal(minutes(60, 11), 195);
});

test("potencia efetiva: a mais baixa entre o carro e o ponto; monofasico em 11 kW carrega a 3,7 kW", () => {
  assert.deepEqual(effectivePower({ home: { "1x32": 7.4 } }, P["1x32"]), { kw: 7.4, estimate: false });
  assert.deepEqual(effectivePower({ home: { "3x16": 22 } }, P["3x16"]), { kw: 11, estimate: false });
  assert.deepEqual(effectivePower({ home: {}, acKW: 7.4, phases: 1 }, P["3x16"]), { kw: 3.7, estimate: true });
  assert.deepEqual(effectivePower({ home: {}, acKW: 6.6, phases: 1 }, P["1x32"]), { kw: 6.6, estimate: true });
  assert.equal(effectivePower({ home: {} }, P["1x32"]), null);
});

test("cabe numa noite: 7 h / 10 h com as horas de 2026 e de 2027", () => {
  for (const day of ["2026-12-03", "2027-01-15"]) {
    assert.deepEqual(vazioSpan(day), { diario: 600, semanal: 420 });
    assert.equal(nightFit(420, day), "night");
    assert.equal(nightFit(425, day), "dailyNight");
    assert.equal(nightFit(600, day), "dailyNight");
    assert.equal(nightFit(605, day), "more");
  }
});

test("resumo do modelo: intervalo entre versoes, estimativas e ligacoes de versoes sem ID", () => {
  const [byd, seal] = fam("BYD", "SEAL");
  const s = familyCharging(byd, seal, SAMPLE, "2026-12-03");
  assert.equal(s.rows.length, 3);
  assert.deepEqual(s.cost, [3.93, 5.25]);
  assert.deepEqual(s.time, [290, 390]);
  assert.equal(s.fit, "night");
  assert.equal(s.estimate, false);
  assert.equal(s.checkedAt, "2026-12-01");
  const [dacia, spring] = fam("Dacia", "Spring");
  const d = familyCharging(dacia, spring, SAMPLE, "2026-12-03");
  assert.equal(d.onePhase, true);
  assert.equal(d.estimate, true, "Spring 80 sem tabela: tempo estimado");
  assert.equal(d.rows.find(r => r.id === 3729).times["3x16"].kw, 3.7);
  const [renault, zoe] = fam("Renault", "ZOE");
  assert.equal(familyCharging(renault, zoe, SAMPLE, "2026-12-03").rows[0].id, 1205, "versao antiga ligada por specs.links");
  const [bmw, ix3] = [BRANDS.find(b => b.name === "BMW"), BRANDS.find(b => b.name === "BMW").families.find(f => f.name !== "iX1")];
  assert.equal(familyCharging(bmw, ix3, SAMPLE, "2026-12-03"), null, "sem dados: o bloco nao aparece");
});

test("catalogo das paginas de custo e tempo", () => {
  const list = catalog(BRANDS, SAMPLE, "2026-12-03");
  assert.deepEqual(list.map(x => x.brand.name + " " + x.family.name), ["BMW iX1", "BYD SEAL", "Dacia Spring", "Renault ZOE"]);
  const s = catalogSummary(list);
  assert.equal(s.models, 4);
  assert.deepEqual(s.cost, [1.64, 5.25]);
  assert.equal(s.most, "night");
  assert.equal(catalogSummary([]), null);
});

test("site publicado sem dados: nada de custo nem tempo", () => {
  assert.equal(hasSpecs(SAMPLE), true);
  assert.equal(hasSpecs({ cars: {} }), false);
  assert.equal(typeof hasSpecs(SPECS), "boolean");
});

test("leitor da EV Database (HTML sintetico) e deteção de bloqueio", () => {
  const html = `<html><head><title>BMW iX1 eDrive20 price and specifications - EV Database</title>
  <link rel="canonical" href="https://ev-database.org/car/3458/BMW-iX1-eDrive20"></head><body><h1>BMW iX1 eDrive20</h1>
  <table><tr><td>Useable Capacity</td><td>64.8 kWh</td></tr><tr><td>Charge Power</td><td>11 kW AC</td></tr></table>
  <table><tr><th>Charging Point</th><th>Power</th><th>Max. Power</th><th>Time</th><th>Rate</th></tr>
  <tr><td>Wall Plug (2.3 kW)</td><td>230V / 1x10A</td><td>2.3 kW</td><td>32h45m</td><td>8 km/h</td></tr>
  <tr><td>1-phase 16A (3.7 kW)</td><td>230V / 1x16A</td><td>3.7 kW</td><td>20h15m</td><td>13 km/h</td></tr>
  <tr><td>1-phase 32A (7.4 kW)</td><td>230V / 1x32A</td><td>7.4 kW</td><td>10h15m</td><td>26 km/h</td></tr>
  <tr><td>3-phase 16A (11 kW)</td><td>400V / 3x16A</td><td>11 kW</td><td>6h45m</td><td>38 km/h</td></tr></table></body></html>`;
  const p = parseEvdb(html);
  assert.equal(p.title, "BMW iX1 eDrive20");
  assert.equal(p.canonicalId, 3458);
  assert.equal(p.usableKWh, 64.8);
  assert.equal(p.acKW, 11);
  assert.equal(p.phases, 3);
  assert.deepEqual(p.home, { plug: 2.3, "1x16": 3.7, "1x32": 7.4, "3x16": 11 });
  assert.deepEqual(p.missing, []);
  assert.equal(isBlocked("<h1>Request blocked</h1> anomalies detected"), true);
  assert.equal(isBlocked(html), false);
});

test("script de recolha: alvos, CSV e ficheiro do site", () => {
  const { list, links } = targets(readCsv("\uFEFF# nota\nmarca;modelo;versao;evdb_id;nota\nRenault;ZOE;ZOE (2013–2024);1205;teste\nX;Y;Z;1;inexistente\n"));
  assert.equal(new Set(list.map(t => t.id)).size, list.length, "um pedido por ID");
  assert.ok(list.length >= 656);
  assert.deepEqual(links["Renault|ZOE|ZOE (2013–2024)"], [1205]);
  assert.equal(PRIORITY.length, 14);
  const site = siteSpecs({ source: "s", fetchedAt: "2026-12-01", links: {}, cars: {
    1: { usableKWh: 50, acKW: 11, phases: 3, home: { plug: 2.3, "1x16": 3.7, "3x32": 22 }, url: "u", missing: ["x"], consumptionWhKm: 150 },
    2: { usableKWh: null, home: {} } } });
  assert.deepEqual(Object.keys(site.cars), ["1"]);
  assert.deepEqual(site.cars[1], { title: null, usableKWh: 50, acKW: 11, phases: 3, home: { "1x16": 3.7 } });
  assert.match(specsModule(site), /^\/\/ Gerado por scripts\/fetch-evdb\.mjs[\s\S]*export default \{[\s\S]*\};\n$/);
});

test("listagem da EV Database: bateria, potência de série e fases deduzidas", async () => {
  const { parseList } = await import("../scripts/fetch-evdb.mjs");
  const cars = parseList("ID\tModelo\tCapacidade Útil da Bateria\tPotência de Carregamento AC\n1338\tKia e-Niro 64 kWh\t64.0 kWh\t7 kW / 11 kW\n3458\tBMW iX1 eDrive20 (MY26)\t65.2 kWh\t11 kW / 22 kW\n1070\tTesla Model S 75D\t72.5 kWh\t16.5 kW\n");
  assert.deepEqual([cars[1338].acKW, cars[1338].acOptKW, cars[1338].phases], [7, 11, 1]);
  assert.deepEqual([cars[3458].usableKWh, cars[3458].acKW, cars[3458].phases], [65.2, 11, 3]);
  assert.equal(cars[1070].phases, 3);
  assert.equal(Object.keys(cars).length, 3);
});
