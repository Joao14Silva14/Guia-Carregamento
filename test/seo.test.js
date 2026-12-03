import { hasSpecs } from "../src/charging.js";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { BASE } from "../src/base.js";
import { allRoutes } from "../src/navigation.js";
import { pageOf, pageText, pageMetadata } from "../src/seo.js";
import { hoursAt } from "../src/hours.js";
import { langFromQuery } from "../src/i18n/index.js";
import { generate } from "../scripts/prerender.mjs";

const origin = "https://seo.example";
const read = (p) => readFile(new URL(p, import.meta.url), "utf8");
const excel = JSON.parse(await read("./fixtures/seo-pages.json"));
const vercel = JSON.parse(await read("../vercel.json"));
const doc = await read("../index.html");

/* O Excel da SIDN foi escrito com as horas de 2026 (22:00–08:00). A partir de 1 de janeiro de 2027,
   a descrição dos modelos usa as horas novas de src/hours.js; o resto do texto não muda. */
for (const [day, label] of [["2026-12-03", "horas de 2026"], ["2027-01-01", "horas de 2027"]]) {
  test(`H1, title e description coincidem com o Excel da SIDN nas 420 paginas (${label})`, () => {
    const now = hoursAt(day).diario.join("–");
    /* As páginas de custo e tempo (Onda C) não fazem parte do Excel da SIDN: testadas à parte */
    const routes = allRoutes().filter(r => r.type !== "topic");
    assert.equal(routes.length, Object.keys(excel).length);
    for (const r of routes) {
      const e = excel[r.path.slice(BASE.length)];
      assert.ok(e, r.path);
      const page = pageOf(r.nav);
      assert.equal(page.type, e.type);
      assert.deepEqual(pageText(page, day), { h1: e.h1, title: e.title, desc: e.desc.replace("22:00–08:00", now) }, r.path);
    }
  });
}

test("dados estruturados: WebPage + BreadcrumbList e HowTo nos modelos", () => {
  const model = allRoutes().find(r => r.path === BASE + "bmw/ix1/");
  const m = pageMetadata(model.nav, origin);
  const types = m.schema["@graph"].map(g => g["@type"]);
  assert.deepEqual(types, ["WebPage", "BreadcrumbList", "HowTo"]);
  const crumbs = m.schema["@graph"][1].itemListElement;
  assert.deepEqual(crumbs.map(c => c.name), ["Início", "Mobilidade elétrica", "Como carregar", "BMW", "iX1"]);
  assert.equal(crumbs.at(-1).item, origin + BASE + "bmw/ix1/");
  const steps = m.schema["@graph"][2].step;
  assert.ok(steps.length >= 3);
  for (const s of steps) assert.doesNotMatch(s.text, /[{}<>]/);
});

test("idioma so na interface: ?lang= valido, sem caminhos por idioma", () => {
  assert.equal(langFromQuery("?lang=ES"), "es");
  assert.equal(langFromQuery("?lang=xx"), null);
  assert.equal(langFromQuery(""), null);
  const r = vercel.redirects;
  assert.ok(r.some(x => x.source === "/" && x.destination === BASE && x.statusCode === 301));
  assert.ok(r.some(x => x.source === "/:lang(es|en|fr|de)/" && x.destination === BASE + "?lang=:lang"));
  assert.equal(vercel.trailingSlash, true);
  assert.equal(vercel.outputDirectory, "dist");
});

