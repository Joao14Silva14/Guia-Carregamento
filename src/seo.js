import { BRANDS, GUIDES } from "./engine.js";
import { BASE, SITE_ORIGIN, PARENT_URL } from "./base.js";
import { hoursAt, buildDay } from "./hours.js";
import { INITIAL, seoBrand, seoModel, brandPath, modelPath, pathFor, guideKey, topicPath } from "./navigation.js";
import { hasSpecs } from "./charging.js";
import { priceWithVat } from "./offer.js";

/* Metadados de cada URL (só em português: os outros idiomas são apenas uma opção na página).
   Os textos seguem as fórmulas do Excel da SIDN (docs/sidn-urls-guia-carga.xlsx); o teste
   test/seo.test.js confirma que as 420 páginas coincidem com esse ficheiro. */
export const DEFAULT_ORIGIN = SITE_ORIGIN;
export const TARIFF_URL = "https://goldenergy.pt/mobilidade-eletrica/carregar-em-casa/";
export const WALLBOX_URL = "https://goldenergy.pt/mobilidade-eletrica/wallbox/";
export const ERSE_URL = "https://www.erse.pt/atividade/regulacao/tarifas-e-precos-eletricidade/";
export const FAQ_IDS = [1, 2, 3, 4];
const PUBLISHER = { "@type": "Organization", name: "Goldenergy", url: "https://goldenergy.pt/" };
const brandByName = new Map(BRANDS.map(b => [b.name, b]));
const where = b => (b.app ? "na app " + b.app : "no ecrã do carro ou na wallbox");

/* Tipo de página de um estado: home, brand ou model ("__other" e o ecrã inicial ficam na home) */
export function pageOf(nav = INITIAL) {
  const b = nav.brand && nav.brand !== "__other" ? brandByName.get(nav.brand) : null;
  const path = pathFor(nav);
  if (nav.view === "topic" && path === topicPath(nav.topic)) return { type: "topic", topic: nav.topic, path };
  if (!b || path === BASE) return { type: "home", path };
  if (nav.family >= 0 && path === modelPath(b.name, nav.family)) return { type: "model", path, b, family: nav.family };
  return { type: "brand", path, b };
}

const kwhPrice = () => priceWithVat().toFixed(4).replace(".", ",");
export function pageText(page, day = buildDay()) {
  if (page.type === "topic" && page.topic === "cost") return {
    h1: "Quanto custa carregar um carro elétrico em casa?",
    title: "Quanto custa carregar um carro elétrico em casa? | Goldenergy",
    desc: `Quanto custa carregar cada modelo de carro elétrico de 20 % a 80 % em casa, nas horas de vazio do tarifário Carregar em Casa: ${kwhPrice()} €/kWh com IVA.`,
  };
  if (page.type === "topic") return {
    h1: "Quanto tempo demora a carregar um carro elétrico em casa?",
    title: "Quanto tempo demora a carregar um carro elétrico em casa? | Goldenergy",
    desc: "Quanto tempo demora a carregar cada modelo de carro elétrico de 20 % a 80 % numa tomada de 3,7 kW ou numa wallbox de 7,4 ou 11 kW, e se cabe numa noite de vazio.",
  };
  if (page.type === "model") {
    const h = hoursAt(day);
    const n = seoModel(page.b.name, page.family);
    return {
      h1: `Como carregar o ${n} em casa?`,
      title: `Como carregar o ${n} em casa nas horas de vazio | Goldenergy`,
      desc: `Passo a passo para o ${n} carregar em casa só nas horas de vazio (${h.diario.join("–")} no ciclo diário), ${where(page.b)}.`,
    };
  }
  if (page.type === "brand") {
    const n = seoBrand(page.b.name);
    return {
      h1: `Como carregar um ${n} em casa?`,
      title: `Como carregar um ${n} em casa nas horas de vazio | Goldenergy`,
      desc: `Passo a passo para programar o carregamento de um ${n} em casa nas horas de vazio, ${where(page.b)}. Guia para todos os modelos ${n}.`,
    };
  }
  return {
    h1: "Como carregar o carro elétrico em casa?",
    title: "Como carregar o carro elétrico em casa nas horas de vazio | Goldenergy",
    desc: `Escolha a marca e o modelo e siga o passo a passo para o carro elétrico carregar em casa só nas horas de vazio. Guia gratuito para ${BRANDS.length} marcas.`,
  };
}

