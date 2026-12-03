import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { hoursAt, lisbonDay, isSummer, CHANGE_DATE, NOTE_UNTIL } from "../src/hours.js";
import { allRoutes } from "../src/navigation.js";
import { pageMetadata, stepsText } from "../src/seo.js";
import { BRANDS } from "../src/engine.js";

const read = (p) => readFile(new URL(p, import.meta.url), "utf8");

test("horas de vazio mudam a 1 de janeiro de 2027 (data simulada)", () => {
  const before = hoursAt("2026-12-31"), after = hoursAt("2027-01-01");
  assert.equal(CHANGE_DATE, "2027-01-01");
  assert.deepEqual(before.diario, ["22:00", "08:00"]);
  assert.deepEqual(before.semanal, ["00:00", "07:00"]);
  assert.equal(before.phase, "before");
  assert.deepEqual(after.diario, ["22:30", "08:30"]);
  assert.deepEqual(after.semanal, ["00:30", "07:30"]);
  assert.deepEqual(after.saturdayPeak, ["17:00", "24:00"]);
  assert.equal(after.seasonalSaturday, false);
  assert.deepEqual(after.rows.semanal.vz.find(r => r[0] === "day.sun")[1], ["@all"]);
  assert.deepEqual(after.rows.semanal.fv.find(r => r[0] === "day.sat")[1], ["17:00–24:00"]);
  assert.deepEqual(before.next.diario, after.diario, "o aviso mostra as horas novas");
});

test("nota «Horário atualizado» durante 3 meses e depois desaparece", () => {
  assert.equal(NOTE_UNTIL, "2027-04-01");
  assert.equal(hoursAt("2027-01-01").phase, "updated");
  assert.equal(hoursAt("2027-03-31").phase, "updated");
  assert.equal(hoursAt("2027-04-01").phase, "steady");
});

test("o dia conta em Lisboa (o Vercel e o GitHub correm em UTC)", () => {
  assert.equal(lisbonDay(new Date("2026-12-31T23:59:00Z")), "2026-12-31");
  assert.equal(lisbonDay(new Date("2027-01-01T00:00:00Z")), "2027-01-01");
  assert.equal(lisbonDay(new Date("2027-06-30T23:30:00Z")), "2027-07-01", "no verão Lisboa está em UTC+1");
  assert.equal(isSummer("2026-07-04"), true);
  assert.equal(isSummer("2026-12-05"), false);
});

test("descrição e passos (HowTo) usam as horas do dia do build", () => {
  const model = allRoutes().find(r => r.type === "model");
  assert.match(pageMetadata(model.nav, "https://seo.example", "2026-12-03").desc, /22:00–08:00/);
  assert.match(pageMetadata(model.nav, "https://seo.example", "2027-01-01").desc, /22:30–08:30/);
  for (const b of BRANDS) {
    for (let i = 0; i < b.families.length; i++) assert.doesNotMatch(stepsText(b, i, "2027-01-01").join(" "), /\b22:00\b|\b08:00\b/, b.name + " " + i);
  }
});

test("não há horas de vazio escritas à mão fora de src/hours.js", async () => {
  for (const f of ["../src/Guia.jsx", "../src/seo.js", "../src/navigation.js"]) {
    const src = (await read(f)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(src, /\b[0-2]\d:[0-5]\d\b/, f);
  }
  for (const code of ["pt", "es", "en", "fr", "de"]) {
    const ui = JSON.parse(await read(`../src/i18n/${code}.json`)).ui;
    for (const [k, v] of Object.entries(ui)) assert.doesNotMatch(String(v), /\b[0-2]?\d:[0-5]\d\b/, `${code}:${k}`);
    for (const k of ["vz.2027.notice", "vz.2027.updated", "seo.a2", "seo.a4", "seo.a4.after", "seo.q4.after", "seo.sat.fixed"]) assert.ok(ui[k], `${code}:${k}`);
  }
});

test("tarefa agendada chama o Deploy Hook a 1 de janeiro de 2027 e todos os meses", async () => {
  const yml = await read("../.github/workflows/rebuild.yml");
  assert.match(yml, /cron: "5 0 1 \* \*"/);
  assert.match(yml, /secrets\.VERCEL_DEPLOY_HOOK/);
  assert.match(yml, /workflow_dispatch/);
});
