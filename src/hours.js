/* Horas de vazio da tarifa bi-horária (Portugal continental). FONTE ÚNICA:
   interface, textos SEO, dados estruturados e passos dos guias leem daqui. Não escrever horas noutros ficheiros.

   Mudança a 1 de janeiro de 2027 (confirmada pela Regulação Goldenergy para todos os clientes, nos dois ciclos):
   - ciclo diário: vazio das 22:30 às 08:30;
   - ciclo semanal: dias úteis das 00:30 às 07:30; sábado fora de vazio das 17:00 às 24:00 e o resto do dia em vazio;
     domingo todo o dia em vazio.
   O build escolhe o horário pela data em Lisboa (o GitHub Actions volta a publicar a 1 de janeiro de 2027);
   o navegador volta a verificar a data depois de arrancar, como salvaguarda.
   Para testar outra data no build: HOURS_DATE=2027-01-01 (variável de ambiente). */

export const CHANGE_DATE = "2027-01-01"; /* primeiro dia com os horários novos */
export const NOTE_UNTIL = "2027-04-01";  /* a nota «Horário atualizado» fica visível durante 3 meses */

/* Linhas da tabela por dia: [chave do dia, intervalos]. "@all" = todo o dia; "@none" = nenhuma hora. */
const SCHEDULES = {
  until2026: {
    diario: ["22:00", "08:00"],
    semanal: ["00:00", "07:00"],
    saturdayPeak: null,
    seasonalSaturday: true,
    rows: summer => ({
      diario: { vz: [["day.all", ["22:00 → 08:00"]]], fv: [["day.all", ["08:00 → 22:00"]]] },
      semanal: {
        vz: [["day.wk", ["00:00 → 07:00"]], ["day.sat", summer ? ["00:00–09:00", "14:00–20:00", "22:00–24:00"] : ["00:00–09:30", "13:00–18:30", "22:00–24:00"]], ["day.sun", ["@all"]]],
        fv: [["day.wk", ["07:00 → 24:00"]], ["day.sat", summer ? ["09:00–14:00", "20:00–22:00"] : ["09:30–13:00", "18:30–22:00"]], ["day.sun", ["@none"]]],
      },
    }),
  },
  from2027: {
    diario: ["22:30", "08:30"],
    semanal: ["00:30", "07:30"],
    saturdayPeak: ["17:00", "24:00"],
    seasonalSaturday: false,
    rows: () => ({
      diario: { vz: [["day.all", ["22:30 → 08:30"]]], fv: [["day.all", ["08:30 → 22:30"]]] },
      semanal: {
        vz: [["day.wk", ["00:30 → 07:30"]], ["day.sat", ["00:00–17:00"]], ["day.sun", ["@all"]]],
        fv: [["day.wk", ["07:30 → 24:00", "00:00–00:30"]], ["day.sat", ["17:00–24:00"]], ["day.sun", ["@none"]]],
      },
    }),
  },
};

/* Dia de hoje em Lisboa, no formato AAAA-MM-DD (o Vercel e o GitHub correm em UTC) */
export function lisbonDay(date = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  } catch (e) {
    return date.toISOString().slice(0, 10);
  }
}
export const isDay = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

/* Hora legal de verão: do último domingo de março ao último domingo de outubro */
const lastSunday = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); };
export function isSummer(day) {
  const y = +day.slice(0, 4);
  return day >= lastSunday(y, 2) && day < lastSunday(y, 9);
}

/* Horário em vigor num dia. phase: "before" (aviso da mudança), "updated" (nota de 3 meses) ou "steady". */
export function hoursAt(day) {
  if (!isDay(day)) day = lisbonDay();
  const before = day < CHANGE_DATE;
  const cur = before ? SCHEDULES.until2026 : SCHEDULES.from2027;
  const summer = isSummer(day);
  const next = SCHEDULES.from2027;
  return {
    day, summer,
    phase: before ? "before" : day < NOTE_UNTIL ? "updated" : "steady",
    diario: cur.diario, semanal: cur.semanal,
    seasonalSaturday: cur.seasonalSaturday,
    saturdayPeak: cur.saturdayPeak,
    rows: cur.rows(summer),
    /* Horário novo (para o aviso antes da mudança e para a pergunta frequente) */
    next: { diario: next.diario, semanal: next.semanal, saturdayPeak: next.saturdayPeak },
  };
}

/* Dia usado no build: HOURS_DATE (testes) ou hoje em Lisboa */
export function buildDay() {
  const env = typeof process !== "undefined" && process.env ? process.env.HOURS_DATE : null;
  return isDay(env) ? env : lisbonDay();
}
