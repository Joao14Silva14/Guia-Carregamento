import React, { useState, useEffect, useRef, useMemo, useLayoutEffect } from "react";
import { BRANDS, GUIDES, ALIAS, TOP, norm, initials, logoUrl, photoFor, STORE, deviceHTML, DEVICE_CSS, themeFor, appLabel, SKIN, shotFor, CAR_SVG, LOGO, setMS, setDays, storeLinks } from "./engine.js";
import { LANGS, langInfo, langFromQuery, savedLang, preferredLanguage, persistLang, fill, trHTML } from "./i18n/index.js";
import { INITIAL, SECTIONS, OTHER_HASH, fromHash, navFromPath, pathFor, hashFor, brandPath, modelPath, seoBrand, seoModel, transition, topicPath } from "./navigation.js";
import { ERSE_URL, TARIFF_URL, WALLBOX_URL, FAQ_IDS, syncPageMetadata, pageOf, crumbs } from "./seo.js";
import { BASE } from "./base.js";
import { PRICE, priceWithVat } from "./offer.js";
import { SPECS, POINTS, hasSpecs, familyCharging, siteCatalog, energy, cost, vazioSpan } from "./charging.js";
import { hoursAt, lisbonDay } from "./hours.js";
/*
 * Goldenergy · Guia para programar o carregamento do carro elétrico nas horas de vazio — INTERFACE
 * React 18 + Tailwind CSS. Textos em src/i18n/*.json (PT é a fonte). Dados e maquetas em src/engine.js.
 * Estrutura: veículo → horário → um passo de cada vez → conclusão.
 */

/* ===================== Oferta comercial (editar aqui) =====================
   Valores de goldenergy.pt/mobilidade-eletrica/carregar-em-casa (17-11-2026). VALIDAR com Marketing/Jurídico antes de publicar.
   Os textos das notas legais estão em i18n (chaves offer.*). */
const OFFER = {
  ...PRICE,           /* preço, IVA e consumo médio: src/offer.js */
  descontoClientes: "+35%",
  telefone: "800 501 070",
  telefoneHref: "tel:+351800501070",
  adesao: TARIFF_URL,
  pagina: TARIFF_URL,
  precosPdf: "https://goldenergy.pt/resources/data/website/documentos/precos_lp_carregar_em_casa.pdf",
  solar: "https://goldenergy.pt/paineis-solares/",
  wallbox: WALLBOX_URL,
};
const IMG = { hero: BASE + "img/electric-love-casa.webp" };
const PIXEL = "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";
const USE_UTM = false;
const utm = (url, content) => !USE_UTM ? url : url + (url.includes("?") ? "&" : "?") + "utm_source=guia-carregamento&utm_medium=referral&utm_campaign=carregar-em-casa&utm_content=" + content;
const track = (id, extra) => { try { (window.dataLayer = window.dataLayer || []).push({ event: "cta_click", cta_id: id, ...(extra || {}) }); } catch (e) { } };
/* Imagens externas (logótipos jsdelivr, fotos Wikimedia/EV Database): "auto" desliga-as dentro de iframes com CSP restritiva */
const REMOTE_IMAGES = "auto";
const REMOTE = REMOTE_IMAGES === "auto"
  ? (() => { try { return typeof window === "undefined" || window.self === window.top; } catch (e) { return false; } })()
  : !!REMOTE_IMAGES;
const OTHER = { name: "__other", guide: "generic", app: "", families: [], other: true };
const cx = (...a) => a.filter(Boolean).join(" ");
const BRAND_HUE = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const famLabel = (b, f) => (b.name === "Smart" && /^\d$/.test(f.name) ? "#" + f.name : f.name);
function guideFor(b, f) { if (!b) return null; const gk = (f && f.guide) || b.guide; return { gk, g: GUIDES[gk] || GUIDES.generic }; }

/* ===================== i18n em runtime ===================== */
/* Lua (vazio) e sol (fora de vazio) junto aos termos de cada idioma */
const VZ = {
  pt: { re: /(fora d[oe] vazio|\bvazio\b|à noite|durante o dia)/gi, sun: s => /^fora|dia$/i.test(s) },
  es: { re: /(fuera de(?:l| las horas)? valle|(?:\b(?:horas|periodo|horario) )?\bvalle\b|por la noche|durante el día)/gi, sun: s => /^fuera|día$/i.test(s) },
  en: { re: /(\boff-peak\b|\bpeak\b|at night|during the day)/gi, sun: s => /^peak|day$/i.test(s) },
  fr: { re: /(heures? pleines?|heures? creuses?|la nuit|en journée|pendant la journée)/gi, sun: s => /pleine|journée/i.test(s) },
  de: { re: /(Hochtarif\w*|Niedertarif\w*|nachts|tagsüber)/g, sun: s => /^(Hoch|tags)/.test(s) },
};
function makeI18n(lang, dict, pt) {
  const ui = (dict && dict.ui) || {}, pui = (pt && pt.ui) || {};
  const g = (dict && dict.g) || {}, m = (dict && dict.m) || {};
  const info = langInfo(lang);
  const t = (k, vars) => fill(ui[k] != null ? ui[k] : pui[k] != null ? pui[k] : k, vars);
  const nf = (() => { try { return new Intl.NumberFormat(info.num, { style: "currency", currency: "EUR" }); } catch (e) { return null; } })();
  const nfx = (() => { try { return new Intl.NumberFormat(info.num, { minimumFractionDigits: 4, maximumFractionDigits: 4 }); } catch (e) { return null; } })();
  const nf1 = (() => { try { return new Intl.NumberFormat(info.num, { maximumFractionDigits: 1 }); } catch (e) { return null; } })();
  const df = (() => { try { return new Intl.DateTimeFormat(info.num, { month: "long", year: "numeric", timeZone: "UTC" }); } catch (e) { return null; } })();
  const n1 = x => (nf1 ? nf1.format(x) : String(Math.round(x * 10) / 10).replace(".", ","));
  return {
    lang, info, t, m: lang === "pt" ? null : m,
    tg: s => (s && g[s] != null ? g[s] : s),
    tm: s => (s && m[s] != null ? m[s] : s),
    eur: x => (nf ? nf.format(x) : x.toFixed(2).replace(".", ",") + " €"),
    num4: x => (nfx ? nfx.format(x) : String(x)),
    kw: x => n1(x) + "\u00a0kW",
    kwh: x => n1(x) + "\u00a0kWh",
    month: iso => (iso && df ? df.format(new Date(iso + "T12:00:00Z")) : iso || ""),
    vz: VZ[lang] || VZ.pt,
    days: String(t("mock.days")).split(","),
  };
}
const I18n = React.createContext(null);
const useL = () => React.useContext(I18n);
/* Só depois de arrancar no navegador se usa o que depende do aparelho (loja da app), para o HTML do servidor coincidir */
const Hydrated = React.createContext(false);
/* Horas de vazio em vigor (src/hours.js): muda sozinho a 1 de janeiro de 2027 */
const Hours = React.createContext(hoursAt());
const useHours = () => React.useContext(Hours);
const useStore = () => (React.useContext(Hydrated) ? STORE : "google");
/* Texto com <b>…</b> e {variáveis} (que podem ser nós React); acrescenta lua/sol aos termos de vazio */
function Tx({ k, vars, text, plain }) {
  const L = useL();
  const src = text != null ? text : L.t(k);
  const out = [];
  String(src).split(/(<b>.*?<\/b>|\{\w+\})/g).forEach((part, i) => {
    if (!part) return;
    const v = /^\{(\w+)\}$/.exec(part);
    if (v) out.push(<React.Fragment key={i}>{vars && vars[v[1]] != null ? vars[v[1]] : part}</React.Fragment>);
    else if (part.startsWith("<b>")) out.push(<b key={i} className="font-bold text-[color:var(--ge-ink)]">{plain ? part.slice(3, -4) : vzText(part.slice(3, -4), i, L)}</b>);
    else out.push(...(plain ? [part] : vzText(part, i, L)));
  });
  return <>{out}</>;
}
const vzText = (str, k, L) => String(str).split(L.vz.re).map((t, j) =>
  !t ? null : (j % 2 === 1) ? (L.vz.sun(t) ? <Fv key={k + "-" + j}>{t}</Fv> : <Vz key={k + "-" + j}>{t}</Vz>) : t);

/* Texto dos guias: <b>…</b>, {app}, {inicio}, {fim} → nós React (traduzido pela chave PT) */
function Rich({ text, b, p, link = false }) {
  const L = useL();
  const out = [];
  String(L.tg(text)).split(/(<b>.*?<\/b>|\{app\}|\{inicio\}|\{fim\})/g).forEach((part, i) => {
    if (!part) return;
    if (part === "{app}") out.push(b.app ? (link ? <AppName key={i} name={b.app} /> : <b key={i} className="font-bold text-[color:var(--ge-ink)]">{b.app}</b>) : (b.other ? L.t("app.fromBrand") : L.t("app.officialOf", { brand: b.name })));
    else if (part === "{inicio}" || part === "{fim}") out.push(<Time key={i}>{part === "{inicio}" ? p.s : p.e}</Time>);
    else if (part.startsWith("<b>")) out.push(<b key={i} className="font-bold text-[color:var(--ge-ink)]">{vzText(part.slice(3, -4), i, L)}</b>);
    else out.push(...vzText(part, i, L));
  });
  return <>{out}</>;
}
const famName = (L, b, f) => famLabel(b, f).replace(/\((comercial|quadriciclo|pick-up)\)/, (m0, k) => "(" + L.t("fam." + k) + ")");
const brandName = (L, b) => (b.other ? L.t("other.brand") : b.name);