test("o gerador publica uma pagina por URL, sitemap, robots e 404", async () => {
  const dir = await mkdtemp(join(tmpdir(), "guia-seo-"));
  try {
    await mkdir(join(dir, BASE), { recursive: true });
    const template = doc.replace('/src/main.jsx', BASE + 'assets/main-MOCK.js');
    await writeFile(join(dir, BASE, "index.html"), template);
    const fake = path => {
      const nav = allRoutes().find(r => r.path === path).nav;
      const m = pageMetadata(nav, origin);
      const steps = m.schema["@graph"][2]?.step || [];
      const table = path.endsWith("quanto-custa/") || path.endsWith("quanto-tempo/") ? '<table id="tabela-modelos"></table>' : "";
      return `<style id="ge-ui-css">.ge{color:#171424}</style><main><h1>${m.h1.replace(/&/g, "&amp;")}</h1><div role="search"><input id="q"></div>${steps.map((s, i) => `<li id="passo-${i + 1}">${s.text}</li>`).join("")}${table}</main>`;
    };
    const n = await generate(dir, origin, { renderPage: fake });
    assert.equal(n, 422);
    const xml = await readFile(join(dir, BASE, "sitemap.xml"), "utf8");
    /* Sem dados da EV Database (src/data/ev-specs.js vazio), custo e tempo ficam fora do sitemap e com noindex; com dados, entram */
    const data = hasSpecs();
    assert.equal((xml.match(/<loc>/g) || []).length, data ? 422 : 420);
    assert.equal(xml.includes("quanto-custa"), data);
    for (const p of ["quanto-custa/", "quanto-tempo/"]) {
      const html = await readFile(join(dir, BASE, p, "index.html"), "utf8");
      assert.equal(html.includes('<meta name="robots" content="noindex, follow">'), !data, p);
      assert.equal((html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1], origin + BASE + p);
    }
    assert.ok(xml.includes(`<loc>${origin + BASE}bmw/ix1/</loc>`));
    const robots = await readFile(join(dir, "robots.txt"), "utf8");
    assert.match(robots, /User-agent: GPTBot\nDisallow: \/\n/);
    assert.ok(robots.includes(`Sitemap: ${origin + BASE}sitemap.xml`));
    assert.match(await readFile(join(dir, "404.html"), "utf8"), /noindex/);
    for (const p of ["", "bmw/", "bmw/ix1/", "lynk-co/02/"]) {
      const html = await readFile(join(dir, BASE, p, "index.html"), "utf8");
      assert.equal((html.match(/<title>/g) || []).length, 1, p);
      assert.equal((html.match(/<h1>/g) || []).length, 1, p);
      assert.equal((html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1], origin + BASE + p);
      assert.equal((html.match(/hreflang/g) || []).length, 0);
      assert.ok(html.includes('<html lang="pt-PT">'));
      assert.match(html, /<meta name="ge-hours-date" content="\d{4}-\d{2}-\d{2}">/, "dia das horas de vazio no HTML");
      assert.match(html, /<link rel="stylesheet" href="\/mobilidade-eletrica\/como-carregar\/assets\/guia-ui\.[0-9a-f]{10}\.css">/);
      assert.ok(html.includes('<style id="ge-ui-css"></style>'), "estilos fora do HTML");
      assert.equal(html.includes("electric-love-casa"), p === "", "imagem da casa so na pagina inicial");
      const schema = JSON.parse(html.match(/id="guide-schema" type="application\/ld\+json">([^<]+)/)[1]);
      assert.equal(schema["@graph"][0].url, origin + BASE + p);
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("paginas de custo e tempo: H1, title, caminho de navegacao e schema", () => {
  const routes = allRoutes().filter(r => r.type === "topic");
  assert.deepEqual(routes.map(r => r.path), [BASE + "quanto-custa/", BASE + "quanto-tempo/"]);
  const [cost, time] = routes.map(r => pageMetadata(r.nav, origin, "2026-12-03"));
  assert.equal(cost.h1, "Quanto custa carregar um carro elétrico em casa?");
  assert.equal(time.h1, "Quanto tempo demora a carregar um carro elétrico em casa?");
  assert.match(cost.desc, /0,1093 €\/kWh com IVA/);
  for (const m of [cost, time]) {
    assert.ok(m.title.endsWith(" | Goldenergy"));
    assert.ok(m.desc.length <= 170, m.desc.length);
    assert.deepEqual(m.schema["@graph"].map(g => g["@type"]), ["WebPage", "BreadcrumbList"]);
  }
  assert.deepEqual(cost.schema["@graph"][1].itemListElement.map(c => c.name), ["Início", "Mobilidade elétrica", "Como carregar", "Quanto custa"]);
});