/* Caminho de navegação (breadcrumbs): Início › Mobilidade elétrica › Como carregar › Marca › Modelo */
export function crumbs(page) {
  const out = [
    { key: "crumb.home", name: "Início", href: "https://goldenergy.pt/", external: true },
    { key: "crumb.mobility", name: "Mobilidade elétrica", href: PARENT_URL, external: true },
    { key: "crumb.guide", name: "Como carregar", href: BASE },
  ];
  if (page.type === "topic") { out.push({ key: "crumb." + page.topic, name: page.topic === "cost" ? "Quanto custa" : "Quanto tempo demora", href: page.path }); return out; }
  if (page.type !== "home") out.push({ name: seoBrand(page.b.name), href: brandPath(page.b.name) });
  if (page.type === "model") out.push({ name: seoModel(page.b.name, page.family).replace(seoBrand(page.b.name) + " ", ""), href: page.path });
  return out;
}

/* Passos do guia em texto simples (para o HowTo) */
const plain = (s, b, p) => String(s).replace(/<\/?b>/g, "").replace(/\{app\}/g, b.app || "oficial da " + b.name)
  .replace(/\{inicio\}/g, p[0]).replace(/\{fim\}/g, p[1]);
export function stepsText(b, family, day = buildDay()) {
  const g = GUIDES[guideKey(b.name, family)] || GUIDES.generic;
  const hours = hoursAt(day).diario;
  return g.steps.map(s => plain(s, b, hours));
}

export function pageMetadata(nav, origin = DEFAULT_ORIGIN, day = buildDay()) {
  const page = pageOf(nav), txt = pageText(page, day);
  const canonical = origin + page.path;
  const image = origin + BASE + "img/guia-partilha.jpg";
  const id = canonical + "#webpage";
  const graph = [{
    "@type": "WebPage", "@id": id, url: canonical, name: txt.title, headline: txt.h1, description: txt.desc,
    inLanguage: "pt-PT", isPartOf: { "@type": "WebSite", name: "Goldenergy", url: origin + "/" }, publisher: PUBLISHER,
    breadcrumb: { "@id": canonical + "#breadcrumb" },
  }, {
    "@type": "BreadcrumbList", "@id": canonical + "#breadcrumb",
    itemListElement: crumbs(page).map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.href.startsWith("http") ? c.href : origin + c.href })),
  }];
  if (page.type === "model") {
    graph.push({
      "@type": "HowTo", "@id": canonical + "#howto", name: txt.h1, description: txt.desc, inLanguage: "pt-PT",
      ...(page.b.app ? { tool: [{ "@type": "HowToTool", name: "App " + page.b.app }] } : {}),
      step: stepsText(page.b, page.family, day).map((text, i) => ({ "@type": "HowToStep", position: i + 1, name: `Passo ${i + 1}`, text, url: canonical + "#passo-" + (i + 1) })),
    });
  }
  /* Páginas de custo e tempo sem dados da EV Database: existem (as ligações não falham), mas ficam fora do índice e do sitemap */
  const robots = page.type === "topic" && !hasSpecs() ? "noindex, follow" : null;
  return {
    ...txt, page, canonical, image, day, robots, lang: "pt-PT", alt: "Ilustração Goldenergy de uma casa junto a uma marca de carregamento elétrico",
    schema: { "@context": "https://schema.org", "@graph": graph },
  };
}

/* Atualiza o <head> quando a navegação muda de página sem recarregar */
export function syncPageMetadata(nav, doc = document) {
  const canonical = doc.querySelector('link[rel="canonical"]');
  const origin = canonical ? new URL(canonical.href).origin : DEFAULT_ORIGIN;
  const m = pageMetadata(nav, origin);
  const set = (selector, value) => { const el = doc.querySelector(selector); if (el) el.setAttribute("content", value); };
  doc.title = m.title;
  if (canonical) canonical.href = m.canonical;
  set('meta[name="description"]', m.desc);
  set('meta[property="og:url"]', m.canonical);
  for (const pre of ['meta[property="og:', 'meta[name="twitter:']) { set(pre + 'title"]', m.title); set(pre + 'description"]', m.desc); }
  let robots = doc.querySelector('meta[name="robots"]');
  if (m.robots) {
    if (!robots) { robots = doc.createElement("meta"); robots.setAttribute("name", "robots"); doc.head.appendChild(robots); }
    robots.setAttribute("content", m.robots);
  } else if (robots) robots.remove();
  const ld = doc.getElementById("guide-schema");
  if (ld) ld.textContent = JSON.stringify(m.schema);
}