/* ===================== Ícones (traço simples) ===================== */
const IC = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  check: <path d="m5 12 5 5L20 7" />,
  chevL: <path d="m15 18-6-6 6-6" />,
  chevR: <path d="m9 6 6 6-6 6" />,
  chevD: <path d="m6 9 6 6 6-6" />,
  chevU: <path d="m6 15 6-6 6 6" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  link: <><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>,
  plug: <><path d="M9 2v6M15 2v6" /><path d="M6 8h12v4a6 6 0 0 1-12 0z" /><path d="M12 18v4" /></>,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>,
  bulb: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z" /></>,
  ext: <><path d="M14 4h6v6" /><path d="M20 4 10 14" /><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
  share: <><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></>,
  chat: <path d="M4 19.5 5.3 15A8 8 0 1 1 9 18.7z" />,
  car: <><path d="M5 16V11l2-5h10l2 5v5" /><path d="M3 16h18v3H3z" /><circle cx="7.5" cy="13" r=".8" /><circle cx="16.5" cy="13" r=".8" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
  sunIc: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
};
const Icon = ({ n, className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{IC[n]}</svg>
);
const GPlay = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false"><path d="M4.2 2.6 13.8 12l-9.6 9.4c-.4-.2-.7-.7-.7-1.3V3.9c0-.6.3-1.1.7-1.3z" fill="#00A0FF" /><path d="m17.1 8.7-3.3 3.3-9.6-9.4c.2-.1.5-.1.8 0l12.1 6.1z" fill="#00D46A" /><path d="m17.1 15.3-12.1 6.1c-.3.1-.6.1-.8 0l9.6-9.4 3.3 3.3z" fill="#FF3A44" /><path d="m20.6 13.1-3.5 2.2-3.3-3.3 3.3-3.3 3.5 2.2c.8.5.8 1.7 0 2.2z" fill="#FFC500" /></svg>
);
const Apple = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z" /></svg>
);
/* Lua = vazio · Sol = fora de vazio */
const Moon = ({ className = "mr-[0.2em] inline-block h-[1.05em] w-[1.05em] align-[-0.16em]" }) => (
  <svg viewBox="0 0 24 24" className={cx("flex-none", className)} aria-hidden="true" focusable="false"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="#382F83" stroke="#382F83" strokeWidth="1.5" strokeLinejoin="round" /></svg>
);
const Sun = ({ className = "mr-[0.2em] inline-block h-[1.1em] w-[1.1em] align-[-0.18em]" }) => (
  <svg viewBox="0 0 24 24" className={cx("flex-none", className)} aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.5" fill="#FFC845" stroke="#7A4B00" strokeWidth="1.6" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5" stroke="#7A4B00" strokeWidth="1.6" strokeLinecap="round" /></svg>
);
const Vz = ({ children }) => { const L = useL(); return <span className="whitespace-nowrap"><Moon />{children != null ? children : L.t("vz.word")}</span>; };
const Fv = ({ children }) => { const L = useL(); return <span className="whitespace-nowrap"><Sun />{children != null ? children : L.t("fv.word")}</span>; };
const Time = ({ children }) => <span className="whitespace-nowrap rounded-md bg-[color:var(--ge-mint)] px-1.5 font-bold tabular-nums text-[color:var(--ge-success)]">{children}</span>;
const Ext = () => { const L = useL(); return <span className="sr-only"> ({L.t("a11y.newWindow")})</span>; };
const A = ({ href, children, className, onClick }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={cx("ge-link", className)}>{children}<Ext /></a>
);
/* Ligação interna: <a href> real (motores de pesquisa, abrir noutro separador) que navega sem recarregar */
const RouteLink = ({ href, onNav, children, ...rest }) => (
  <a href={href} {...rest} onClick={e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.altKey || e.shiftKey || e.ctrlKey) return;
    e.preventDefault(); onNav();
  }}>{children}</a>
);
/* Caminho de navegação (breadcrumbs): Início › Mobilidade elétrica › Como carregar › Marca › Modelo */
function Crumbs({ page, onHome, onBrand }) {
  const L = useL();
  const items = crumbs(page);
  return (
    <nav aria-label={L.t("crumb.label")} className="ge-crumbs print:hidden">
      <ol>
        {items.map((c, i) => {
          const name = c.key ? L.t(c.key) : c.name;
          return (
            <li key={i} className={c.external ? "is-ext" : undefined}>
              {i === items.length - 1 ? <span aria-current="page">{name}</span>
                : c.external ? <a href={c.href} className="ge-focus">{name}</a>
                : <RouteLink href={c.href} onNav={i === 2 ? onHome : onBrand} className="ge-focus">{name}</RouteLink>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* Nome da app com ligação para a loja do sistema operativo de quem visita */
function AppName({ name }) {
  const L = useL();
  const os = useStore();
  const s = storeLinks(name, L.info.hl, L.info.cc);
  if (!s) return <b className="font-bold">{name}</b>;
  const store = os === "apple" ? "App Store" : "Google Play";
  return (
    <a href={os === "apple" ? s.apple : s.google} target="_blank" rel="noopener noreferrer" onClick={() => track("app_store_" + os)} className="ge-link font-bold">
      {name}<span className="sr-only"> ({L.t("a11y.openIn", { store })})</span><Icon n="ext" className="ml-0.5 inline-block h-[0.85em] w-[0.85em] align-[-0.05em]" />
    </a>
  );
}

/* ===================== Componentes base ===================== */
/* Logótipo da marca (com iniciais quando a imagem falha) — tamanho fixo, sem saltos de layout */
function BrandLogo({ b, size = "md" }) {
  const [fail, setFail] = useState(false);
  const dim = { xs: "h-7 w-7 text-[10px] rounded-lg p-1", sm: "h-9 w-9 text-xs rounded-xl p-1", md: "h-12 w-12 text-sm rounded-xl p-1.5", lg: "h-14 w-14 text-base rounded-2xl p-1.5" }[size];
  const isOther = !b || b.other;
  return (
    <span className={cx("brand-logo flex flex-none items-center justify-center overflow-hidden border border-[color:var(--ge-line-soft)] bg-white", dim)} aria-hidden="true">
      {isOther ? <Icon n="car" className="h-3/4 w-3/4 text-[color:var(--ge-muted)]" />
        : (fail || !REMOTE) ? <b className="flex h-full w-full items-center justify-center rounded-md font-black tracking-tight" style={{ background: "hsl(" + BRAND_HUE(b.name) + " 45% 93%)", color: "hsl(" + BRAND_HUE(b.name) + " 55% 28%)" }}>{initials(b.name)}</b>
        : <img src={logoUrl(b.name)} alt="" loading="lazy" decoding="async" width="48" height="48" className="h-full w-full object-contain" onError={() => setFail(true)} />}
    </span>
  );
}
/* Fotografia do modelo: esqueleto enquanto carrega, silhueta se falhar */
function CarPhoto({ photo, alt, className }) {
  const [state, setState] = useState("load");
  useEffect(() => setState("load"), [photo && photo.src]);
  if (!photo || state === "fail") return <span className={cx("flex items-center justify-center bg-[color:var(--ge-soft)] text-[#9A95A8] [&>svg]:w-3/4", className)} dangerouslySetInnerHTML={{ __html: CAR_SVG }} />;
  return (
    <span className={cx("relative block overflow-hidden bg-[color:var(--ge-soft)]", className)}>
      {state === "load" && <span className="ge-skel absolute inset-0" aria-hidden="true" />}
      <img src={photo.src} alt={alt} loading="lazy" decoding="async" onLoad={() => setState("ok")} onError={() => setState("fail")}
        className={cx("h-full w-full object-cover motion-safe:transition-opacity motion-safe:duration-200", state === "ok" ? "opacity-100" : "opacity-0")} />
    </span>
  );
}
/* Fontes das maquetas (Google Fonts): só a família da app mostrada, uma vez */
const GFONTS = { "Roboto": "Roboto:wght@300;400;500;600;700" };
const fontsLoaded = new Set();
function loadMockFont(ff) {
  const m = /'([^']+)'/.exec(ff || ""), fam = m && m[1];
  if (!fam || !GFONTS[fam] || fontsLoaded.has(fam) || typeof document === "undefined") return;
  fontsLoaded.add(fam);
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=" + GFONTS[fam] + "&display=swap";
  document.head.appendChild(l);
}
/* Telemóvel com a ilustração do ecrã da app (traduzida), com transição suave entre ecrãs */
function PhoneMock({ g, b, p, gk, screen, family, photo }) {
  const L = useL();
  const s = g.screens[screen];
  const { k, T, key } = themeFor(g, s, b);
  const cap = L.tm(s.cap || s.t || "") || L.t("mock.screen");
  const label = L.tm(appLabel(k, T, b)) + " · " + cap;
  const shot = shotFor(gk, b, screen);
  const [shotFail, setShotFail] = useState(false);
  const html = useMemo(() => {
    setDays(L.days); setMS({ screen, family, photo });
    const h = trHTML(deviceHTML(g, b, p), L.m);
    return L.m ? h.replace(/\((comercial|quadriciclo|pick-up)\)/g, (_, k) => "(" + L.t("fam." + k) + ")") : h;
  }, [g, b, p.s, p.e, screen, family, photo, L]);
  const sk = (SKIN && SKIN[key]) || {};
  useEffect(() => { loadMockFont(sk.ff); loadMockFont(sk.hf); }, [sk.ff, sk.hf]);
  return (
    <figure className="m-0 flex flex-col items-center">
      <div key={gk + "-" + screen} className="ge-in ge-phone w-[272px] max-w-full">
        {shot && !shotFail
          ? <img src={shot} alt={L.t("mock.realShot", { label })} decoding="async" onError={() => setShotFail(true)} className="w-full rounded-[2.5rem] border-[.55rem] border-[#0A0A0A] bg-white shadow-[var(--sh-3)]" />
          : <><div className="gm" lang={L.info.html} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} /><span className="sr-only">{L.t("mock.illustration", { label })}</span></>}
      </div>
      <figcaption className="mt-3 max-w-[272px] text-center text-sm leading-snug text-[color:var(--ge-muted)]">
        <b className="font-bold text-[color:var(--ge-ink)]">{cap}</b>
        <span className="block text-xs">{L.t("mock.disclaimer")}</span>
      </figcaption>
    </figure>
  );
}
/* Botões das duas lojas: a do sistema detetado primeiro e em destaque */
function StoreButtons({ app, size = "md" }) {
  const L = useL();
  const os = useStore();
  const s = storeLinks(app, L.info.hl, L.info.cc);
  if (!s) return null;
  const items = [["google", "Google Play", <GPlay key="g" />], ["apple", "App Store", <Apple key="a" />]];
  if (os === "apple") items.reverse();
  return (
    <div className="ge-store-row">
      {items.map(([id, label, ic], i) => (
        <a key={id} href={s[id]} target="_blank" rel="noopener noreferrer" onClick={() => track("app_store_" + id, { app })}
          className={cx("ge-btn", i === 0 ? "ge-btn--ink" : "ge-btn--ghost", size === "sm" ? "min-h-[44px] px-4 text-[0.95rem]" : "px-5")}>
          {ic}<span><span className="sr-only">{L.t("store.get", { app })} </span>{label}</span><Ext />
        </a>
      ))}
    </div>
  );
}
const Callout = ({ tone = "tip", title, icon, children, className }) => (
  <aside className={cx(className, "flex gap-3.5 rounded-[var(--r-m)] border p-4 sm:p-5", tone === "power" ? "border-[#CFC9EA] bg-[#F3F1FB]" : tone === "warn" ? "border-[#F2DDB0] bg-[color:var(--ge-amber-bg)]" : "border-[#BDEBD8] bg-[color:var(--ge-mint)]")}>
    <span className={cx("flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-white", tone === "power" ? "text-[color:var(--ge-blue)]" : tone === "warn" ? "text-[color:var(--ge-warning)]" : "text-[color:var(--ge-success)]")}><Icon n={icon} /></span>
    <div className="min-w-0 flex-1">
      <h3 className="font-black leading-tight text-[color:var(--ge-ink)]">{title}</h3>
      <div className="mt-1 space-y-2 text-[0.98rem] leading-relaxed text-[#3A3648]">{children}</div>
    </div>
  </aside>
);

/* ===================== Cabeçalho: idioma ===================== */
function LangMenu({ lang, onChange }) {
  const L = useL();
  const [open, setOpen] = useState(false);
  const [act, setAct] = useState(0);
  const btn = useRef(null), list = useRef(null), wrap = useRef(null);
  const cur = langInfo(lang);
  useEffect(() => {
    if (!open) return;
    const i = Math.max(0, LANGS.findIndex(l => l.code === lang)); setAct(i);
    setTimeout(() => { const el = list.current && list.current.querySelectorAll("[role=option]")[i]; el && el.focus(); }, 0);
    const onDoc = e => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [open]);
  const pick = c => { setOpen(false); btn.current && btn.current.focus(); if (c !== lang) onChange(c); };
  const onKey = e => {
    const n = LANGS.length;
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); btn.current && btn.current.focus(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const i = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (act + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
      setAct(i); const el = list.current.querySelectorAll("[role=option]")[i]; el && el.focus();
    }
    if (e.key === "Tab") setOpen(false);
  };
  return (
    <div ref={wrap} role="search" aria-label={L.t("search.label")} className="relative">
      <button ref={btn} type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={L.t("lang.label") + ": " + cur.name}
        onClick={() => setOpen(o => !o)} onKeyDown={e => { if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); } }}
        className="ge-focus flex h-11 min-w-[44px] items-center gap-1.5 rounded-full border border-[color:var(--ge-line)] bg-white px-3 text-sm font-bold text-[color:var(--ge-ink)] hover:border-[color:var(--ge-ink)] motion-safe:transition-colors">
        <Icon n="globe" className="h-[18px] w-[18px] text-[color:var(--ge-blue)]" /><span>{cur.label}</span>
        <Icon n="chevD" className={cx("hidden h-4 w-4 sm:block motion-safe:transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul ref={list} role="listbox" aria-label={L.t("lang.label")} onKeyDown={onKey}
          className="ge-in absolute right-0 top-[calc(100%+8px)] z-50 w-56 rounded-2xl border border-[color:var(--ge-line-soft)] bg-white p-1.5 shadow-[var(--sh-3)]">
          {LANGS.map((l, i) => (
            <li key={l.code} role="option" aria-selected={l.code === lang} tabIndex={i === act ? 0 : -1} lang={l.html}
              onClick={() => pick(l.code)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(l.code); } }}
              className={cx("ge-focus flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl px-3 text-[0.98rem] outline-none hover:bg-[color:var(--ge-soft)] focus:bg-[color:var(--ge-soft)]", l.code === lang && "font-bold")}>
              <span className={cx("flex h-7 w-9 flex-none items-center justify-center rounded-md text-xs font-black", l.code === lang ? "bg-[color:var(--ge-green)] text-[color:var(--ge-ink)]" : "bg-[color:var(--ge-soft)] text-[color:var(--ge-muted)]")}>{l.label}</span>
              <span className="flex-1">{l.name}</span>
              {l.code === lang && <Icon n="check" className="h-4 w-4 text-[color:var(--ge-success)]" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ===================== Pesquisa (tolerante a erros) ===================== */
const INDEX = [];
BRANDS.forEach(b => b.families.forEach((f, fi) => {
  const name = norm(b.name + " " + f.name), extra = norm((ALIAS[b.name] || "") + " " + f.versions.map(v => v.name).join(" "));
  INDEX.push({ b, f, fi, name, txt: name + " " + extra, words: Array.from(new Set((name + " " + extra).split(/[^a-z0-9]+/).filter(Boolean))), top: TOP.indexOf(b.name) });
}));
/* Distância de edição curta (Damerau simplificada), limitada para ser rápida */
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j), pp = null;
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
      cur.push(v); if (v < best) best = v;
    }
    if (best > max) return max + 1;
    pp = prev; prev = cur;
  }
  return prev[b.length];
}
function searchCars(q) {
  const tq = norm(q.trim()); if (tq.length < 2) return [];
  const parts = tq.split(/\s+/).filter(Boolean), squash = tq.replace(/[^a-z0-9]/g, "");
  const out = [];
  for (const x of INDEX) {
    let score = 0, ok = true;
    for (const pt of parts) {
      if (x.words.some(w => w.startsWith(pt))) score += 4;
      else if (x.txt.includes(pt)) score += 3;
      else if (pt.length >= 3) {
        const max = pt.length >= 6 ? 2 : 1;
        const d = Math.min(...x.words.map(w => Math.min(lev(pt, w.slice(0, pt.length), max), lev(pt, w.slice(0, pt.length + 1), max), lev(pt, w, max))));
        if (d <= max) score += 2 - d * 0.5; else { ok = false; break; }
      } else { ok = false; break; }
    }
    if (!ok && squash.length >= 3 && x.txt.replace(/[^a-z0-9]/g, "").includes(squash)) { ok = true; score = 3 * parts.length; }
    if (!ok) continue;
    if (x.name.startsWith(tq)) score += 3;
    if (x.f.old) score -= 0.5;
    if (x.top > -1) score += 0.3;
    out.push({ ...x, score });
  }
  return out.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, 8);
}
function Hl({ s, q }) {
  const parts = norm(q.trim()).split(/\s+/).filter(p => p.length >= 2), ns = norm(s);
  const r = []; parts.forEach(pt => { const i = ns.indexOf(pt); if (i > -1) r.push([i, i + pt.length]); });
  if (!r.length) return s;
  r.sort((a, b) => a[0] - b[0]);
  const out = []; let last = 0;
  r.forEach(([a, z], k) => { if (a < last) return; out.push(s.slice(last, a)); out.push(<mark key={k} className="rounded-sm bg-[color:var(--ge-mint-2)] text-[color:var(--ge-ink)]">{s.slice(a, z)}</mark>); last = z; });
  out.push(s.slice(last)); return out;
}
function CarSearch({ onPick, onOther, inputRef, say }) {
  const L = useL();
  const [q, setQ] = useState(""), [open, setOpen] = useState(false), [act, setAct] = useState(-1), [maxH, setMaxH] = useState(null);
  const wrap = useRef(null), results = useRef(null);
  const hits = useMemo(() => searchCars(q), [q]);
  const show = open && norm(q.trim()).length >= 2;
  const count = hits.length + 1;
  useEffect(() => { if (norm(q.trim()).length >= 2) say(hits.length ? L.t("search.results", { n: hits.length }) : L.t("search.none")); }, [q]);
  /* Telemóvel: a lista nunca fica escondida pelo teclado */
  useEffect(() => {
    if (!show || typeof window === "undefined") return;
    const fit = () => {
      const vv = window.visualViewport, el = inputRef.current; if (!el) return;
      const h = (vv ? vv.height + vv.offsetTop : window.innerHeight) - el.getBoundingClientRect().bottom - 12;
      setMaxH(Math.max(72, Math.min(420, h)));
    };
    fit(); const vv = window.visualViewport;
    vv && vv.addEventListener("resize", fit); window.addEventListener("scroll", fit, { passive: true });
    return () => { vv && vv.removeEventListener("resize", fit); window.removeEventListener("scroll", fit); };
  }, [show]);
  useEffect(() => {
    if (!show || act < 0) return;
    const list = results.current, item = document.getElementById("qo" + act);
    if (!list || !item) return;
    const box = list.getBoundingClientRect(), row = item.getBoundingClientRect();
    if (row.top < box.top) list.scrollTop -= box.top - row.top;
    if (row.bottom > box.bottom) list.scrollTop += row.bottom - box.bottom;
  }, [act, show]);
  const choose = i => {
    setOpen(false); setAct(-1);
    if (i >= hits.length) { setQ(""); onOther(); return; }
    const h = hits[i]; setQ(h.b.name + " " + h.f.name); onPick(h.b.name, h.fi, true);
  };
  const onKey = e => {
    if (!show) { if (e.key === "ArrowDown" && q.trim().length >= 2) { setOpen(true); e.preventDefault(); } return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setAct(a => (a + 1) % count); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAct(a => (a - 1 + count) % count); }
    else if (e.key === "Enter") { e.preventDefault(); choose(act > -1 ? act : 0); }
    else if (e.key === "Escape") { setOpen(false); setAct(-1); }
  };
  const onFocus = () => {
    setOpen(true);
    if (typeof window !== "undefined" && window.innerWidth < 768 && wrap.current && wrap.current.scrollIntoView) setTimeout(() => {
      const el = wrap.current;
      if (el && document.activeElement === inputRef.current) el.scrollIntoView({ block: "start", behavior: "instant" });
    }, 250);
  };
  return (
    <div ref={wrap} className="relative">
      <label htmlFor="q" className="mb-2 block text-[1.05rem] font-bold text-[color:var(--ge-ink)]">{L.t("search.label")}</label>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[color:var(--ge-muted)]"><Icon n="search" className="h-[22px] w-[22px]" /></span>
        <input id="q" ref={inputRef} type="search" value={q} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search"
          placeholder={L.t("search.placeholder")}
          role="combobox" aria-expanded={show} aria-controls={show ? "qres" : undefined} aria-autocomplete="list" aria-describedby="qHint"
          aria-activedescendant={show && act > -1 ? "qo" + act : undefined}
          onChange={e => { setQ(e.target.value); setOpen(true); setAct(-1); }}
          onFocus={onFocus} onBlur={() => setTimeout(() => setOpen(false), 160)} onKeyDown={onKey}
          className="h-14 w-full rounded-2xl border-2 border-[color:var(--ge-line)] bg-white pl-12 pr-12 text-[1.05rem] text-[color:var(--ge-ink)] shadow-[var(--sh-1)] placeholder:text-[#77728A] hover:border-[#B9B3C6] focus:border-[color:var(--ge-success)] focus:outline-none focus:ring-4 focus:ring-[#40DDA6]/40 motion-safe:transition-[border-color,box-shadow] [&::-webkit-search-cancel-button]:hidden" />
        {q && <button type="button" onClick={() => { setQ(""); inputRef.current && inputRef.current.focus(); }} aria-label={L.t("search.clear")}
          className="ge-focus absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[color:var(--ge-muted)] hover:bg-[color:var(--ge-soft)]"><Icon n="x" className="h-5 w-5" /></button>}
      </div>
      <p id="qHint" className="sr-only">{L.t("search.hint")}</p>
      {show && (
        <ul ref={results} id="qres" role="listbox" aria-label={L.t("search.listLabel")} style={maxH ? { maxHeight: maxH } : undefined}
          className="ge-in absolute left-0 right-0 top-[calc(100%+8px)] z-30 max-h-[420px] overflow-y-auto overscroll-contain rounded-2xl border border-[color:var(--ge-line-soft)] bg-white p-1.5 shadow-[var(--sh-3)]">
          {hits.length === 0 && <li className="px-3 py-3 text-[0.98rem] text-[color:var(--ge-muted)]" role="presentation">{L.t("search.noneLong")}</li>}
          {hits.map((h, i) => (
            <li key={h.b.name + h.fi} id={"qo" + i} role="option" aria-selected={act === i}
              onMouseDown={e => e.preventDefault()} onClick={() => choose(i)} onMouseMove={() => act !== i && setAct(i)}
              className={cx("flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl px-2.5 py-1.5", act === i ? "bg-[color:var(--ge-mint)]" : "hover:bg-[color:var(--ge-soft)]")}>
              <BrandLogo b={h.b} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[1.02rem] font-bold text-[color:var(--ge-ink)]"><Hl s={h.b.name + " " + famName(L, h.b, h.f)} q={q} /></span>
                <span className="block truncate text-sm text-[color:var(--ge-muted)]">{h.f.old ? L.t("search.oldModel") + " · " : ""}{h.b.app ? L.t("search.appLine", { app: h.b.app }) : L.t("search.noApp")}</span>
              </span>
              <Icon n="chevR" className="h-4 w-4 flex-none text-[#9A95A8]" />
            </li>
          ))}
          <li id={"qo" + hits.length} role="option" aria-selected={act === hits.length}
            onMouseDown={e => e.preventDefault()} onClick={() => choose(hits.length)} onMouseMove={() => act !== hits.length && setAct(hits.length)}
            className={cx("mt-1 flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border-t border-[color:var(--ge-line-soft)] px-2.5 py-1.5", act === hits.length ? "bg-[color:var(--ge-mint)]" : "hover:bg-[color:var(--ge-soft)]")}>
            <BrandLogo b={OTHER} size="sm" />
            <span className="min-w-0 flex-1"><span className="block font-bold">{L.t("other.title")}</span><span className="block text-sm text-[color:var(--ge-muted)]">{L.t("other.sub")}</span></span>
          </li>
        </ul>
      )}
    </div>
  );
}

/* ===================== Custo aos 100 km (com explicação) ===================== */
function Cost100() {
  const L = useL();
  const v = L.eur(OFFER.consumo100 * OFFER.precoNum * (1 + OFFER.iva));
  const calc = L.t("cost.calc", { kwh: OFFER.consumo100, price: L.num4(OFFER.precoNum) + " €/kWh", vat: Math.round(OFFER.iva * 100), v });
  return (
    <InfoLine id="tipCusto" label={L.t("cost.how")} title={L.t("cost.howTitle")}
      tip={<><span className="mt-1 block font-semibold tabular-nums text-[color:var(--ge-green)]">{calc}</span><span className="mt-1 block text-white/85">{L.t("cost.note", { kwh: OFFER.consumo100 })}</span></>}
      className="rounded-2xl bg-white/80 py-1.5 pl-4 pr-1.5 text-[1.02rem] font-semibold text-[color:var(--ge-ink)]">
      <Tx k="cost.lead" vars={{ v: <b className="text-2xl font-black tabular-nums text-[color:var(--ge-blue)]">{v}</b> }} />
    </InfoLine>
  );
}

/* ===================== Escolha da marca e do modelo ===================== */
function BrandPicker({ b, f, onBrand, onModel, onOther }) {
  const L = useL();
  const [all, setAll] = useState(false);
  const top = TOP.map(n => BRANDS.find(x => x.name === n)).filter(Boolean).slice(0, 10);
  const chip = (x, on, onClick) => (
    <RouteLink key={x.name} href={on ? BASE : brandPath(x.name)} onNav={onClick} aria-current={on ? "page" : undefined} aria-label={on ? x.name + ". " + L.t("pick.clear") : undefined} title={on ? L.t("pick.clear") : undefined} className="ge-brand-chip ge-focus">
      <BrandLogo b={x} size="xs" /><span className="ge-brand-chip-l">{x.name}</span>
    </RouteLink>
  );
  return (
    <div className="mt-4">
      {b ? (
        <div className="ge-in">
          <div className="mb-3 flex flex-wrap items-center gap-3">{chip(b, true, () => onBrand(b.name))}<span className="text-sm text-[color:var(--ge-muted)]">{L.t("flow.changeBrandHint")}</span></div>
          <p id="famLbl" className="mb-2.5 flex items-center gap-2 font-bold text-[color:var(--ge-ink)]">{L.t("pick.model", { brand: b.name })}</p>
          <div role="group" aria-labelledby="famLbl" className="ge-chip-grid ge-chip-grid--models">
            {b.families.map((x, i) => (
              <RouteLink key={x.name} href={f === x ? brandPath(b.name) : modelPath(b.name, i)} onNav={() => onModel(i)} aria-current={f === x ? "true" : undefined} className="ge-model-chip ge-focus">
                <span className="model-chip-label">{famName(L, b, x)}</span>{x.old && <span className="model-chip-note">· {L.t("pick.old")}</span>}
              </RouteLink>
            ))}
          </div>
        </div>
      ) : (
        <>
          <p id="topLbl" className="mb-2 text-sm font-bold uppercase tracking-[.08em] text-[color:var(--ge-muted)]">{L.t("pick.quick")}</p>
          <div role="group" aria-labelledby="topLbl" className="ge-chip-grid">
            {top.map(x => chip(x, false, () => onBrand(x.name)))}
            <button type="button" aria-expanded={all} aria-controls={all ? "allBrands" : undefined} onClick={() => setAll(a => !a)} className="ge-chip ge-chip--all ge-focus pl-3.5">
              <Icon n="list" className="h-5 w-5 text-[color:var(--ge-blue)]" /><span>{all ? L.t("pick.lessBrands") : L.t("pick.allBrands", { n: BRANDS.length })}</span>
            </button>
          </div>
          {all && (
            <div id="allBrands" className="ge-in mt-3 rounded-2xl border border-[color:var(--ge-line-soft)] bg-white p-2">
              <ul className="grid max-h-[320px] grid-cols-2 gap-1 overflow-y-auto overscroll-contain sm:grid-cols-3 lg:grid-cols-4" aria-label={L.t("pick.allBrandsLabel")}>
                {BRANDS.map(x => (
                  <li key={x.name}><RouteLink href={brandPath(x.name)} onNav={() => { onBrand(x.name); setAll(false); }}
                    className="ge-brand-list-item ge-focus">
                    <BrandLogo b={x} size="xs" /><span className="truncate">{x.name}</span></RouteLink></li>
                ))}
                <li><button type="button" onClick={() => { onOther(true); setAll(false); }} className="ge-brand-list-item ge-focus"><BrandLogo b={OTHER} size="xs" /><span className="truncate">{L.t("other.short")}</span></button></li>
              </ul>
            </div>
          )}
        </>
      )}
      <button type="button" onClick={() => onOther(true)} className="ge-link ge-focus mt-2 inline-flex min-h-[44px] items-center text-[0.98rem]">{L.t("pick.notListed")}</button>
    </div>
  );
}

/* ===================== Horário de vazio (informativo) ===================== */
/* Até 31/12/2026: aviso das horas novas. De 01/01/2027 a 31/03/2027: nota de confirmação. Depois: nada. */
function HoursChange({ className }) {
  const L = useL(), H = useHours();
  if (H.phase === "steady") return null;
  const n = H.next;
  return H.phase === "before" ? (
    <Callout tone="warn" icon="info" title={L.t("vz.2027.title")} className={className}>
      <p><Tx k="vz.2027.notice" vars={{ s: <Time>{n.diario[0]}</Time>, e: <Time>{n.diario[1]}</Time>, ws: <Time>{n.semanal[0]}</Time>, we: <Time>{n.semanal[1]}</Time> }} /></p>
    </Callout>
  ) : (
    <Callout tone="power" icon="info" title={L.t("vz.2027.updatedTitle")} className={className}>
      <p>{L.t("vz.2027.updated")}</p>
    </Callout>
  );
}
/* Aviso curto da mudança de horas (só o ciclo escolhido), para o cartão do horário */
function HoursChangeShort({ cyc, className }) {
  const L = useL(), H = useHours();
  if (H.phase === "steady") return null;
  const t = H.next[cyc];
  return (
    <p className={cx("ge-note", H.phase === "before" ? "ge-note--warn" : "ge-note--ok", className)}>
      <Icon n="info" className="ge-note-icon" />
      <span>{H.phase === "before" ? <Tx k="vz.2027.short" vars={{ t: <b className="whitespace-nowrap tabular-nums"><Moon />{t[0]} → {t[1]}</b> }} /> : L.t("vz.2027.updated")}</span>
    </p>
  );
}
/* Horário: escolher o ciclo da fatura e ver, em grande, as horas para programar */
function ScheduleCard({ cyc, setCyc, p, titleRef }) {
  const L = useL();
  const [more, setMore] = useState(false);
  const radios = useRef({});
  const H = useHours();
  const weekly = cyc === "semanal";
  const day = h => (h === "@all" ? L.t("day.allDay") : h === "@none" ? L.t("day.none") : h);
  const rows = { vz: H.rows[cyc].vz.map(([d, hs]) => [d, hs.map(day)]), fv: H.rows[cyc].fv.map(([d, hs]) => [d, hs.map(day)]) };
  const when = L.t(weekly ? "vz.weekdays" : "vz.every");
  const onKey = e => { if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
    e.preventDefault(); const next = e.key === "Home" ? "diario" : e.key === "End" ? "semanal" : cyc === "diario" ? "semanal" : "diario";
    setCyc(next); radios.current[next]?.focus();
  } };
  return (
    <section aria-labelledby="active-title" className="ge-card ge-panel">
      <h2 ref={titleRef} id="active-title" tabIndex={-1} className="ge-panel-title">{L.t("flow.scheduleTitle")}</h2>
      <p id="cycAsk" className="ge-label mt-4">{L.t("vz.cycleAsk")}</p>
      <div role="radiogroup" aria-labelledby="cycAsk" aria-describedby="cycHint" onKeyDown={onKey} className="ge-seg mt-2">
        {[["diario", "vz.daily", "vz.dailyTech"], ["semanal", "vz.weekly", "vz.weeklyTech"]].map(([val, k, tech]) => (
          <button key={val} ref={el => { radios.current[val] = el; }} type="button" role="radio" aria-checked={cyc === val} tabIndex={cyc === val ? 0 : -1} onClick={() => setCyc(val)} className="ge-seg-opt ge-focus">
            <span className="ge-seg-main">{L.t(k)}</span><span className="ge-seg-sub">{L.t(tech)}</span>
          </button>
        ))}
      </div>
      <p id="cycHint" className="ge-hint mt-2">{L.t("vz.where")}</p>
      <div className="ge-times mt-5" aria-live="polite">
        <div className="ge-time ge-time--night">
          <p className="ge-time-label"><Moon className="ge-time-icon" />{L.t("vz.tileNight")}</p>
          <p className="ge-time-value">{p.s} → {p.e}</p>
          <p className="ge-time-sub">{when} · {L.t("vz.tag")}</p>
        </div>
        <div className="ge-time ge-time--day">
          <p className="ge-time-label"><Sun className="ge-time-icon" />{L.t("fv.tileDay")}</p>
          <p className="ge-time-value">{rows.fv[0][1].join(" · ")}</p>
          <p className="ge-time-sub">{when} · {L.t("fv.tag")}</p>
        </div>
      </div>
      {weekly && <p className="ge-hint ge-hint--ink mt-3">{L.t("vz.weekendMore")}</p>}
      <HoursChangeShort cyc={cyc} className="mt-3" />
      {weekly && <>
        <button type="button" aria-expanded={more} aria-controls={more ? "vzMore" : undefined} onClick={() => setMore(m => !m)} className="ge-link ge-focus mt-2 inline-flex min-h-[44px] items-center gap-1 text-[0.98rem]">
          {more ? L.t("vz.less") : L.t("vz.more")}<Icon n="chevD" className={cx("h-4 w-4 motion-safe:transition-transform", more && "rotate-180")} />
        </button>
        {more && (
          <div id="vzMore" className="ge-in ge-week mt-1">
            {[["vz", rows.vz], ["fv", rows.fv]].map(([kind, rs]) => (
              <div key={kind} className="ge-week-col">
                <p className="ge-week-head">
                  {kind === "vz" ? <Vz>{L.t("vz.cap")}</Vz> : <Fv>{L.t("fv.cap")}</Fv>}
                  <span className="ge-week-tag">{kind === "vz" ? L.t("vz.cheaper") + (H.seasonalSaturday ? " · " + L.t(H.summer ? "vz.summer" : "vz.winter") : "") : L.t("fv.dearer")}</span>
                </p>
                <ul className="mt-2 space-y-2">
                  {rs.map(([d, hs]) => (
                    <li key={d} className="ge-week-row">
                      <span className="ge-week-day">{L.t(d)}</span>
                      <span className="flex flex-wrap gap-1.5">{hs.map(h => <b key={h} className="ge-week-h">{h}</b>)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </>}
    </section>
  );
}

/* ===================== Ecrãs do percurso ===================== */
function FlowProgress({ view }) {
  const L = useL();
  const i = Math.max(0, SECTIONS.indexOf(view));
  return (
    <div className="ge-flow-progress print:hidden">
      <div className="ge-flow-width py-2.5 sm:py-3.5">
        <p className="mb-1.5 text-sm font-black text-[color:var(--ge-ink)] sm:hidden" aria-hidden="true">{L.t("flow.position", { i: i + 1, n: SECTIONS.length })} · {L.t("flow." + SECTIONS[i])}</p>
        <ol className="grid grid-cols-4 gap-2 sm:gap-4" aria-label={L.t("flow.label")}>
          {SECTIONS.map((s, j) => (
            <li key={s} aria-current={j === i ? "step" : undefined} className={cx("ge-flow-segment", j < i && "is-past", j === i && "is-active")}>
              <span className="sr-only sm:not-sr-only"><span className="mr-1.5 tabular-nums">{j + 1}.</span>{L.t("flow." + s)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* Carro escolhido + pergunta da página (H1 único por URL) */
function VehicleTag({ b, f, photo, family }) {
  const L = useL();
  const title = b.other ? L.t("other.title") : L.t("seo.h1Model", { car: seoModel(b.name, family) || b.name + " " + famName(L, b, f) });
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <BrandLogo b={b} size="xs" />
      {photo && <CarPhoto photo={photo} alt="" className="h-9 w-[58px] flex-none rounded-lg object-contain" />}
      <h1 className="ge-page-q min-w-0 break-words">{title}</h1>
    </div>
  );
}

function AppDetails({ label, icon, children, defaultOpen = false, className, heading = false, id }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details id={id} open={open} onToggle={e => setOpen(e.currentTarget.open)} className={cx("group rounded-2xl border border-[color:var(--ge-line-soft)] bg-white", className)}>
      <summary className="ge-focus flex min-h-[48px] cursor-pointer list-none items-center gap-2.5 rounded-2xl px-3.5 py-1.5 font-bold leading-snug sm:px-4 [&::-webkit-details-marker]:hidden">
        <Icon n={icon} className="h-5 w-5 flex-none text-[color:var(--ge-blue)]" />{heading ? <h2 className="min-w-0 flex-1 text-base">{label}</h2> : <span className="min-w-0 flex-1">{label}</span>}<Icon n="chevD" className="h-5 w-5 flex-none motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-3.5 pb-3.5 sm:px-4 sm:pb-4">{children}</div>
    </details>
  );
}

/* Respostas com horas: lidas de src/hours.js (nunca escritas nos textos) */
function faqVars(L, H) {
  const n = H.next;
  return {
    2: { s: H.diario[0], e: H.diario[1], ws: H.semanal[0], we: H.semanal[1],
      sat: H.seasonalSaturday ? L.t("seo.sat.seasonal") : L.t("seo.sat.fixed", { ss: H.saturdayPeak[0], se: H.saturdayPeak[1] }) },
    4: { s: n.diario[0], e: n.diario[1], ws: n.semanal[0], we: n.semanal[1], ss: n.saturdayPeak[0], se: n.saturdayPeak[1] },
  };
}
function ChargingAnswers({ lang, onChange }) {
  const L = useL(), H = useHours();
  const vars = faqVars(L, H);
  return (
    <AppDetails label={L.t("seo.heading")} icon="info" className="ge-details-quiet">
      <div className="space-y-3">
        {FAQ_IDS.map(i => (
          <div key={i}>
            <h2 className="font-bold">{L.t(i === 4 && H.phase !== "before" ? "seo.q4.after" : `seo.q${i}`)}</h2>
            <p className="text-base leading-relaxed text-[color:var(--ge-muted)]">{L.t(i === 4 && H.phase !== "before" ? "seo.a4.after" : `seo.a${i}`, vars[i])}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-col items-start gap-1 text-sm">
        <A href={ERSE_URL}>{L.t("seo.erse")}</A>
        <A href={TARIFF_URL}>{L.t("seo.tariff")}</A>
      </div>
      <nav aria-label={L.t("seo.languages")} className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-[color:var(--ge-line-soft)] pt-2 text-sm">
        {LANGS.map(l => <button key={l.code} type="button" lang={l.html} aria-pressed={l.code === lang}
          className="ge-link ge-focus inline-flex min-h-[44px] items-center" onClick={() => { if (l.code !== lang) onChange(l.code); }}>{l.name}</button>)}
      </nav>
    </AppDetails>
  );
}

function Guide({ G, b, f, family, p, cyc, cur, n, screen, photo, go, editSchedule, titleRef }) {
  const L = useL();
  const { gk, g } = G;
  const k0 = g.screens[(g.nb || g.screens.length) - 1].k || g.k || "app";
  const where = L.t(k0 === "car" ? "guide.whereCar" : k0 === "wb" ? "guide.whereWb" : "guide.whereApp");
  const sub = b.other ? L.t("guide.subOther") : gk === "quad" ? L.t("guide.subQuad", { where }) : gk === "legacy" ? L.t("guide.subLegacy", { where }) : L.t("guide.sub", { where });
  const oldNote = f && f.old && f.versions[0].note;
  const progress = L.t("step.of", { i: cur + 1, n });
  const mock = <PhoneMock key={gk + ":" + screen} g={g} b={b} p={p} gk={gk} screen={screen} family={f} photo={photo} />;
  return (
    <section className="ge-guide-layout" aria-labelledby="active-title">
      <div className="min-w-0">
        <VehicleTag {...{ b, f, photo, family }} />
        <h2 ref={titleRef} id="active-title" tabIndex={-1} aria-describedby="active-instruction" className="ge-screen-heading mt-2">{progress}</h2>
        <p id="active-instruction" className="ge-in ge-active-instruction mt-3 rounded-2xl border-2 border-[color:var(--ge-green)] bg-[#F1FCF7] p-3.5 text-[1.08rem] leading-relaxed sm:mt-4 sm:p-5 sm:text-xl" key={cur}>
          <Rich text={g.steps[cur]} b={b} p={p} link />
        </p>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 text-sm font-bold text-[color:var(--ge-muted)] sm:mt-4">
          <span><Moon />{L.t(cyc === "semanal" ? "flow.weeklyExampleShort" : "flow.dailyHours")}:</span><Time>{p.s} → {p.e}</Time>
          <button className="ge-link ge-on-green ge-focus inline-flex min-h-[44px] items-center" type="button" onClick={editSchedule}>{L.t("flow.changeSchedule")}</button>
        </div>
        <ol className="mt-3 flex flex-wrap gap-2 sm:mt-4" aria-label={L.t("step.nav")}>
          {g.steps.map((_, i) => <li key={i}><button type="button" className="ge-step-index ge-focus" aria-current={i === cur ? "step" : undefined} aria-label={L.t("step.of", { i: i + 1, n })} onClick={() => go(i)}>{i + 1}</button></li>)}
        </ol>
      </div>
      <div className="ge-guide-preview min-w-0">
        <AppDetails label={L.t("flow.preview")} icon="info" defaultOpen className="ge-preview-details print:hidden">{mock}</AppDetails>
      </div>
      <div className="ge-guide-more min-w-0">
        <AppDetails label={L.t("flow.guideHelp")} icon="bulb">
          <p className="text-[0.98rem] text-[color:var(--ge-muted)]">{sub}</p>
          {b.app && <div className="mt-3 space-y-2">
            <p className="text-sm text-[color:var(--ge-muted)]"><Tx k="guide.appIs" vars={{ app: <AppName name={b.app} /> }} /></p><StoreButtons app={b.app} size="sm" />
          </div>}
          <Prep b={b} k0={k0} />
          <div className="mt-3 flex flex-col gap-3">
            {g.power && <Callout tone="power" icon="bolt" title={L.t("callout.power")}>
              <p><Rich text={g.power} b={b} p={p} /></p><p className="text-[color:var(--ge-muted)]">{L.t("callout.powerNote")}</p>
            </Callout>}
            {g.tip && <Callout tone="tip" icon="bulb" title={L.t("callout.tip")}><p><Rich text={g.tip} b={b} p={p} /></p></Callout>}
            {oldNote && <Callout tone="warn" icon="info" title={L.t("callout.old")}><p>{L.t("callout.oldText", { note: L.tg(oldNote) })}</p></Callout>}
          </div>
          <p className="mt-3 text-sm text-[color:var(--ge-muted)]">{L.t("guide.reviewed", { date: L.t("guide.reviewedDate") })} {L.t("guide.menuNames")}</p>
        </AppDetails>
      </div>
    </section>
  );
}

/* ===================== Conteúdo por página (visível e indexável) ===================== */
function whereText(L, b, G) {
  const g = G.g, k0 = g.screens[(g.nb || g.screens.length) - 1].k || g.k || "app";
  if (k0 === "car") return L.t("guide.whereCar");
  if (k0 === "wb") return L.t("guide.whereWb");
  return b.app ? L.t("answer.inApp", { app: b.app }) : L.t("answer.inBrandApp");
}
/* Resposta direta (2 frases) no topo da página do modelo */
function ModelAnswer({ b, f, family, G }) {
  const L = useL();
  const car = seoModel(b.name, family) || b.name + " " + famName(L, b, f);
  return (
    <p className="ge-answer mt-2 max-w-[62ch]">
      <Tx k="answer.model" vars={{ car: <b className="font-bold">{car}</b>, where: whereText(L, b, G), n: G.g.steps.length }} />
    </p>
  );
}
/* Todos os passos numa lista (fechada por defeito): resumo rápido e conteúdo completo sem JavaScript */
function AllSteps({ G, b, p, onOpen }) {
  const L = useL();
  const n = G.g.steps.length;
  return (
    <AppDetails heading id="passos" icon="list" label={L.t("steps.title", { n, where: whereText(L, b, G) })} className="ge-details-quiet">
      <ol className="space-y-3">
        {G.g.steps.map((t, i) => (
          <li key={i} id={"passo-" + (i + 1)} className="flex gap-3">
            <span aria-hidden="true" className="ge-step-num">{i + 1}</span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[color:var(--ge-muted)]">{L.t("step.of", { i: i + 1, n })}</h3>
              <p className="leading-relaxed"><Rich text={t} b={b} p={p} /></p>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="ge-btn ge-btn--ghost mt-4" onClick={onOpen}>{L.t("steps.withScreens")}<Icon n="chevR" /></button>
    </AppDetails>
  );
}
/* Ligações para os outros modelos da mesma marca */
function OtherModels({ b, family, onModel }) {
  const L = useL();
  if (b.other || b.families.length < 2) return null;
  return (
    <nav aria-labelledby="outros-modelos" className="ge-others print:hidden">
      <h2 id="outros-modelos" className="text-sm font-bold uppercase tracking-[.08em] text-[color:var(--ge-ink)]">{L.t("models.others", { brand: b.name })}</h2>
      <ul className="mt-1 flex flex-wrap gap-x-4">
        {b.families.map((x, i) => i === family ? null : (
          <li key={x.name}><RouteLink href={modelPath(b.name, i)} onNav={() => onModel(i)} className="ge-link ge-focus inline-flex min-h-[44px] items-center">{b.name} {famName(L, b, x)}</RouteLink></li>
        ))}
      </ul>
    </nav>
  );
}
/* Página da marca: onde se programa e onde descarregar a app */
function BrandApp({ b }) {
  const L = useL();
  return (
    <section aria-labelledby="app-marca" className="ge-card mt-4 p-4 sm:p-5">
      <h2 id="app-marca" className="text-lg font-black leading-tight">{b.app ? L.t("brand.appTitle", { app: b.app }) : L.t("brand.carTitle", { brand: b.name })}</h2>
      <p className="mt-1.5 leading-relaxed text-[color:var(--ge-muted)]">{b.app ? <Tx k="brand.appText" vars={{ brand: b.name, app: <AppName name={b.app} /> }} /> : <Tx k="brand.carText" vars={{ brand: b.name }} />}</p>
      {b.app && <div className="mt-3"><StoreButtons app={b.app} size="sm" /></div>}
    </section>
  );
}
/* Índice A–Z: todas as marcas com ligação própria */
function BrandIndex({ onBrand }) {
  const L = useL();
  const list = useMemo(() => [...BRANDS].sort((x, y) => x.name.localeCompare(y.name, "pt")), []);
  return (
    <AppDetails heading icon="list" label={L.t("index.title", { n: BRANDS.length })} className="ge-details-quiet">
      <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
        {list.map(x => <li key={x.name}><RouteLink href={brandPath(x.name)} onNav={() => onBrand(x.name)} className="ge-link ge-focus inline-flex min-h-[44px] items-center">{x.name}</RouteLink></li>)}
      </ul>
    </AppDetails>
  );
}

function FlowActions({ back, forward, onBack, onForward, status, onKeyDown }) {
  const L = useL();
  return (
    <nav className="ge-flow-actions print:hidden" aria-label={L.t("flow.actions")} onKeyDown={onKeyDown}>
      <div className="ge-flow-width ge-flow-action-grid">
        <button type="button" className="ge-btn ge-btn--ghost ge-flow-action" onClick={onBack}><Icon n="chevL" />{back}</button>
        <span className="ge-flow-action-status" aria-hidden="true">{status}</span>
        <button type="button" className="ge-btn ge-btn--green ge-flow-action" onClick={onForward}>{forward}<Icon n="chevR" /></button>
      </div>
    </nav>
  );
}

/* Antes de começar (fechado por omissão: só abre quem precisa) */
function Prep({ b, k0 }) {
  const L = useL();
  const keys = k0 === "car" ? ["prep.car1", "prep.car2", "prep.car3"] : k0 === "wb" ? ["prep.wb1", "prep.wb2", "prep.wb3"] : ["prep.app1", "prep.app2", "prep.app3", "prep.app4"];
  const app = b.app ? <AppName name={b.app} /> : b.other ? L.t("app.fromBrand") : L.t("app.officialOf", { brand: b.name });
  return (
    <details className="group mt-4 rounded-2xl bg-[color:var(--ge-soft)]">
      <summary className="ge-focus flex min-h-[48px] cursor-pointer list-none items-center gap-3 rounded-2xl px-4 font-bold [&::-webkit-details-marker]:hidden">
        <Icon n="check" className="h-5 w-5 text-[color:var(--ge-success)]" /><span className="flex-1">{L.t("prep.title", { n: keys.length })}</span><Icon n="chevD" className="h-5 w-5 motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <ul className="space-y-2 px-4 pb-4">
        {keys.map(k => (
          <li key={k} className="flex gap-2.5 text-[0.98rem] leading-relaxed text-[#3A3648]">
            <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-[color:var(--ge-success)]" />
            <span><Tx k={k} vars={{ app }} /></span>
          </li>
        ))}
      </ul>
    </details>
  );
}

/* Concluído: confirmar na primeira noite + guardar o guia */
function Done({ p, share, restart, titleRef }) {
  const L = useL();
  return (
    <div className="ge-in mt-3 rounded-2xl border-2 border-[color:var(--ge-green)] bg-[color:var(--ge-mint)] p-4 sm:p-6">
      <h2 ref={titleRef} id="active-title" tabIndex={-1} className="ge-screen-heading flex items-center gap-2.5 text-[color:var(--ge-success)]"><span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[color:var(--ge-green)] text-[color:var(--ge-ink)]"><Icon n="check" className="h-4 w-4" /></span>{L.t("done.title")}</h2>
      <p className="mt-2"><Tx k="done.check" vars={{ t: <Time>{p.s}</Time> }} /></p>
      <p className="mt-1 text-[color:var(--ge-muted)]">{L.t("done.ifNot")}</p>
      <ShareGuide {...share} />
      <button type="button" onClick={restart} className="ge-link ge-focus mt-3 inline-flex min-h-[44px] items-center text-[0.98rem]">{L.t("done.again")}</button>
    </div>
  );
}
function ShareGuide({ linkUrl, carTitle, copyLink, copied }) {
  const L = useL();
  const [native, setNative] = useState(false);
  useEffect(() => { try { setNative(!!(navigator.share && window.matchMedia && window.matchMedia("(pointer: coarse)").matches)); } catch (e) { } }, []);
  const title = L.t("share.title", { car: carTitle });
  const url = linkUrl();
  const doShare = () => { track("guia_partilhar"); try { navigator.share({ title, url }).catch(() => { }); } catch (e) { } };
  const mail = "mailto:?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(L.t("share.body") + "\n" + url);
  const wa = "https://wa.me/?text=" + encodeURIComponent(title + "\n" + url);
  return (
    <div className="mt-5 border-t border-[#40DDA6]/60 pt-5 print:hidden">
      <p className="font-bold">{L.t(native ? "share.save" : "share.send")}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {native && <button type="button" onClick={doShare} className="ge-btn ge-btn--blue"><Icon n="share" />{L.t("share.share")}</button>}
        {!native && <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => track("guia_whatsapp")} className="ge-btn ge-btn--ghost"><Icon n="chat" />WhatsApp<Ext /></a>}
        {!native && <a href={mail} onClick={() => track("guia_email")} className="ge-btn ge-btn--ghost"><Icon n="mail" />{L.t("share.email")}</a>}
        <button type="button" onClick={copyLink} className="ge-btn ge-btn--ghost"><Icon n={copied ? "check" : "link"} />{L.t(copied ? "share.copied" : "share.copy")}</button>
      </div>
    </div>
  );
}
/* Este guia ajudou? Respostas fechadas, sem dados pessoais (evento guia_feedback no GTM) */
const MOTIVOS = ["fb.r1", "fb.r2", "fb.r3", "fb.r4"];
function Feedback({ gk, b, f }) {
  const L = useL();
  const [ans, setAns] = useState(null), [motivo, setMotivo] = useState(null);
  const send = (resposta, m) => { try { (window.dataLayer = window.dataLayer || []).push({ event: m ? "guia_feedback_motivo" : "guia_feedback", resposta, motivo: m || "", marca: b.other ? "outra" : b.name, modelo: f ? f.name : "", guia: gk, idioma: L.lang }); } catch (e) { } };
  const done = ans === "sim" || motivo;
  return (
    <div className="mt-6 rounded-2xl border border-[color:var(--ge-line-soft)] bg-white p-4 sm:p-5 print:hidden" aria-live="polite">
      {done ? <p className="flex items-center gap-2 font-bold text-[color:var(--ge-success)]"><Icon n="check" />{L.t(ans === "sim" ? "fb.thanks" : "fb.thanksNo")}</p>
        : ans === "nao" ? (
          <fieldset>
            <legend className="font-bold">{L.t("fb.what")}</legend>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {MOTIVOS.map(m => <button key={m} type="button" onClick={() => { setMotivo(m); send("nao", m); }} className="ge-btn ge-btn--ghost min-h-[44px] justify-start px-4 sm:justify-center">{L.t(m)}</button>)}
            </div>
          </fieldset>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <p className="flex-1 font-bold">{L.t("fb.q")}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setAns("sim"); send("sim"); }} className="ge-btn ge-btn--ghost min-h-[44px] flex-1 px-6 sm:flex-none">{L.t("fb.yes")}</button>
              <button type="button" onClick={() => { setAns("nao"); send("nao"); }} className="ge-btn ge-btn--ghost min-h-[44px] flex-1 px-6 sm:flex-none">{L.t("fb.no")}</button>
            </div>
          </div>
        )}
    </div>
  );
}

/* ===================== Tarifário + solar ===================== */
function OfferNotes({ onColor }) {
  const L = useL();
  return (
    <div className={cx("mt-4 space-y-1 text-[13px] leading-relaxed", onColor ? "text-[color:var(--ge-ink)]" : "text-[color:var(--ge-muted)]")}>
      <p>*{L.t("offer.notePrice")}</p>
      <p>**{L.t("offer.noteDiscount")} <A href={OFFER.precosPdf} className={onColor ? "!text-[color:var(--ge-ink)] decoration-[color:var(--ge-ink)]" : ""}>{L.t("offer.prices")}</A>.</p>
    </div>
  );
}
function Promo() {
  const L = useL();
  const price = L.num4(OFFER.precoNum) + " €/kWh";
  return (
    <section aria-labelledby="tpromo" className="print:hidden">
      <h2 id="tpromo" className="sr-only">{L.t("promo.title")}</h2>
      <div className="grid gap-5 md:grid-cols-2">
        <article className="flex flex-col rounded-[var(--r-l)] bg-[color:var(--ge-mint)] p-6 sm:p-8">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white"><Moon className="h-6 w-6" /></span>
          <p className="text-sm font-bold uppercase tracking-[.08em] text-[color:var(--ge-blue)]">{L.t("offer.name")}</p>
          <h3 className="mt-1 text-[length:var(--fs-h2)] font-black leading-tight">{L.t("promo.tTitle")}</h3>
          <p className="mt-3 text-[1.05rem]"><Tx k="promo.tPrice" vars={{ price: <b className="whitespace-nowrap">{price}*</b> }} /></p>
          <ul className="mt-3 space-y-1.5">
            {["promo.t1", "promo.t2", "promo.t3"].map(k => (
              <li key={k} className="flex gap-2"><span className="mt-1 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-[color:var(--ge-ink)] text-[color:var(--ge-green)]"><Icon n="check" className="h-3 w-3" /></span><span><Tx k={k} vars={{ d: OFFER.descontoClientes }} /></span></li>
            ))}
          </ul>
          <div className="mt-auto flex flex-col gap-2 pt-6 sm:flex-row sm:flex-wrap">
            <a href={utm(OFFER.adesao, "promo")} target="_blank" rel="noopener noreferrer" onClick={() => track("promo_aderir")} className="ge-btn ge-btn--blue">{L.t("cta.join")}<Icon n="arrow" /><Ext /></a>
            <a href={OFFER.telefoneHref} onClick={() => track("promo_telefone")} className="ge-btn ge-btn--outline-ink"><Icon n="phone" />{OFFER.telefone}</a>
          </div>
          <p className="mt-3 text-sm">{L.t("wb.hours")}</p>
          <OfferNotes onColor />
        </article>
        <article className="flex flex-col rounded-[var(--r-l)] bg-[color:var(--ge-solar)] p-6 sm:p-8">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[color:var(--ge-warning)]"><Icon n="sunIc" className="h-6 w-6" /></span>
          <p className="text-sm font-bold uppercase tracking-[.08em] text-[color:var(--ge-ink)]">{L.t("promo.sKicker")}</p>
          <h3 className="mt-1 text-[length:var(--fs-h2)] font-black leading-tight">{L.t("promo.sTitle")}</h3>
          <p className="mt-3 text-[1.05rem]">{L.t("promo.sText")}</p>
          <div className="mt-auto pt-6">
            <a href={utm(OFFER.solar, "promo_solar")} target="_blank" rel="noopener noreferrer" onClick={() => track("promo_solar")} className="ge-btn ge-btn--ink">{L.t("promo.sCta")}<Icon n="arrow" /><Ext /></a>
          </div>
        </article>
      </div>
    </section>
  );
}
/* ===================== Custo e tempo de carregamento (dados EV Database: src/data/ev-specs.js) ===================== */
/* Duração: «4 h 50 min» (texto) ou «4 h 50» (tabelas) */
function fmtMin(L, mins, short = false) {
  const h = Math.floor(mins / 60), m = mins % 60;
  if (!m) return L.t("time.h", { h });
  if (!h) return L.t("time.m", { m });
  return L.t(short ? "time.hmShort" : "time.hm", { h, m: String(m).padStart(2, "0") });
}
const spanDash = ([a, b], f) => (a === b ? f(a) : f(a) + "–" + f(b));
/* Intervalos compactos nas tabelas: «60–80 kWh», «3,94–5,25 €» (a unidade só no fim, se vier depois do número) */
function spanUnit([a, b], f) {
  if (a === b) return f(a);
  const fa = f(a), fb = f(b), unit = /(\s|\u00a0)\S+$/.exec(fb);
  return unit && fa.endsWith(unit[0]) ? fa.slice(0, -unit[0].length) + "–" + fb : fa + "–" + fb;
}

/* Abre ao passar o rato, ao focar com o teclado ou ao tocar; fecha com Esc ou ao tocar fora */
function useTip() {
  const [hover, setHover] = useState(false), [focus, setFocus] = useState(false), [pin, setPin] = useState(false);
  const open = hover || focus || pin;
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = () => { setHover(false); setFocus(false); setPin(false); };
    const onDoc = e => { if (ref.current && !ref.current.contains(e.target)) close(); };
    const onKey = e => { if (e.key === "Escape") close(); };
    document.addEventListener("pointerdown", onDoc); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const isKbd = el => { try { return el.matches(":focus-visible"); } catch (e) { return true; } };
  return {
    ref, open,
    line: { onPointerEnter: e => e.pointerType === "mouse" && setHover(true), onPointerLeave: e => e.pointerType === "mouse" && setHover(false) },
    button: { "aria-expanded": open, onClick: () => setPin(x => !x), onFocus: e => isKbd(e.currentTarget) && setFocus(true), onBlur: () => setFocus(false) },
  };
}
/* Linha com «i»: o texto da explicação abre por baixo, alinhado à esquerda da linha */
function InfoLine({ id, label, title, tip, children, className, as: Tag = "p" }) {
  const t = useTip();
  return (
    <div ref={t.ref} className="relative inline-flex max-w-full">
      <Tag className={cx("inline-flex max-w-full items-center gap-x-2 gap-y-1", Tag === "p" && "flex-wrap", className)} {...t.line}>
        {children}
        <button type="button" aria-label={label} aria-describedby={id} {...t.button}
          className="ge-focus flex h-11 w-11 flex-none items-center justify-center rounded-full text-[color:var(--ge-blue)] hover:bg-[color:var(--ge-soft)]">
          <Icon n="info" className="h-6 w-6" />
        </button>
      </Tag>
      <span id={id} role="tooltip" className={cx("absolute left-0 top-full z-30 w-[min(26rem,calc(100vw-2.5rem))] pt-2", t.open ? "block" : "hidden")}>
        <span className="ge-in block rounded-2xl bg-[color:var(--ge-ink)] p-4 text-left text-sm leading-relaxed text-white shadow-[var(--sh-3)]">
          <b className="block text-base">{title}</b>{tip}
        </span>
      </span>
    </div>
  );
}
/* Explicação do cálculo (o mesmo texto no bloco do modelo e nas páginas de custo e tempo) */
function ChargeInfo() {
  const L = useL();
  const date = L.month(SPECS.fetchedAt);
  return <span className="mt-1 block text-white/85">{L.t(date ? "ct.info" : "ct.infoNoDate", { price: L.num4(OFFER.precoNum) + " €/kWh", vat: Math.round(OFFER.iva * 100), date })}</span>;
}
const POINT_KEYS = { "1x16": "ct.p37", "1x32": "ct.p74", "3x16": "ct.p11" };
const FIT_ICON = { night: "check", dailyNight: "check", more: "info" };
function Fit({ fit, className }) {
  const L = useL();
  if (!fit) return null;
  return (
    <span className={cx("inline-flex items-center gap-1.5 font-semibold", fit === "more" ? "text-[color:var(--ge-warning)]" : "text-[color:var(--ge-success)]", className)}>
      <Icon n={FIT_ICON[fit]} className="h-4 w-4 flex-none" />{L.t("ct.fit." + fit)}
    </span>
  );
}
/* Bloco «Quanto custa e quanto tempo demora carregar o {modelo}?» (ecrã Horário da página do modelo).
   Sem dados da EV Database para o modelo, o bloco não aparece. */
/* Asterisco só quando a tabela mistura valores da EV Database e estimativas; se tudo é estimativa, basta a nota */
const hasCharge = (b, f, H) => !!(b && f && familyCharging(b, f, SPECS, H.day));
const mixedEstimates = times => times.some(t => t && t.estimate) && times.some(t => t && !t.estimate);
function ChargeBlock({ b, f, family, onTopic }) {
  const L = useL(), H = useHours();
  const sum = useMemo(() => (b && f ? familyCharging(b, f, SPECS, H.day) : null), [b, f, H.day]);
  if (!sum) return null;
  const car = seoModel(b.name, family) || b.name + " " + famName(L, b, f);
  const time = m => fmtMin(L, m);
  const main = POINTS.find(p => p.key === "1x32") || POINTS[0];
  /* Versões repetidas (mesmo nome e mesmos valores) aparecem uma só vez */
  const rows = [], seen = new Set();
  for (const r of sum.rows) { const key = [r.label, r.usableKWh, r.cost, r.times[main.key]?.min].join("|"); if (!seen.has(key)) { seen.add(key); rows.push(r); } }
  const mixed = mixedEstimates(rows.map(r => r.times[main.key]));
  const mark = t => (mixed && t && t.estimate ? <sup aria-hidden="true">*</sup> : null);
  return (
    <section id="custo-tempo" aria-labelledby="tct" className="ge-card ge-panel scroll-mt-[calc(var(--hdr)+1rem)]">
      <InfoLine as="div" id="tipCt" label={L.t("ct.how")} title={L.t("cost.howTitle")} tip={<ChargeInfo />} className="-my-1.5 gap-x-1">
        <h2 id="tct" className="ge-panel-title min-w-0">{L.t("ct.titleShort")}</h2>
      </InfoLine>
      <p className="ge-hint mt-1">{L.t("ct.lead", { car })} {L.t("ct.indicative")}.</p>
      <div className="ge-stats mt-4">
        <div className="ge-stat">
          <p className="ge-stat-label"><Moon />{L.t("ct.statCost")}</p>
          <p className="ge-stat-value">{spanUnit(sum.cost, L.eur)}</p>
        </div>
        {sum.time && <div className="ge-stat">
          <p className="ge-stat-label"><Icon n="clock" className="mr-1 inline-block h-[1.05em] w-[1.05em] align-[-0.16em]" />{L.t("ct.statTime", { kw: L.kw(7.4) })}</p>
          <p className="ge-stat-value">{spanUnit(sum.time, time)}</p>
        </div>}
      </div>
      {sum.fit && <p className="mt-3"><Fit fit={sum.fit} /></p>}
      <AppDetails label={L.t(rows.length > 1 ? "ct.detail" : "ct.detailOne")} icon="list" className="ge-details-quiet mt-3">
        <table className="ge-rtable ge-rtable--compact">
          <caption className="sr-only">{L.t("ct.tableCaption", { car })}</caption>
          <thead><tr>
            <th scope="col">{L.t("ct.colVersion")}</th><th scope="col">{L.t("ct.colCostShort")}</th><th scope="col">{L.t(POINT_KEYS[main.key])}</th>
          </tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id}>
                <th scope="row">{r.label}</th>
                <td data-label={L.t("ct.colCostShort")} className="font-bold">{L.eur(r.cost)}</td>
                <td data-label={L.t(POINT_KEYS[main.key])}>{r.times[main.key] ? <>{fmtMin(L, r.times[main.key].min, true)}{mark(r.times[main.key])}</> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 space-y-1 text-sm leading-relaxed text-[color:var(--ge-muted)]">
          {sum.estimate && <p>{mixed ? "* " : ""}{L.t("ct.estimate")}</p>}
          {sum.onePhase && <p>{L.t("ct.onePhase")}</p>}
        </div>
        <ul className="mt-2 flex flex-col items-start gap-x-5 sm:flex-row sm:flex-wrap">
          <li><RouteLink href={topicPath("time")} onNav={() => onTopic("time")} className="ge-link ge-focus inline-flex min-h-[44px] items-center">{L.t("ct.linkTime")}</RouteLink></li>
          <li><RouteLink href={topicPath("cost")} onNav={() => onTopic("cost")} className="ge-link ge-focus inline-flex min-h-[44px] items-center">{L.t("ct.linkCost")}</RouteLink></li>
          <li><A href={OFFER.wallbox} onClick={() => track("wallbox", { origem: "modelo" })} className="inline-flex min-h-[44px] items-center">{L.t("ct.wallbox")}</A></li>
        </ul>
      </AppDetails>
    </section>
  );
}
/* Ligações para as páginas de custo e tempo (só quando há dados) */
function TopicLinks({ onTopic, className }) {
  const L = useL();
  if (!hasSpecs()) return null;
  return (
    <nav aria-label={L.t("ct.navLabel")} className={cx("flex flex-wrap gap-x-5", className)}>
      <RouteLink href={topicPath("cost")} onNav={() => onTopic("cost")} className="ge-link ge-on-green ge-focus inline-flex min-h-[44px] items-center">{L.t("ct.linkCostAll")}</RouteLink>
      <RouteLink href={topicPath("time")} onNav={() => onTopic("time")} className="ge-link ge-on-green ge-focus inline-flex min-h-[44px] items-center">{L.t("ct.linkTimeAll")}</RouteLink>
    </nav>
  );
}
/* Filtro por marca + tabela de modelos (em telemóvel, cada linha passa a cartão) */
function ModelTable({ list, topic, onModel }) {
  const L = useL();
  const mixed = useMemo(() => mixedEstimates(list.flatMap(x => Object.values(x.sum.points))), [list]);
  const [brand, setBrand] = useState("");
  const brands = useMemo(() => [...new Set(list.map(x => x.brand.name))], [list]);
  const rows = brand ? list.filter(x => x.brand.name === brand) : list;
  const name = x => seoModel(x.brand.name, x.index) || x.brand.name + " " + famName(L, x.brand, x.family);
  const cols = topic === "cost"
    ? [L.t("ct.colBattery"), L.t("ct.colCost")]
    : [...POINTS.map(p => L.t(POINT_KEYS[p.key])), L.t("ct.colFit")];
  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor={"f-" + topic} className="font-bold">{L.t("ct.filter")}</label>
        <select id={"f-" + topic} value={brand} onChange={e => setBrand(e.target.value)} className="ge-focus min-h-[44px] rounded-xl border border-[color:var(--ge-line)] bg-white px-3 font-semibold">
          <option value="">{L.t("ct.allBrands", { n: brands.length })}</option>
          {brands.map(n => <option key={n} value={n}>{n}</option>)}
        </select>
        <span aria-live="polite" className="text-sm text-[color:var(--ge-muted)]">{L.t(rows.length === 1 ? "ct.count1" : "ct.count", { n: rows.length })}</span>
      </div>
      <div className="mt-3">
        <table id="tabela-modelos" className="ge-rtable">
          <caption className="sr-only">{L.t(topic === "cost" ? "ct.h2CostModels" : "ct.h2TimeModels")}</caption>
          <thead><tr><th scope="col">{L.t("ct.colModel")}</th>{cols.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {rows.map(x => (
              <tr key={x.brand.name + x.index}>
                <th scope="row"><RouteLink href={modelPath(x.brand.name, x.index)} onNav={() => onModel(x.brand.name, x.index)} className="ge-link ge-focus">{name(x)}</RouteLink></th>
                {topic === "cost" ? <>
                  <td data-label={cols[0]}>{spanUnit(x.sum.usable, L.kwh)}</td>
                  <td data-label={cols[1]} className="font-bold">{spanUnit(x.sum.cost, L.eur)}</td>
                </> : <>
                  {POINTS.map((p, i) => { const t = x.sum.points[p.key]; return <td key={p.key} data-label={cols[i]}>{t ? <>{spanDash(t.min, m => fmtMin(L, m, true))}{mixed && t.estimate ? <sup aria-hidden="true">*</sup> : null}</> : "—"}</td>; })}
                  <td data-label={cols[3]}><Fit fit={x.sum.fit} className="text-sm" /></td>
                </>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
/* Páginas /quanto-custa/ e /quanto-tempo/: resposta direta, como se calcula, tabela por modelo, horas de vazio, perguntas */
function TopicPage({ topic, onModel, onTopic, onHome, titleRef }) {
  const L = useL(), H = useHours();
  const { list, summary } = siteCatalog(BRANDS, H.day);
  const price = L.num4(priceWithVat()) + " €/kWh";
  const per100 = L.eur(OFFER.consumo100 * priceWithVat());
  const B = v => <b className="font-black tabular-nums">{v}</b>;
  const ex = { kwh: L.kwh(60), e: L.kwh(energy(60)), price, v: L.eur(cost(60)) };
  const spanV = vazioSpan(H.day);
  const isCost = topic === "cost";
  const faqs = isCost ? ["c1", "c2", "c3"] : ["t1", "t2", "t3"];
  return (
    <section className="ge-flow-width ge-flow-content" aria-labelledby="active-title">
      <div className="ge-card ge-panel ge-topic">
        <h1 ref={titleRef} id="active-title" tabIndex={-1} className="ge-screen-heading">{L.t(isCost ? "seo.h1Cost" : "seo.h1Time")}</h1>
        <p className="ge-answer mt-3 max-w-[66ch]">
          {isCost ? <Tx k={summary ? "ct.answerCost" : "ct.answerCostNoData"} vars={{ price: B(price), a: summary && B(L.eur(summary.cost[0])), b: summary && B(L.eur(summary.cost[1])), v: B(per100) }} />
            : summary && summary.time ? <Tx k={"ct.answerTime." + summary.most} vars={{ a: B(fmtMin(L, summary.time[0])), b: B(fmtMin(L, summary.time[1])), kw: L.kw(7.4), kw2: L.kw(3.7) }} />
            : <Tx k="ct.answerTimeNoData" vars={{ kw: L.kw(7.4), kw2: L.kw(3.7) }} />}
        </p>
        {summary && <InfoLine id="tipTopic" label={L.t("ct.how")} title={L.t("cost.howTitle")} tip={<ChargeInfo />} className="mt-2 text-sm font-semibold text-[color:var(--ge-muted)]">{L.t("ct.indicative")}</InfoLine>}

        {summary && <>
          <h2 className="ge-panel-title mt-8">{L.t(isCost ? "ct.h2CostModels" : "ct.h2TimeModels")}</h2>
          <p className="ge-hint mt-1">{L.t(isCost ? "ct.tableNoteCost" : "ct.tableNoteTime", { kw: L.kw(7.4) })}</p>
          <ModelTable list={list} topic={topic} onModel={onModel} />
          {!isCost && list.some(x => Object.values(x.sum.points).some(t => t.estimate)) && <p className="mt-2 text-sm text-[color:var(--ge-muted)]">{mixedEstimates(list.flatMap(x => Object.values(x.sum.points))) ? "* " : ""}{L.t("ct.estimate")}</p>}
        </>}

        <div className="ge-more mt-8">
          {isCost
            ? <AppDetails heading icon="info" label={L.t("ct.h2How")} className="ge-details-quiet">
              <p className="max-w-[66ch]">{L.t("ct.formula", { price })}</p>
              <p className="mt-2 max-w-[66ch] rounded-2xl bg-[color:var(--ge-mint)] px-4 py-3 tabular-nums">{L.t("ct.example", ex)}</p>
              <p className="mt-2 max-w-[66ch] text-sm text-[color:var(--ge-muted)]">{L.t("ct.excluded")}</p>
            </AppDetails>
            : <AppDetails heading icon="info" label={L.t("ct.h2Depends")} className="ge-details-quiet">
              <ul className="max-w-[66ch] list-disc space-y-1 pl-5">
                {["d1", "d2", "d3", "d4", "d5"].map(k => <li key={k}><Tx k={"ct." + k} /></li>)}
              </ul>
              <p className="mt-2"><A href={OFFER.wallbox} onClick={() => track("wallbox", { origem: "quanto-tempo" })} className="inline-flex min-h-[44px] items-center">{L.t("ct.wallbox")}</A></p>
            </AppDetails>}
          <AppDetails heading icon="clock" label={L.t(isCost ? "ct.h2Night" : "ct.h2Fits")} className="ge-details-quiet">
            <p className="max-w-[66ch]">{isCost
              ? <Tx k="ct.night" vars={{ s: <Time>{H.diario[0]}</Time>, e: <Time>{H.diario[1]}</Time>, ws: <Time>{H.semanal[0]}</Time>, we: <Time>{H.semanal[1]}</Time> }} />
              : <Tx k="ct.fits" vars={{ d: fmtMin(L, spanV.diario), w: fmtMin(L, spanV.semanal), s: <Time>{H.diario[0]}</Time>, e: <Time>{H.diario[1]}</Time>, ws: <Time>{H.semanal[0]}</Time>, we: <Time>{H.semanal[1]}</Time> }} />}</p>
            <HoursChange className="mt-3" />
          </AppDetails>
          <AppDetails heading icon="list" label={L.t("ct.h2Faq")} className="ge-details-quiet">
            <div className="max-w-[66ch] space-y-3">
              {faqs.map(k => (
                <div key={k}>
                  <h3 className="font-bold">{L.t("ct.q." + k)}</h3>
                  <p className="leading-relaxed text-[color:var(--ge-muted)]">{L.t("ct.a." + k, { price, kw: L.kw(7.4), kw2: L.kw(3.7), kw3: L.kw(11) })}</p>
                </div>
              ))}
            </div>
          </AppDetails>
        </div>

        <div className="mt-7 flex flex-col gap-2 border-t border-[color:var(--ge-line-soft)] pt-5 sm:flex-row sm:flex-wrap sm:items-center">
          <RouteLink href={BASE} onNav={onHome} className="ge-btn ge-btn--green">{L.t("ct.ctaGuide")}<Icon n="chevR" /></RouteLink>
          <RouteLink href={topicPath(isCost ? "time" : "cost")} onNav={() => onTopic(isCost ? "time" : "cost")} className="ge-link ge-focus inline-flex min-h-[44px] items-center sm:ml-3">{L.t(isCost ? "ct.linkTimeAll" : "ct.linkCostAll")}</RouteLink>
        </div>
      </div>
      <div className="mt-7 flex flex-col gap-4"><Promo /></div>
    </section>
  );
}

/* ===================== Estilos: tokens de design + componentes ===================== */
const PAGE_CSS = `
.gm{overflow-wrap:break-word;-webkit-hyphens:auto;hyphens:auto}
:root{--ge-green:#40DDA6;--ge-blue:#382F83;--ge-purple:#522399;--ge-coral:#FF6F61;
--ge-ink:#171424;--ge-muted:#514D5F;--ge-surface:#FFFFFF;--ge-soft:#F6F4F8;--ge-line:#D9D5E0;--ge-line-soft:#E7E4EC;
--ge-success:#146B4F;--ge-warning:#7A4B00;--ge-mint:#E6FAF2;--ge-mint-2:#C9F5E5;--ge-amber-bg:#FFF6E5;--ge-solar:#FFC845;
--r-s:.5rem;--r-m:1rem;--r-l:1.75rem;--r-pill:999px;
--sh-1:0 1px 2px rgba(23,20,36,.06),0 1px 1px rgba(23,20,36,.04);--sh-2:0 12px 32px -18px rgba(23,20,36,.30);--sh-3:0 24px 60px -24px rgba(23,20,36,.38);
--ease:cubic-bezier(.2,.8,.2,1);--ease-out:cubic-bezier(.22,1,.36,1);--dur-1:120ms;--dur-2:200ms;--dur-3:320ms;
--fs-display:clamp(2.05rem,1.45rem + 2.6vw,3.5rem);--fs-h2:clamp(1.5rem,1.25rem + 1.1vw,2.25rem);--fs-h3:clamp(1.2rem,1.1rem + .45vw,1.5rem);--fs-body:clamp(1.0625rem,1.03rem + .15vw,1.125rem);
--hdr:68px}
@media (min-width:768px){:root{--hdr:80px}}
html{scroll-padding-top:calc(var(--hdr) + 16px);-webkit-text-size-adjust:100%;text-size-adjust:100%}
.ge{font-family:'Brandon Grotesque','Brandon Text',system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;font-size:var(--fs-body);line-height:1.6;color:var(--ge-ink);-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;overflow-x:clip}
.ge h1,.ge h2,.ge h3,.ge h4{letter-spacing:-.005em;text-wrap:balance}
.ge p{text-wrap:pretty}
.ge-focus:focus-visible,.ge-btn:focus-visible,.ge-chip:focus-visible,.ge-link:focus-visible{outline:3px solid var(--ge-blue);outline-offset:2px}
.ge-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:48px;padding:0 1.5rem;border-radius:var(--r-pill);border:2px solid transparent;font-weight:700;font-size:1rem;line-height:1.15;text-decoration:none;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;
transition:background-color var(--dur-2) var(--ease),border-color var(--dur-2) var(--ease),color var(--dur-2) var(--ease),box-shadow var(--dur-2) var(--ease),transform var(--dur-1) var(--ease)}
.ge-btn:hover{box-shadow:var(--sh-2)}
.ge-btn:active{transform:translateY(1px) scale(.985);box-shadow:none}
.ge-btn:disabled{opacity:.4;cursor:not-allowed;box-shadow:none;transform:none}
.ge-btn--blue{background:var(--ge-blue);color:#fff}.ge-btn--blue:hover{background:#2A2366}
.ge-btn--green{background:var(--ge-green);color:var(--ge-ink)}.ge-btn--green:hover{background:#5FE6B7}
.ge-btn--ink{background:var(--ge-ink);color:#fff}.ge-btn--ink:hover{background:#2C2740}
.ge-btn--ghost{background:#fff;color:var(--ge-ink);border-color:var(--ge-line)}.ge-btn--ghost:hover:not(:disabled){border-color:var(--ge-ink);background:#fff}
.ge-btn--outline-ink{background:transparent;color:var(--ge-ink);border-color:var(--ge-ink)}.ge-btn--outline-ink:hover{background:rgba(255,255,255,.4)}
.ge-link{color:var(--ge-blue);font-weight:600;text-decoration:underline;text-decoration-color:var(--ge-green);text-decoration-thickness:2px;text-underline-offset:3px;border-radius:3px;transition:text-decoration-color var(--dur-2) var(--ease)}
.ge-link:hover{text-decoration-color:var(--ge-blue)}
.ge-card{background:#fff;border:1px solid var(--ge-line-soft);border-radius:var(--r-l);box-shadow:var(--sh-1)}
.ge-chip{display:inline-flex;align-items:center;gap:.5rem;min-height:44px;max-width:100%;padding:.25rem .875rem .25rem .375rem;border-radius:var(--r-pill);border:1.5px solid var(--ge-line);background:#fff;color:var(--ge-ink);font-weight:600;font-size:.98rem;cursor:pointer;-webkit-tap-highlight-color:transparent;
transition:border-color var(--dur-2) var(--ease),background-color var(--dur-2) var(--ease),box-shadow var(--dur-2) var(--ease),transform var(--dur-1) var(--ease)}
.ge-chip:hover{border-color:var(--ge-ink);box-shadow:var(--sh-2);transform:translateY(-1px)}
.ge-chip:active{transform:none;box-shadow:none}
.ge-chip[aria-pressed=true]{border-color:var(--ge-success);background:var(--ge-mint);box-shadow:inset 0 0 0 1px var(--ge-success)}
.ge-brand-list-item{display:flex;min-height:48px;width:100%;align-items:center;gap:.6rem;border:1px solid transparent;border-radius:12px;padding:.35rem .55rem;text-align:left;font-size:.95rem;font-weight:650;color:var(--ge-ink);transition:background-color var(--dur-2) var(--ease),border-color var(--dur-2) var(--ease)}
.ge-brand-list-item:hover{background:var(--ge-soft);border-color:var(--ge-line-soft)}
.ge-brand-list-item.is-selected{background:var(--ge-mint);border-color:var(--ge-success)}
.ge-brand-chip{display:inline-flex;align-items:center;gap:.65rem;min-height:50px;max-width:100%;padding:.35rem .95rem .35rem .4rem;border-radius:14px;border:1px solid var(--ge-line-soft);background:#fff;color:var(--ge-ink);font-weight:700;font-size:.98rem;box-shadow:var(--sh-1);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform var(--dur-1) var(--ease),border-color var(--dur-2) var(--ease),background-color var(--dur-2) var(--ease),box-shadow var(--dur-2) var(--ease)}
.ge-brand-chip .brand-logo{height:34px;width:34px;border:0;border-radius:10px;background:var(--ge-soft);padding:5px}
.ge-brand-chip .brand-logo img{mix-blend-mode:multiply}
.ge-brand-chip:hover{transform:translateY(-2px);border-color:#B9B2C8;box-shadow:var(--sh-2)}
.ge-brand-chip:active{transform:translateY(0);box-shadow:var(--sh-1)}
.ge-brand-chip{position:relative}
a.ge-brand-chip,a.ge-model-chip,a.ge-brand-list-item{text-decoration:none}
.ge-brand-chip[aria-current]{border-color:var(--ge-success);background:var(--ge-mint);box-shadow:inset 0 0 0 1px var(--ge-success),var(--sh-1)}
.ge-model-chip{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;min-width:76px;min-height:48px;max-width:100%;padding:.55rem .95rem;border-radius:14px;border:1px solid var(--ge-line);background:#fff;color:var(--ge-ink);font-weight:650;font-size:.98rem;line-height:1.2;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform var(--dur-1) var(--ease),border-color var(--dur-2) var(--ease),background-color var(--dur-2) var(--ease),box-shadow var(--dur-2) var(--ease)}
.ge-model-chip .model-chip-label{min-width:0;text-align:center}
.ge-brand-chip-l{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ge-chip-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:.625rem}
.ge-chip-grid>*{width:100%;min-width:0;max-width:none;margin:0}
.ge-chip-grid .ge-brand-chip{justify-content:flex-start;min-height:56px}
.ge-chip-grid .ge-brand-chip-l{white-space:normal;line-height:1.15;text-align:left;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.ge-store-row{display:flex;flex-wrap:wrap;gap:.5rem}
@media (max-width:639px){
  .ge-chip-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem}
  .ge-chip-grid>*{width:100%;max-width:none;margin:0}
  .ge-chip-grid .ge-brand-chip{justify-content:flex-start;min-height:56px;padding:.4rem .6rem .4rem .45rem;gap:.55rem;font-size:.95rem}
  .ge-chip-grid .ge-chip--all{grid-column:1/-1;justify-content:center;min-height:48px;padding:.25rem .875rem}
  .ge-chip-grid--models .ge-model-chip{min-width:0;flex-wrap:wrap;padding:.55rem .6rem}
  .ge-store-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  .ge-store-row>.ge-btn{width:100%;padding-left:.75rem;padding-right:.75rem}
}
.ge-model-chip .model-chip-note{font-size:.72rem;font-weight:600;color:var(--ge-muted)}
.ge-model-chip:hover{transform:translateY(-1px);border-color:#B9B2C8;box-shadow:var(--sh-1)}
.ge-model-chip[aria-current]{border-color:var(--ge-success);background:var(--ge-mint);box-shadow:inset 0 0 0 1px var(--ge-success)}

.ge-in{animation:geIn var(--dur-2) var(--ease-out) both}
@keyframes geIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.ge-skel{background:linear-gradient(90deg,#EEEBF2 0,#F8F7FA 45%,#EEEBF2 90%);background-size:200% 100%;animation:geSk 1.2s linear infinite}
@keyframes geSk{to{background-position:-200% 0}}
@media (max-width:767px){.ge-phone{zoom:.9}}
.ge-flow-shell{display:flex;flex-direction:column;min-height:100vh;min-height:100dvh;background:var(--ge-green)}
.ge-flow-width{width:min(100%,1240px);margin-inline:auto;padding-inline:clamp(1rem,3.1vw,2.5rem)}
.ge-flow-main{flex:1;min-width:0}
.ge-flow-main .ge-btn{white-space:normal;overflow-wrap:anywhere;text-align:center}
.ge-flow-main .ge-btn svg{flex:none}
.ge-vehicle-layout,.ge-flow-content{padding-block:clamp(1rem,3vw,2.5rem)}
.ge-vehicle-layout{display:grid;gap:clamp(.85rem,3vw,2.5rem)}
.ge-screen-heading{font-size:var(--fs-h2);font-weight:900;line-height:1.12;overflow-wrap:anywhere}
.ge-screen-heading:focus{outline:none}
.ge-crumbs-wrap{padding-top:.75rem}
.ge-crumbs-wrap+.ge-vehicle-layout,.ge-crumbs-wrap+.ge-flow-content{padding-top:clamp(.75rem,2vw,1.75rem)}
.ge-page-q{font-size:1.0625rem;font-weight:800;line-height:1.25;color:var(--ge-blue)}
@media (min-width:640px){.ge-page-q{font-size:1.1875rem}}
.ge-answer{font-size:1.02rem;line-height:1.6;color:var(--ge-ink)}
.ge-rtable{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:.98rem;line-height:1.35}
.ge-rtable th,.ge-rtable td{padding:.6rem .7rem;text-align:left;vertical-align:top;border-bottom:1px solid var(--ge-line-soft)}
.ge-rtable thead th{font-size:.8rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--ge-muted);border-bottom:2px solid var(--ge-line)}
.ge-rtable tbody th{font-weight:700}
.ge-rtable tbody tr:hover{background:var(--ge-soft)}
@media (max-width:639px){
.ge-rtable thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ge-rtable,.ge-rtable tbody,.ge-rtable tr,.ge-rtable th,.ge-rtable td{display:block}
.ge-rtable tr{margin-bottom:.6rem;padding:.55rem .8rem;border:1px solid var(--ge-line-soft);border-radius:14px;background:#fff}
.ge-rtable tbody tr:hover{background:#fff}
.ge-rtable th,.ge-rtable td{padding:.2rem 0;border:0}
.ge-rtable tbody th{padding-bottom:.35rem;font-size:1.02rem}
.ge-rtable td{display:flex;justify-content:space-between;gap:1rem}
.ge-rtable td::before{content:attr(data-label);font-weight:600;color:var(--ge-muted)}
}
.ge-step-num{display:flex;flex:none;align-items:center;justify-content:center;height:1.75rem;width:1.75rem;border-radius:999px;background:var(--ge-green);color:var(--ge-ink);font-weight:900;font-size:.9rem}
.ge-crumbs ol{display:flex;align-items:center;gap:.4rem;min-width:0;font-size:.8125rem;line-height:1.2;color:var(--ge-ink);white-space:nowrap}
.ge-crumbs li{display:flex;align-items:center;gap:.4rem;min-width:0}
.ge-crumbs li+li::before{content:"›";opacity:.7}
.ge-crumbs li:last-child{overflow:hidden}
.ge-crumbs li:last-child span{overflow:hidden;text-overflow:ellipsis;font-weight:700}
.ge-crumbs a{display:inline-flex;min-height:24px;align-items:center;color:inherit;text-decoration:underline;text-underline-offset:2px}
@media (max-width:639px){.ge-crumbs li.is-ext{display:none}.ge-crumbs li.is-ext+li::before{content:none}}
.ge-flow-header .ge-flow-join{padding-inline:clamp(.55rem,2vw,1.25rem);min-width:44px;white-space:normal;text-align:center;overflow-wrap:anywhere}
.ge-flow-header [role=listbox]{max-width:min(14rem,calc(100vw - 2rem))}
.ge-flow-progress{background:#fff;border-bottom:1px solid var(--ge-line-soft)}
.ge-flow-segment{border-top:4px solid var(--ge-line);border-radius:2px;color:var(--ge-muted);font-size:.92rem;font-weight:650;line-height:1.2}
.ge-flow-segment.is-past{border-color:var(--ge-success)}
.ge-flow-segment.is-active{border-color:var(--ge-green);color:var(--ge-blue);font-weight:900}
.ge-guide-layout{display:grid;gap:.85rem}
.ge-on-green.ge-link{text-decoration-color:currentColor}
.ge-step-index{width:44px;height:44px;border:1px solid var(--ge-line);border-radius:.85rem;background:#fff;color:var(--ge-blue);font-weight:800;font-variant-numeric:tabular-nums}
.ge-step-index:hover{border-color:var(--ge-blue);background:var(--ge-soft)}
.ge-step-index[aria-current=step]{background:var(--ge-mint);border-color:var(--ge-success);box-shadow:inset 0 0 0 1px var(--ge-success);color:var(--ge-ink)}
.ge-flow-actions{position:sticky;bottom:0;z-index:35;border-top:1px solid var(--ge-line);background:#fff;box-shadow:0 -8px 24px -18px rgba(23,20,36,.34);padding-block:.5rem max(.5rem,env(safe-area-inset-bottom))}
.ge-flow-action-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem}
.ge-flow-action{min-width:0;min-height:48px;padding:.4rem .55rem;white-space:normal;overflow-wrap:anywhere;text-align:center}
.ge-flow-action svg{flex:none;width:1rem;height:1rem}
.ge-flow-action-status{display:none}
html{scroll-padding-bottom:calc(112px + env(safe-area-inset-bottom));overflow-anchor:none}
@media (min-width:640px){.ge-flow-segment{padding-top:.55rem}}
@media (min-width:768px){
  .ge-flow-action-grid{grid-template-columns:auto minmax(0,1fr) auto;align-items:center}
  .ge-flow-action{padding-inline:1.35rem}
  .ge-flow-action-status{display:block;text-align:center;font-weight:800;color:var(--ge-muted);font-size:.9rem}
  .ge-vehicle-layout{grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);align-items:start}
  .ge-vehicle-intro .ge-screen-heading{font-size:var(--fs-display)}
  .ge-guide-layout{grid-template-columns:minmax(0,1fr) minmax(290px,35%);grid-template-rows:auto 1fr;gap:1rem clamp(1.5rem,4vw,3.5rem)}
  .ge-guide-preview{grid-column:2;grid-row:1/span 2;align-self:start}
  .ge-guide-more{grid-column:1;grid-row:2;align-self:start}
}
@media (min-width:1024px) and (min-height:850px){.ge-guide-preview{position:sticky;top:calc(var(--hdr) + 1rem)}}
@media (max-height:480px) and (orientation:landscape){.ge-flow-header,.ge-flow-actions{position:static}}
@media print{.ge-flow-shell{background:#fff}.ge-flow-actions,.ge-flow-progress{display:none!important}}

/* ---- Painéis simples (horário, custo, páginas de custo e tempo) ---- */
.ge-panel{padding:clamp(1.05rem,2.6vw,1.75rem)}
.ge-panel-title{font-size:var(--fs-h3);font-weight:900;line-height:1.15;color:var(--ge-ink)}
.ge-panel-title:focus{outline:none}
.ge-label{font-weight:700;font-size:1rem;line-height:1.3}
.ge-hint{font-size:.95rem;line-height:1.45;color:var(--ge-muted)}
.ge-hint--ink{color:#3A3648}
.ge-seg{display:grid;grid-template-columns:1fr 1fr;gap:.25rem;padding:.25rem;border-radius:1.15rem;background:var(--ge-soft);border:1px solid var(--ge-line-soft)}
.ge-seg-opt{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:56px;padding:.4rem .6rem;border-radius:.9rem;text-align:center;line-height:1.2;color:var(--ge-ink);cursor:pointer;transition:background-color var(--dur-2) var(--ease),color var(--dur-2) var(--ease)}
.ge-seg-opt:hover{background:#fff}
.ge-seg-opt[aria-checked=true]{background:var(--ge-ink);color:#fff}
.ge-seg-main{font-weight:700;font-size:.98rem}
.ge-seg-sub{margin-top:.15rem;font-size:.78rem;font-weight:600;color:var(--ge-muted)}
.ge-seg-opt[aria-checked=true] .ge-seg-sub{color:rgba(255,255,255,.82)}
.ge-times{display:grid;gap:.65rem}
@media (min-width:480px){.ge-times{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}}
.ge-time{border-radius:1.1rem;padding:.95rem 1.1rem;min-width:0}
.ge-time--night{background:var(--ge-mint);border:1px solid #BDEBD8}
.ge-time--day{background:var(--ge-soft);border:1px solid var(--ge-line-soft)}
.ge-time-label{display:flex;align-items:center;gap:.4rem;font-weight:700;font-size:.98rem;line-height:1.25}
.ge-time-icon{flex:none;width:1.25rem;height:1.25rem}
.ge-time-value{margin-top:.35rem;font-weight:900;font-variant-numeric:tabular-nums;line-height:1.1;font-size:clamp(1.75rem,1.45rem + 1.1vw,2.25rem);color:var(--ge-ink);white-space:nowrap}
.ge-time--day .ge-time-value{font-size:clamp(1.3rem,1.15rem + .6vw,1.6rem);color:#3A3648;white-space:normal}
.ge-time-sub{margin-top:.3rem;font-size:.9rem;line-height:1.35;color:var(--ge-muted)}
.ge-note{display:flex;align-items:flex-start;gap:.55rem;border-radius:.9rem;padding:.65rem .85rem;font-size:.95rem;line-height:1.45}
.ge-note--warn{background:var(--ge-amber-bg);border:1px solid #F1DDAE;color:#3D3214}
.ge-note--ok{background:var(--ge-mint);border:1px solid #BDEBD8}
.ge-note-icon{flex:none;width:1.15rem;height:1.15rem;margin-top:.12rem;color:var(--ge-warning)}
.ge-week{display:grid;gap:.65rem}
@media (min-width:640px){.ge-week{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ge-week-col{border-radius:1rem;background:var(--ge-soft);padding:.9rem 1rem}
.ge-week-head{font-weight:900}
.ge-week-tag{margin-left:.4rem;font-size:.85rem;font-weight:600;color:var(--ge-muted)}
.ge-week-row{display:flex;flex-direction:column;gap:.25rem}
.ge-week-day{font-size:.92rem;color:var(--ge-muted)}
.ge-week-h{border-radius:.5rem;background:#fff;padding:.05rem .5rem;font-size:.92rem;font-weight:700;font-variant-numeric:tabular-nums}
@media (min-width:640px){.ge-week-row{flex-direction:row;align-items:baseline;gap:.75rem}.ge-week-day{width:6.5rem;flex:none}}
.ge-sched-grid{display:grid;gap:1rem;align-items:start}
.ge-sched-grid:not(.has-cost){max-width:760px}
@media (min-width:1024px){.ge-sched-grid.has-cost{grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:1.5rem}}
.ge-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem}
@media (max-width:379px){.ge-stats{grid-template-columns:1fr}}
.ge-stat{min-width:0;border-radius:1rem;background:var(--ge-soft);padding:.85rem 1rem}
.ge-stat-label{font-size:.9rem;font-weight:600;line-height:1.3;color:var(--ge-muted)}
.ge-stat-value{margin-top:.3rem;font-weight:900;font-variant-numeric:tabular-nums;line-height:1.15;font-size:clamp(1.2rem,1.05rem + .6vw,1.6rem);color:var(--ge-blue)}
.ge-details-quiet{box-shadow:none}
.ge-more{display:flex;flex-direction:column;gap:.6rem;min-width:0}
.ge-sched-grid~.ge-more{max-width:760px}
.ge-others{padding:.35rem .25rem 0}
.ge-rtable--compact td,.ge-rtable--compact th{padding:.5rem .6rem}
.ge-home-more{max-width:none}
@media (max-width:767px){.ge-home-cost{margin-top:-.25rem}}
@media (min-width:768px){
  .ge-vehicle-layout{grid-template-areas:"intro pick" "cost pick" "pic pick" "more more";grid-template-rows:auto auto 1fr auto;row-gap:1.25rem}
  .ge-vehicle-intro{grid-area:intro}.ge-home-cost{grid-area:cost}.ge-home-pic{grid-area:pic}.ge-home-pick{grid-area:pick}.ge-home-more{grid-area:more;margin-top:.75rem}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto!important}.ge *,.ge *::before,.ge *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
@media print{.ge header,.ge nav{position:static!important}}`;
const UI_CSS = DEVICE_CSS + PAGE_CSS;

/* ===================== Página ===================== */
/* Estado inicial a partir do caminho (igual no servidor e no navegador, para hidratar sem diferenças) */
const startNav = path => navFromPath(path) || INITIAL;
const routed = () => { try { return window.location.pathname.startsWith(BASE); } catch (e) { return false; } };

export default function GuiaCarregamento({ initialLang = "pt", initialDict = null, ptDict = null, loadDict = null, initialPath = null, initialDate = null }) {
  const [lang, setLang] = useState(initialLang);
  const [dict, setDict] = useState(initialDict || ptDict);
  const L = useMemo(() => makeI18n(lang, dict, ptDict), [lang, dict, ptDict]);
  const langRequest = useRef(0);
  const changeLang = (code, { auto = false } = {}) => {
    const request = ++langRequest.current;
    const apply = d => { if (request !== langRequest.current) return; setDict(d); setLang(code); persistLang(code, { store: !auto }); if (!auto) track("idioma", { idioma: code }); };
    if (code === "pt" && ptDict) return apply(ptDict);
    if (loadDict) Promise.resolve(loadDict(code)).then(apply).catch(() => { });
  };
  const [suggestedLanguage, setSuggestedLanguage] = useState(null);
  useEffect(() => { setSuggestedLanguage(preferredLanguage()); }, [lang]);
  useEffect(() => { persistLang(lang, { store: false }); }, [lang]);
  // A página chega em português; ?lang=xx ou a escolha guardada mudam o idioma depois de arrancar.
  useEffect(() => {
    const want = langFromQuery(window.location.search) || savedLang();
    if (want && want !== initialLang) changeLang(want, { auto: true });
  }, []);

  // Servidor e navegador partem do mesmo caminho; o ciclo, o ecrã e o passo vivem no histórico.
  const [nav, setNav] = useState(() => startNav(initialPath ?? (typeof window !== "undefined" ? window.location.pathname : BASE)));
  const [navHydrated, setNavHydrated] = useState(false);
  // Primeiro desenho com o dia do HTML gerado; depois de arrancar (e ao voltar ao separador) confirma a data em Lisboa.
  const [today, setToday] = useState(() => initialDate || lisbonDay());
  const H = useMemo(() => hoursAt(today), [today]);
  useEffect(() => {
    const check = () => { if (document.visibilityState !== "hidden") setToday(lisbonDay()); };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
  const { view, brand: brandName, family: famIdx, cycle: cyc, step: cur } = nav;
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState("");
  const inputRef = useRef(null), titleRef = useRef(null), focusPending = useRef(false), liveTimer = useRef(0), copyTimer = useRef(0);
  const b = brandName === "__other" ? OTHER : BRANDS.find(x => x.name === brandName) || null;
  const f = b && !b.other ? b.families[famIdx] : null;
  const photo = REMOTE && b && f ? photoFor(b, f) : null;
  const p = useMemo(() => ({ s: H[cyc][0], e: H[cyc][1], days: [1, 1, 1, 1, 1, 1, 1] }), [cyc, H]);
  const G = b && (b.other || f) ? guideFor(b, f) : null;
  const n = G ? G.g.steps.length : 0;
  const screen = G ? Math.min(G.g.map[cur] || 0, G.g.screens.length - 1) : 0;
  const carTitle = b ? (b.other ? L.t("other.title") : b.name + (f ? " " + famName(L, b, f) : "")) : "";

  function say(text) {
    clearTimeout(liveTimer.current); setMsg("");
    liveTimer.current = setTimeout(() => setMsg(text), 60);
  }
  function writeNav(next, method, locale = lang) {
    try {
      const u = new URL(window.location.href);
      if (routed()) { u.pathname = pathFor(next); u.hash = hashFor(next); }
      if (locale === "pt") u.searchParams.delete("lang"); else u.searchParams.set("lang", locale);
      history[method]({ ...history.state, geChargingNav: next }, "", u.pathname + u.search + u.hash);
    } catch (e) { /* A navegação interna funciona mesmo sem acesso ao URL. */ }
  }
  /* Estado guardado no histórico, ligações antigas (#marca=…, #outra-marca) e âncoras de passo (#passo-2) */
  function navFromLocation(saved) {
    const path = window.location.pathname, hash = window.location.hash;
    if (saved && (!routed() || (pathFor(saved) === path && hashFor(saved) === (hash === OTHER_HASH ? hash : "")))) return saved;
    const legacy = /^#(marca=|outra-marca$)/.test(hash) ? fromHash(hash) : null;
    if (legacy) return legacy;
    const here = startNav(path);
    const step = /^#passo-(\d+)$/.exec(hash);
    return step && here.family >= 0 ? transition(here, { type: "step", step: +step[1] - 1 }) : here;
  }
  useEffect(() => {
    const initial = navFromLocation(window.history.state?.geChargingNav);
    if (initial !== nav) { focusPending.current = initial.view !== nav.view || initial.brand !== nav.brand; setNav(initial); }
    setNavHydrated(true);
    const prevRestoration = history.scrollRestoration;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const onPop = e => { focusPending.current = true; setNav({ ...navFromLocation(e.state?.geChargingNav) }); };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      if ("scrollRestoration" in history) history.scrollRestoration = prevRestoration;
      clearTimeout(liveTimer.current); clearTimeout(copyTimer.current);
    };
  }, []);
  // Mantém o URL (caminho, idioma) e o histórico alinhados com o ecrã atual.
  useEffect(() => {
    if (navHydrated) writeNav(nav, "replaceState");
  }, [nav, lang, navHydrated]);
  const pagePath = pathFor(nav);
  useEffect(() => { if (navHydrated) syncPageMetadata(nav); }, [pagePath, navHydrated]);
  useLayoutEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    titleRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [nav]);

  function move(action) {
    const next = transition(nav, action);
    if (next === nav || (next.view === view && next.step === cur && next.brand === brandName && next.family === famIdx && next.cycle === cyc && next.topic === nav.topic)) return;
    if (action.type !== "cycle") {
      clearTimeout(liveTimer.current); setMsg("");
      focusPending.current = true;
      writeNav(next, "pushState");
    }
    setNav(next);
  }
  const pickBrand = (brand, family) => move({ type: "brand", brand, family });
  const pickOther = toggle => move({ type: "other", toggle });
  const changeCar = () => { track("alterar_carro"); move({ type: "vehicle" }); };
  const go = step => move({ type: "step", step });
  function finish() {
    move({ type: "done" });
    track("guia_concluido", { marca: b && b.name, guia: G && G.gk });
  }
  function guideKeys(e) {
    if (view !== "guide" || e.repeat || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
        e.target.closest?.("input,select,textarea,a,summary,[contenteditable=true],[role=listbox],[role=radiogroup]")) return;
    if (e.key === "ArrowLeft" && cur > 0) { e.preventDefault(); go(cur - 1); }
    if (e.key === "ArrowRight" && cur < n - 1) { e.preventDefault(); go(cur + 1); }
  }
  /* Ligação para partilhar: URL limpo da página do modelo (com ?lang= se não for português) */
  const linkUrl = () => {
    const u = new URL(window.location.href);
    if (routed()) u.pathname = pathFor(nav);
    u.search = lang === "pt" ? "" : "?lang=" + lang;
    u.hash = routed() ? hashFor(nav) : "";
    return u.href;
  };
  function copyLink() {
    const url = linkUrl();
    const ok = () => { setCopied(true); say(L.t("share.copied")); clearTimeout(copyTimer.current); copyTimer.current = setTimeout(() => setCopied(false), 2500); };
    const fallback = () => {
      const active = document.activeElement, ta = document.createElement("textarea");
      ta.value = url; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;left:0;top:0;opacity:0"; document.body.appendChild(ta);
      try { ta.select(); document.execCommand("copy") ? ok() : say(L.t("share.fail")); }
      catch (e) { say(L.t("share.fail")); }
      finally { ta.remove(); active?.focus({ preventScroll: true }); }
    };
    try { navigator.clipboard?.writeText ? navigator.clipboard.writeText(url).then(ok, fallback) : fallback(); } catch (e) { fallback(); }
  }

  const selecting = view === "vehicle" || view === "models" || !G;
  const page = pageOf(nav);
  const pageH1 = page.type === "brand" ? L.t("seo.h1Brand", { car: seoBrand(page.b.name) }) : L.t("seo.h1Home");
  const toHome = () => move({ type: "clear" });
  const toBrand = () => move({ type: "vehicle" });
  const otherModel = i => move({ type: "brand", brand: b.name, family: i });
  const toTopic = topic => { track("pagina_" + topic); move({ type: "topic", topic }); };
  const toModel = (brand, family) => move({ type: "brand", brand, family });
  const last = cur === n - 1;
  const actions = view === "schedule" ? {
    back: L.t("flow.backVehicle"), forward: L.t(cur > 0 ? "flow.resumeGuide" : "flow.openSteps"), onBack: changeCar,
    onForward: () => move({ type: "guide" }), status: carTitle,
  } : view === "guide" ? {
    back: L.t(cur === 0 ? "flow.backSchedule" : "step.prevShort"), forward: L.t(last ? "step.finishShort" : "step.nextShort"),
    onBack: () => cur === 0 ? move({ type: "schedule" }) : go(cur - 1), onForward: last ? finish : () => go(cur + 1),
    status: L.t("step.of", { i: cur + 1, n }), onKeyDown: guideKeys,
  } : null;

  return (
    <I18n.Provider value={L}><Hydrated.Provider value={navHydrated}><Hours.Provider value={H}>
      <div className="ge ge-flow-shell" lang={L.info.html}>
        {/* No site publicado, o pré-render passa estes estilos para um ficheiro CSS partilhado (fica em cache) */}
        <style id="ge-ui-css" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: UI_CSS }} />
        <a href="#active-title" onClick={e => { e.preventDefault(); titleRef.current?.focus(); }} className="sr-only z-[60] rounded-full bg-white px-4 py-2 font-bold text-[color:var(--ge-blue)] focus:not-sr-only focus:fixed focus:left-3 focus:top-3">{L.t("a11y.skip")}</a>

        <header className="ge-flow-header sticky top-0 z-40 border-b border-[color:var(--ge-line-soft)] bg-white print:static">
          <div className="ge-flow-width flex min-h-[var(--hdr)] items-center gap-2 sm:gap-4">
            <a href="https://goldenergy.pt/" className="ge-focus flex-none rounded-md" onClick={() => track("logo")}>
              <img src={LOGO} alt={L.t("a11y.logo")} width="120" height="73" className="h-auto w-[120px]" />
            </a>
            <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
              <a href={utm(OFFER.adesao, "header")} target="_blank" rel="noopener noreferrer" onClick={() => track("header_aderir")} className="ge-btn ge-btn--blue ge-flow-join min-h-[44px]">
                <span className="sm:hidden">{L.t("cta.joinShort")}</span><span className="hidden sm:inline">{L.t("cta.join")}</span><Ext />
              </a>
              <LangMenu lang={lang} onChange={changeLang} />
            </div>
          </div>
        </header>

        {view !== "topic" && <FlowProgress view={view} />}

        <main id="guia" className="ge-flow-main" onKeyDown={guideKeys}>
          <div className={cx("ge-flow-width ge-crumbs-wrap", view === "guide" && "max-sm:hidden")}><Crumbs page={page} onHome={toHome} onBrand={toBrand} /></div>
          {view === "topic" ? (
            <TopicPage topic={nav.topic} onModel={toModel} onTopic={toTopic} onHome={toHome} titleRef={titleRef} />
          ) : selecting ? (
            <section className="ge-flow-width ge-vehicle-layout" aria-labelledby="active-title">
              <div className="ge-vehicle-intro min-w-0">
                <h1 className="ge-page-q">{pageH1}</h1>
                <h2 ref={titleRef} id="active-title" tabIndex={-1} className="ge-screen-heading mt-1.5">{view === "models" ? L.t("flow.modelTitle") : <Tx k="hero.title" vars={{ vz: <span className="text-[color:var(--ge-blue)]"><Moon />{L.t("hero.titleVz")}</span> }} plain />}</h2>
                <p className="mt-2 max-w-[40ch] text-base leading-snug sm:text-lg">{L.t(view === "models" ? "flow.modelSub" : "hero.sub")}</p>
                {view !== "models" && <>
                  {lang === "pt" && suggestedLanguage && suggestedLanguage !== lang && <button type="button" onClick={() => changeLang(suggestedLanguage)} lang={langInfo(suggestedLanguage).html} className="ge-link ge-on-green ge-focus inline-flex min-h-[44px] items-center text-sm">{langInfo(suggestedLanguage).name} <span aria-hidden="true" className="ml-1">→</span></button>}
                </>}
              </div>
              <div className="ge-home-pick min-w-0">
                <div className="ge-card min-w-0 p-3.5 sm:p-5">
                  <CarSearch key={view + ":" + brandName + ":" + famIdx} inputRef={inputRef} onPick={pickBrand} onOther={pickOther} say={say} />
                  <BrandPicker b={b && !b.other ? b : null} f={f} onBrand={pickBrand} onModel={family => move({ type: "model", family })} onOther={pickOther} />
                  {view === "models" && f && <button type="button" className="ge-btn ge-btn--green mt-4 w-full" onClick={() => move({ type: "schedule" })}>{L.t("flow.withModel")}<Icon n="chevR" /></button>}
                </div>
                {page.type === "brand" && <BrandApp b={page.b} />}
              </div>
              {view !== "models" && <div className="ge-home-cost min-w-0"><Cost100 /></div>}
              {view !== "models" && <picture className="ge-home-pic hidden max-w-[390px] lg:block">
                <source media="(min-width: 1024px)" srcSet={IMG.hero} type="image/webp" />
                <img src={PIXEL} alt={L.t("hero.imgAlt")} width="727" height="473" fetchPriority="high" decoding="async" className="h-auto w-full object-contain" />
              </picture>}
              {view !== "models" && <div className="ge-more ge-home-more">
                <TopicLinks onTopic={toTopic} />
                <ChargingAnswers lang={lang} onChange={changeLang} />
                <BrandIndex onBrand={pickBrand} />
                <p className="ge-hint ge-hint--ink">{L.t("seo.scope")}</p>
              </div>}
            </section>
          ) : view === "schedule" ? (
            <section className="ge-flow-width ge-flow-content" aria-labelledby="active-title">
              <VehicleTag {...{ b, f, photo, family: famIdx }} />
              {b.other ? <p className="ge-answer mt-2 max-w-[62ch]">{L.t("flow.scheduleSub")}</p> : <ModelAnswer {...{ b, f, family: famIdx, G }} />}
              <div className={cx("ge-sched-grid mt-4 sm:mt-6", !b.other && hasCharge(b, f, H) && "has-cost")}>
                <ScheduleCard cyc={cyc} setCyc={cycle => move({ type: "cycle", cycle })} p={p} titleRef={titleRef} />
                {!b.other && <ChargeBlock b={b} f={f} family={famIdx} onTopic={toTopic} />}
              </div>
              <div className="ge-more mt-6">
                <AllSteps {...{ G, b, p }} onOpen={() => move({ type: "guide", restart: true })} />
                <OtherModels b={b} family={famIdx} onModel={otherModel} />
                {b.other && <p className="ge-hint ge-hint--ink">{L.t("seo.scope")}</p>}
              </div>
            </section>
          ) : view === "guide" ? (
            <div className="ge-flow-width ge-flow-content">
              <Guide key={brandName + ":" + famIdx} {...{ G, b, f, family: famIdx, p, cyc, cur, n, screen, photo, go, titleRef }} editSchedule={() => move({ type: "schedule" })} />
            </div>
          ) : (
            <section className="ge-flow-width ge-flow-content" aria-labelledby="active-title">
              <VehicleTag {...{ b, f, photo, family: famIdx }} />
              <Done {...{ p, titleRef }} share={{ linkUrl, carTitle, copyLink, copied }} restart={() => move({ type: "guide", restart: true })} />
              <Feedback key={brandName + ":" + famIdx} gk={G.gk} b={b} f={f} />
              <button type="button" className="ge-btn ge-btn--ghost mt-3" onClick={changeCar}><Icon n="car" />{L.t("hdr.changeCar")}</button>
              <div className="mt-7 flex flex-col gap-4"><Promo /></div>
            </section>
          )}
        </main>
        {!selecting && actions && <FlowActions {...actions} />}
        <div role="status" aria-live="polite" className="sr-only">{msg}</div>
      </div>
    </Hours.Provider></Hydrated.Provider></I18n.Provider>
  );
}
