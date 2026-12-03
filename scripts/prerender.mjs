// Gera uma página HTML completa por URL (início, custo, tempo, 86 marcas, 333 modelos), o sitemap e a página 404.
// O conteúdo é o mesmo para pessoas e motores de pesquisa; o React só acrescenta a interatividade.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import React from "react";
import { renderToString } from "react-dom/server";

import { BASE } from "../src/base.js";
import { allRoutes } from "../src/navigation.js";
import { DEFAULT_ORIGIN, pageMetadata, stepsText } from "../src/seo.js";
import { buildDay } from "../src/hours.js";

const escape = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const meta = (attr, key, value) => `<meta ${attr}="${key}" content="${escape(value)}">`;
const json = obj => JSON.stringify(obj).replace(/</g, "\\u003c");

/* Os estilos da interface vêm do React num <style>; no HTML publicado passam para um ficheiro partilhado. */
const UI_STYLE = /<style id="ge-ui-css">([\s\S]*?)<\/style>/;
export function splitStyle(appMarkup) {
  const m = UI_STYLE.exec(appMarkup);
  if (!m) throw new Error("UI styles not found in server markup");
  return { css: m[1], markup: appMarkup.replace(UI_STYLE, '<style id="ge-ui-css"></style>') };
}

export function render(template, nav, origin, appMarkup, cssHref = null, day = buildDay()) {
  const m = pageMetadata(nav, origin, day);
  const og = {
    type: "website", site_name: "Goldenergy", locale: "pt_PT", url: m.canonical, title: m.title, description: m.desc,
    image: m.image, "image:type": "image/jpeg", "image:width": 727, "image:height": 473, "image:alt": m.alt,
  };
  const tw = { card: "summary_large_image", title: m.title, description: m.desc, image: m.image, "image:alt": m.alt };
  const head = [
    `<title>${escape(m.title)}</title>`, meta("name", "description", m.desc),
    ...(m.robots ? [meta("name", "robots", m.robots)] : []),
    `<link rel="canonical" href="${escape(m.canonical)}">`,
    ...Object.entries(og).map(([k, v]) => meta("property", `og:${k}`, v)),
    ...Object.entries(tw).map(([k, v]) => meta("name", `twitter:${k}`, v)),
    /* Dia usado para escolher as horas de vazio: o navegador arranca com o mesmo e só depois confirma a data */
    meta("name", "ge-hours-date", m.day),
    `<script id="guide-schema" type="application/ld+json">${json(m.schema)}</script>`,
  ].join("\n    ");
  const styles = cssHref ? `\n    <link rel="stylesheet" href="${escape(cssHref)}">` : "";
  const metaFallback = /<title>[^<]*<\/title>/;
  const contentFallback = /<div id="root"><\/div>/;
  if (!metaFallback.test(template) || !contentFallback.test(template)) throw new Error("Vite HTML template not recognised");
  let html = template
    .replace("<!--LOCALIZED_NOSCRIPT-->", "")
    .replace(/<html lang="[^"]+">/, `<html lang="${m.lang}">`)
    .replace(/\s*<meta name="description"[^>]*>/, "")
    .replace("</head>", () => styles + "\n  </head>")
    .replace(metaFallback, () => head)
    .replace(contentFallback, () => `<div id="root">${appMarkup}</div>`);
  // A imagem da casa só aparece na página inicial: nas outras não se pré-carrega.
  if (m.page.type !== "home") html = html.replace(/\s*<link rel="preload"[^>]*electric-love-casa[^>]*>/, "");
  return { html, m };
}

/* Página 404 (estática, sem JavaScript, fora do índice) */
function notFound(origin) {
  return `<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Página não encontrada | Goldenergy</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#40DDA6;color:#171424;font:400 1.0625rem/1.5 "Brandon Grotesque",system-ui,sans-serif}
main{max-width:34rem;margin:1.5rem;padding:2rem;border-radius:24px;background:#fff}h1{margin:0 0 .5rem;font-size:1.6rem;line-height:1.15}
a{display:inline-flex;min-height:44px;align-items:center;margin-top:1rem;padding:0 1.25rem;border-radius:999px;background:#382F83;color:#fff;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid #171424;outline-offset:3px}</style>
</head>
<body><main>
<h1>Não encontrámos esta página</h1>
<p>A ligação pode estar incompleta ou o guia mudou de lugar. Escolha a marca e o modelo do carro no guia.</p>
<a href="${escape(origin + BASE)}">Abrir o guia de carregamento</a>
</main></body>
</html>
`;
}

