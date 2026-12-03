// Lê uma página de carro da EV Database (HTML) e devolve só os dados de que o guia precisa.
// Não depende de classes CSS: procura as linhas das tabelas pelo texto (ex.: «Useable Capacity», «3-phase 16A»),
// para continuar a funcionar se a EV Database mudar o aspeto da página.

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ", rarr: "→" };
const decode = s => s.replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e) => {
  if (e[0] === "#") return String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1));
  return ENT[e.toLowerCase()] ?? m;
});
const text = s => decode(s.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const num = s => { const m = /(\d+(?:[.,]\d+)?)/.exec(s || ""); return m ? +m[1].replace(",", ".") : null; };

/* Todas as linhas de tabela como listas de células de texto */
export function tableRows(html) {
  const rows = [];
  for (const tr of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c => text(c[1]));
    if (cells.length) rows.push(cells);
  }
  return rows;
}

/* Pontos de carregamento em casa: rótulo da EV Database → chave do guia */
const POINTS = [
  [/^wall plug/i, "plug"],
  [/^1-phase 16\s?A/i, "1x16"],   /* tomada reforçada / wallbox 3,7 kW */
  [/^1-phase 32\s?A/i, "1x32"],   /* wallbox monofásica 7,4 kW */
  [/^3-phase 16\s?A/i, "3x16"],   /* wallbox trifásica 11 kW */
  [/^3-phase 32\s?A/i, "3x32"],   /* wallbox trifásica 22 kW */
];

export function isBlocked(html) {
  return /request blocked|anomalies (have been )?detected|captcha|cf-chl|access denied/i.test(html);
}

export function parseEvdb(html) {
  const out = { title: null, canonicalId: null, usableKWh: null, acKW: null, phases: null, consumptionWhKm: null, home: {}, missing: [] };
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const title = /<title>([\s\S]*?)<\/title>/i.exec(html);
  out.title = text((h1 && h1[1]) || (title && title[1]) || "").replace(/\s*price and specifications.*$/i, "") || null;
  const canon = /ev-database\.org\/(?:[a-z]{2,3}\/)?car\/(\d+)\//i.exec(html);
  out.canonicalId = canon ? +canon[1] : null;

  for (const cells of tableRows(html)) {
    const [label, ...rest] = cells;
    const val = rest.join(" ");
    if (out.usableKWh == null && /^use?able capacity/i.test(label)) out.usableKWh = num(val);
    else if (out.acKW == null && /^charge power$/i.test(label) && /AC/i.test(val)) out.acKW = num(val);
    else if (out.consumptionWhKm == null && /^vehicle consumption/i.test(label) && /Wh\/km/i.test(val)) out.consumptionWhKm = num(val);
    for (const [re, key] of POINTS) {
      if (re.test(label) && rest.length >= 2 && out.home[key] == null) {
        /* Colunas: ponto | alimentação (ex.: 230V / 1x32A) | potência | tempo | ritmo */
        const kw = rest.map(c => (/^\d+(?:[.,]\d+)?\s*kW$/i.test(c) ? num(c) : null)).find(v => v != null);
        if (kw != null) out.home[key] = kw;
      }
    }
  }
  /* Alternativa em texto corrido, caso a capacidade útil não esteja numa tabela */
  if (out.usableKWh == null) {
    const t = text(html);
    const m = /Use?able (?:Capacity|Battery)\s*[:·]?\s*(\d+(?:[.,]\d+)?)\s*kWh/i.exec(t) || /(\d+(?:[.,]\d+)?)\s*kWh\s*Use?able Battery/i.exec(t);
    if (m) out.usableKWh = +m[1].replace(",", ".");
  }
  /* Potência AC máxima: se não vier na ficha, é a maior potência na tabela de carregamento em casa */
  if (out.acKW == null) { const v = Object.values(out.home); if (v.length) out.acKW = Math.max(...v); }
  /* Fases: numa wallbox trifásica de 11 kW, um carro monofásico só carrega a ~3,7 kW */
  if (out.home["3x16"] != null && out.home["1x16"] != null) out.phases = out.home["3x16"] > out.home["1x16"] + 0.5 ? 3 : 1;
  for (const k of ["usableKWh", "acKW"]) if (out[k] == null) out.missing.push(k);
  for (const k of ["1x16", "1x32", "3x16"]) if (out.home[k] == null) out.missing.push("home." + k);
  return out;
}
