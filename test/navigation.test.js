import test from "node:test";
import assert from "node:assert/strict";
import { BRANDS, GUIDES } from "../src/engine.js";
import { BASE } from "../src/base.js";
import { INITIAL, OTHER_HASH, fromHash, navFromPath, pathFor, hashFor, allRoutes, transition, guideKey } from "../src/navigation.js";

const move = (nav, type, options) => transition(nav, { ...options, type });
const bmw = BRANDS.find(b => b.name === "BMW");
const ix1 = bmw.families.findIndex(f => f.name === "iX1");
const bmwModels = move(INITIAL, "brand", { brand: "BMW" });
const bmwSchedule = move(bmwModels, "model", { family: ix1 });
const bmwWeekly = move(bmwSchedule, "cycle", { cycle: "semanal" });

test("veiculo, horario, passo e conclusao sao ecras distintos", () => {
  assert.equal(INITIAL.view, "vehicle");
  assert.equal(bmwModels.view, "models");
  assert.equal(bmwSchedule.view, "schedule");
  const first = move(bmwWeekly, "guide");
  assert.equal(first.view, "guide");
  assert.equal(first.step, 0);
  const done = move(move(first, "step", { step: 1 }), "done");
  assert.equal(done.view, "done");
  assert.equal(move(done, "guide", { restart: true }).step, 0);
  const back = move(done, "vehicle");
  assert.equal(back.view, "models");
  assert.equal(back.family, -1);
  assert.equal(back.cycle, "semanal");
});

test("alterar ciclo no meio do guia preserva modelo e passo", () => {
  const edit = move(move(bmwWeekly, "step", { step: 2 }), "schedule");
  const next = move(move(edit, "cycle", { cycle: "diario" }), "guide");
  assert.equal(next.step, 2);
  assert.equal(next.family, ix1);
  assert.equal(next.cycle, "diario");
});

test("selecionar a mesma marca ou modelo limpa a selecao", () => {
  assert.deepEqual(move(bmwModels, "brand", { brand: "BMW" }), INITIAL);
  assert.deepEqual(move(bmwSchedule, "brand", { brand: "BMW", family: ix1 }), INITIAL);
});

test("cada estado tem um URL limpo: inicio, marca ou modelo", () => {
  assert.equal(pathFor(INITIAL), BASE);
  assert.equal(pathFor(bmwModels), BASE + "bmw/");
  assert.equal(pathFor(bmwSchedule), BASE + "bmw/ix1/");
  assert.equal(pathFor(move(bmwWeekly, "step", { step: 3 })), BASE + "bmw/ix1/", "o passo e o ciclo nao mudam o URL");
  assert.deepEqual(navFromPath(BASE + "bmw/ix1/"), { ...INITIAL, view: "schedule", brand: "BMW", family: ix1 });
  assert.deepEqual(navFromPath(BASE + "BMW/iX1/"), navFromPath(BASE + "bmw/ix1/"), "maiusculas no URL");
  assert.deepEqual(navFromPath(BASE.slice(0, -1)), INITIAL);
  assert.equal(navFromPath(BASE + "bmw/nao-existe/"), null);
  assert.equal(navFromPath(BASE + "nao-existe/"), null);
  assert.equal(navFromPath(BASE + "bmw/ix1/extra/"), null);
  assert.equal(navFromPath("/"), null);
});

test("ligacoes antigas (#marca=) continuam a abrir o modelo", () => {
  const linked = fromHash("#marca=BMW&modelo=iX1&ciclo=semanal&versao=eDrive20");
  assert.deepEqual(linked, { ...bmwWeekly, step: 0 });
  assert.equal(pathFor(linked), BASE + "bmw/ix1/");
  assert.equal(fromHash("#marca=BMW").view, "models");
  assert.equal(fromHash("#marca=inexistente"), null);
});

test("outra marca fica na pagina inicial, com ancora propria", () => {
  const other = move(INITIAL, "other");
  assert.equal(other.view, "schedule");
  assert.equal(pathFor(other), BASE);
  assert.equal(hashFor(other), OTHER_HASH);
  assert.equal(fromHash(OTHER_HASH).brand, "__other");
  assert.equal(guideKey(other.brand, other.family), "generic");
  assert.deepEqual(move(other, "other", { toggle: true }), INITIAL);
});

test("todas as paginas publicadas reabrem no ecra certo, com guia e passos validos", () => {
  const routes = allRoutes();
  assert.equal(routes.length, 1 + 2 + BRANDS.length + BRANDS.reduce((n, b) => n + b.families.length, 0));
  assert.equal(new Set(routes.map(r => r.path)).size, routes.length, "URLs unicos");
  for (const r of routes) {
    assert.match(r.path, /^\/mobilidade-eletrica\/como-carregar\/([a-z0-9-]+\/){0,2}$/);
    assert.ok(r.nav, r.path);
    assert.equal(pathFor(r.nav), r.path);
    if (r.type !== "model") continue;
    assert.equal(r.nav.view, "schedule");
    const g = GUIDES[guideKey(r.nav.brand, r.nav.family)];
    assert.ok(g, r.path);
    assert.equal(move(r.nav, "step", { step: 100 }).step, g.steps.length - 1);
    for (const k of g.map) assert.ok(g.screens[k]);
  }
});

test("paginas de custo e tempo: rota, estado e saida para o guia", () => {
  const cost = navFromPath("/mobilidade-eletrica/como-carregar/quanto-custa/");
  assert.equal(cost.view, "topic"); assert.equal(cost.topic, "cost");
  assert.equal(pathFor(cost), "/mobilidade-eletrica/como-carregar/quanto-custa/");
  assert.equal(pathFor(transition(cost, { type: "topic", topic: "time" })), "/mobilidade-eletrica/como-carregar/quanto-tempo/");
  assert.equal(transition(cost, { type: "topic", topic: "xx" }), cost);
  const model = transition(cost, { type: "brand", brand: "BMW", family: 0 });
  assert.equal(model.view, "schedule"); assert.equal(model.topic, "");
  assert.equal(pathFor(model), "/mobilidade-eletrica/como-carregar/bmw/" + pathFor(model).split("/").at(-2) + "/");
  assert.deepEqual(transition(cost, { type: "clear" }), INITIAL);
  assert.equal(navFromPath("/mobilidade-eletrica/como-carregar/quanto-custa/extra/"), null);
});