export async function generate(dist, origin = DEFAULT_ORIGIN, { renderPage = null } = {}) {
  const u = new URL(origin);
  if (u.protocol !== "https:" || u.pathname !== "/" || u.search || u.hash || u.username || u.password) throw new Error("SITE_ORIGIN must be a public HTTPS origin");
  origin = u.origin;
  const appDir = join(dist, BASE);
  const template = await readFile(join(appDir, "index.html"), "utf8");
  let ssr;
  if (!renderPage) {
    const { createServer } = await import("vite");
    ssr = await createServer({ configFile: resolve("vite.config.js"), server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
    const [component, pt] = await Promise.all([
      ssr.ssrLoadModule("/src/Guia.jsx"), readFile(new URL("../src/i18n/pt.json", import.meta.url), "utf8").then(JSON.parse),
    ]);
    renderPage = (path, initialDate) => renderToString(React.createElement(component.default, { initialLang: "pt", initialDict: pt, ptDict: pt, loadDict: null, initialPath: path, initialDate }));
  }
  const routes = allRoutes();
  const day = buildDay();
  let cssHref = null, cssText = null;
  try {
    for (const route of routes) {
      const split = splitStyle(await renderPage(route.path, day));
      const appMarkup = split.markup;
      if (cssText == null) {
        cssText = split.css;
        const name = `guia-ui.${createHash("sha256").update(cssText).digest("hex").slice(0, 10)}.css`;
        await mkdir(join(appDir, "assets"), { recursive: true });
        await writeFile(join(appDir, "assets", name), cssText);
        cssHref = BASE + "assets/" + name;
      } else if (split.css !== cssText) throw new Error(`${route.path}: UI styles differ between pages`);
      const { html, m } = render(template, route.nav, origin, appMarkup, cssHref, day);
      // Garantias mínimas de cada página: um H1 com a pergunta e, nos modelos, todos os passos no HTML.
      const h1s = appMarkup.match(/<h1[\s>]/g) || [];
      if (h1s.length !== 1 || !appMarkup.includes(escape(m.h1).replace(/&#39;/g, "&#x27;"))) throw new Error(`${route.path}: expected one H1 «${m.h1}»`);
      if (route.type === "model") {
        const n = stepsText(route.brand, route.index, day).length;
        for (let i = 1; i <= n; i++) if (!appMarkup.includes(`id="passo-${i}"`)) throw new Error(`${route.path}: step ${i} missing`);
      }
      if (route.type === "topic" && !m.robots && !appMarkup.includes('id="tabela-modelos"')) throw new Error(`${route.path}: model table missing`);
      if (route.type === "home" && (!appMarkup.includes('id="q"') || !appMarkup.includes('role="search"'))) throw new Error("home: vehicle search missing");
      const folder = join(dist, route.path);
      await mkdir(folder, { recursive: true });
      await writeFile(join(folder, "index.html"), html);
    }
  } finally {
    if (ssr) await ssr.close();
  }
  const today = new Date().toISOString().slice(0, 10);
  // Páginas fora do índice (custo e tempo ainda sem dados) também ficam fora do sitemap
  const indexed = routes.filter(r => !pageMetadata(r.nav, origin, day).robots);
  const urls = indexed.map(r => `  <url><loc>${escape(origin + r.path)}</loc><lastmod>${today}</lastmod></url>`).join("\n");
  await writeFile(join(appDir, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  // robots.txt do domínio do Vercel (em goldenergy.pt vale o robots.txt da Signed).
  // Pesquisa e treino de IA são decisões separadas: OAI-SearchBot pode citar o guia; GPTBot (treino) fica de fora.
  await writeFile(join(dist, "robots.txt"), `User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /\n\nSitemap: ${origin}${BASE}sitemap.xml\n`);
  await writeFile(join(dist, "404.html"), notFound(origin));
  return routes.length;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  // HOURS_DATE serve só para testar outra data numa pré-visualização. Em produção, as horas ficariam presas a esse dia.
  if (process.env.HOURS_DATE && process.env.VERCEL_ENV === "production") throw new Error("Remova HOURS_DATE das variáveis de produção do Vercel");
  const n = await generate(resolve(process.argv[2] || "dist"), process.env.SITE_ORIGIN || DEFAULT_ORIGIN);
  console.log(`SEO: ${n} páginas HTML, sitemap.xml, robots.txt e 404.html (horas de vazio de ${buildDay()})`);
}
