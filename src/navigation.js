import { BRANDS, GUIDES } from "./engine.js";
import ROUTES from "./data/routes.js";
import { BASE } from "./base.js";

/* Estado do percurso. A URL só depende da marca e do modelo:
   /como-carregar/ · /como-carregar/{marca}/ · /como-carregar/{marca}/{modelo}/.
   O ciclo, o passo e o ecrã (horário, passos, conclusão) não criam URLs novas. */
export const INITIAL = Object.freeze({ view: "vehicle", brand: "", family: -1, cycle: "diario", step: 0, topic: "" });
/* Páginas de respostas (custo e tempo de carregamento): /como-carregar/quanto-custa/ e /como-carregar/quanto-tempo/ */
export const TOPICS = { cost: "quanto-custa", time: "quanto-tempo" };
const topicBySlug = Object.fromEntries(Object.entries(TOPICS).map(([k, v]) => [v, k]));
export const topicPath = topic => BASE + TOPICS[topic] + "/";
export const SECTIONS = ["vehicle", "schedule", "guide", "done"];
export const OTHER_HASH = "#outra-marca";
const brandsByName = new Map(BRANDS.map(b => [b.name, b]));
const brandBySlug = new Map(BRANDS.map(b => [ROUTES[b.name].s, b]));

export const brandSlug = name => ROUTES[name]?.s || "";
export const seoBrand = name => ROUTES[name]?.n || name;
export const seoModel = (name, family) => ROUTES[name]?.f[family]?.[1] || "";
export const brandPath = name => BASE + brandSlug(name) + "/";
export const modelPath = (name, family) => brandPath(name) + ROUTES[name].f[family][0] + "/";

export function guideKey(brand, family) {
  const b = brandsByName.get(brand);
  return b?.families[family]?.guide || b?.guide || "generic";
}

/* Página (rota) a que corresponde um estado */
export function pathFor(nav) {
  if (nav.view === "topic" && TOPICS[nav.topic]) return topicPath(nav.topic);
  if (!nav.brand || nav.brand === "__other" || nav.view === "vehicle") return BASE;
  if (nav.family >= 0 && nav.view !== "models") return modelPath(nav.brand, nav.family);
  return brandPath(nav.brand);
}
export const hashFor = nav => (nav.brand === "__other" && nav.view !== "vehicle" ? OTHER_HASH : "");

/* Estado inicial de uma rota (igual no servidor e no navegador). null = página inexistente. */
export function navFromPath(pathname) {
  let rest = String(pathname || "/");
  if (rest.startsWith(BASE)) rest = rest.slice(BASE.length);
  else if (rest + "/" === BASE) rest = "";
  else return null;
  const parts = rest.split("/").filter(Boolean).map(s => { try { return decodeURIComponent(s).toLowerCase(); } catch (e) { return s.toLowerCase(); } });
  if (!parts.length) return INITIAL;
  if (parts.length === 1 && topicBySlug[parts[0]]) return { ...INITIAL, view: "topic", topic: topicBySlug[parts[0]] };
  const b = brandBySlug.get(parts[0]);
  if (!b || parts.length > 2) return null;
  if (parts.length === 1) return { ...INITIAL, view: "models", brand: b.name };
  const family = ROUTES[b.name].f.findIndex(([s]) => s === parts[1]);
  return family < 0 ? null : { ...INITIAL, view: "schedule", brand: b.name, family };
}

/* Ligações antigas: #marca=BYD&modelo=SEAL&ciclo=semanal e #outra-marca */
export function fromHash(hash) {
  const h = (hash || "").replace(/^#/, "");
  if (h === OTHER_HASH.slice(1)) return { ...INITIAL, brand: "__other", view: "schedule" };
  const u = new URLSearchParams(h);
  const cycle = u.get("ciclo") === "semanal" ? "semanal" : "diario";
  const brand = u.get("marca");
  if (brand === "outra") return { ...INITIAL, brand: "__other", cycle, view: "schedule" };
  const b = brandsByName.get(brand);
  if (!b) return null;
  const fi = b.families.findIndex(f => f.name === u.get("modelo"));
  const family = fi < 0 && b.families.length === 1 ? 0 : fi;
  return { ...INITIAL, brand, family, cycle, view: family >= 0 ? "schedule" : "models" };
}

/* Todas as páginas publicadas (para o pré-render e o sitemap) */
export function allRoutes() {
  const out = [{ type: "home", path: BASE, nav: INITIAL }];
  for (const topic of Object.keys(TOPICS)) out.push({ type: "topic", topic, path: topicPath(topic), nav: navFromPath(topicPath(topic)) });
  for (const b of BRANDS) {
    out.push({ type: "brand", path: brandPath(b.name), nav: navFromPath(brandPath(b.name)), brand: b });
    b.families.forEach((f, i) => out.push({ type: "model", path: modelPath(b.name, i), nav: navFromPath(modelPath(b.name, i)), brand: b, family: f, index: i }));
  }
  return out;
}

export function transition(nav, action) {
  switch (action.type) {
    case "clear": return { ...INITIAL, cycle: nav.cycle };
    case "brand": {
      const b = brandsByName.get(action.brand);
      if (!b) return nav;
      if (nav.brand === b.name && (action.family == null || action.family === nav.family)) {
        return transition(nav, { type: "clear" });
      }
      const family = action.family ?? (b.families.length === 1 ? 0 : -1);
      return { ...nav, view: b.families[family] ? "schedule" : "models", brand: b.name, family, step: 0, topic: "" };
    }
    case "model": {
      const b = brandsByName.get(nav.brand);
      if (!b?.families[action.family]) return nav;
      if (nav.family === action.family) return { ...nav, view: "models", family: -1, step: 0 };
      return { ...nav, view: "schedule", family: action.family, step: 0 };
    }
    case "other":
      return nav.brand === "__other" && action.toggle
        ? transition(nav, { type: "clear" })
        : { ...nav, view: "schedule", brand: "__other", family: -1, step: 0, topic: "" };
    case "topic": return TOPICS[action.topic] ? { ...INITIAL, cycle: nav.cycle, view: "topic", topic: action.topic } : nav;
    case "vehicle": return nav.brand && nav.brand !== "__other" ? { ...nav, view: "models", family: -1, step: 0 } : { ...INITIAL, cycle: nav.cycle };
    case "cycle": return nav.cycle === action.cycle ? nav : { ...nav, cycle: action.cycle };
    case "schedule": return { ...nav, view: "schedule" };
    case "guide": return { ...nav, view: "guide", step: action.restart ? 0 : nav.step };
    case "step": {
      const n = (GUIDES[guideKey(nav.brand, nav.family)] || GUIDES.generic).steps.length;
      const step = Math.min(n - 1, Math.max(0, action.step));
      return nav.view === "guide" && nav.step === step ? nav : { ...nav, view: "guide", step };
    }
    case "done": return { ...nav, view: "done" };
    default: return nav;
  }
}
