// Monta o histórico da temporada dia a dia da liga do site (o mesmo que a página monta sozinha na primeira visita:
// GM do ano e dias que já foram no Plano) e grava em JSON, no formato do chRun do index.html. Assim quem abre o site
// pela primeira vez já começa com ele e só busca os dias novos.
// Mesma conta de chTake, chDay, chNeed, chAdds e chRun do index.html: se mudar lá, mudar aqui.
// Uso: node historico-corr.mjs <leagueId> <temporada> <arquivo.json>  (se o arquivo existe, só busca os dias que faltam)
import fs from 'node:fs';

const [, , leagueId, season, out] = process.argv;
if (!/^\d+$/.test(leagueId || '') || !/^\d{4}$/.test(season || '') || !out) { console.error('uso: historico-corr.mjs <liga> <temporada> <arquivo>'); process.exit(1); }
const BASE = `https://lm-api-reads.fantasy.espn.com/apis/v3/games/fba/seasons/${season}/segments/0/leagues/${leagueId}`;
const CH_ST = [0, 1, 2, 3, 6, 11, 13, 14, 15, 16, 17, 40];   // PTS BLK STL AST REB TO FGM FGA FTM FTA 3PM MIN
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(q, filter) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(BASE + q, { headers: filter ? { 'x-fantasy-filter': JSON.stringify(filter) } : {} });
    if (r.ok) return r.json();
    if (r.status === 401 || r.status === 403) throw new Error('liga privada');
    await sleep(5000);
  }
  throw new Error('a ESPN não respondeu: ' + q);
}

let h = null;
try { h = JSON.parse(fs.readFileSync(out, 'utf8')); } catch { }
if (!h || h.v !== 1) h = { v: 1, days: {}, lines: {}, elig: {}, names: {}, pro: {}, draft: null, kona: 0 };
const semPro = !h.pro; h.pro = h.pro || {};   // arquivo de antes de 23/12/2026: ainda sem o time da NBA de cada um
h.adds = h.adds || {};   // pickups de cada dia: [time, quem chegou, quem foi cortado]

// dia de hoje e semanas da temporada (dias de cada semana pelos pointsByScoringPeriod do confronto, como o spsOf da página)
const L = await get('?view=mStatus&view=mSettings&view=mMatchup&view=mMatchupScore');
const spToday = L.scoringPeriodId, curMp = L.status?.currentMatchupPeriod || 0;
const weeks = [];
for (let k = 1; k <= curMp; k++) {
  const e = (L.schedule || []).find(x => x.matchupPeriodId === k && x.home);
  const sps = Object.keys(e?.home?.pointsByScoringPeriod || {}).map(Number).sort((a, b) => a - b);
  if (sps.length) weeks.push({ mp: k, sps });
}

function take(sp, D) {
  const day = {};
  for (const x of D.schedule || []) for (const side of [x.home, x.away]) {
    const es = side?.rosterForCurrentScoringPeriod?.entries; if (!es) continue;
    day[side.teamId] = es.map(e => {
      const pl = e.playerPoolEntry?.player || {}; const pid = pl.id || e.playerId;
      const s = (pl.stats || []).find(z => z.scoringPeriodId === sp && z.statSplitTypeId === 5 && z.statSourceId === 0 && z.stats);
      if (s) (h.lines[pid] = h.lines[pid] || {})[sp] = CH_ST.map(k => +s.stats[k] || 0);
      if (pl.eligibleSlots) h.elig[pid] = pl.eligibleSlots; if (pl.fullName) h.names[pid] = pl.fullName; if (pl.proTeamId != null) h.pro[pid] = pl.proTeamId;
      return [pid, e.lineupSlotId];
    });
  }
  if (Object.keys(day).length) h.days[sp] = day;
  return Object.keys(day).length > 0;
}

// dias encerrados que faltam (dia que a ESPN devolveu vazio fica em "skip" e não é pedido de novo)
const need = [];
for (let sp = 1; sp < spToday; sp++) if (!h.days[sp] && !h.skip?.[sp] && weeks.some(w => w.sps.includes(sp))) need.push(sp);
let added = 0;
for (const sp of need) {
  const mp = weeks.find(w => w.sps.includes(sp))?.mp;
  const D = await get('?view=mBoxscore&view=mMatchupScore&scoringPeriodId=' + sp, mp ? { schedule: { filterMatchupPeriodIds: { value: [mp] } } } : null);
  if (take(sp, D)) added++; else (h.skip = h.skip || {})[sp] = 1;
  await sleep(1200);
}
if (!h.draft) { try { const D = await get('?view=mDraftDetail'); h.draft = (D.draftDetail?.picks || []).filter(p => p.playerId > 0).map(p => [p.overallPickNumber, p.playerId, p.teamId]); } catch { } }
for (let sp = 1; sp < spToday; sp++) {
  if (h.adds[sp]) continue;
  const D = await get('?view=mTransactions2&scoringPeriodId=' + sp);
  h.adds[sp] = (D.transactions || []).filter(t => (t.type === 'FREEAGENT' || t.type === 'WAIVER') && t.status === 'EXECUTED' && t.scoringPeriodId === sp)
    .map(t => [t.teamId, ...['ADD', 'DROP'].map(k => (t.items || []).filter(i => i.type === k).map(i => i.playerId))]);
  await sleep(1200);
}
// jogos de quem não esteve em elenco todos os dias (dispensados, contratados no meio) e de todos os escolhidos no draft
if (added || semPro || h.kona < spToday - 1) {
  const n = Object.keys(h.days).length, cnt = {};
  for (const d of Object.values(h.days)) for (const es of Object.values(d)) for (const [pid] of es) cnt[pid] = (cnt[pid] || 0) + 1;
  const ids = [...new Set([...Object.keys(cnt).filter(p => cnt[p] < n).map(Number), ...(h.draft || []).map(p => p[1])])];
  for (let i = 0; i < ids.length; i += 50) {
    try {
      const j = await get('?view=kona_player_info', { players: { filterIds: { value: ids.slice(i, i + 50) }, filterStatsForTopScoringPeriodIds: { value: spToday, additionalValue: ['00' + season] } } });
      for (const x of j.players || []) {
        const pl = x.player || {}; if (pl.eligibleSlots) h.elig[pl.id] = pl.eligibleSlots; if (pl.fullName) h.names[pl.id] = pl.fullName; if (pl.proTeamId != null) h.pro[pl.id] = pl.proTeamId;
        for (const s of pl.stats || []) if (s.statSplitTypeId === 5 && s.statSourceId === 0 && s.seasonId === +season && s.scoringPeriodId < spToday && s.stats) (h.lines[pl.id] = h.lines[pl.id] || {})[s.scoringPeriodId] = CH_ST.map(k => +s.stats[k] || 0);
      }
    } catch { }
    await sleep(1200);
  }
  h.kona = spToday - 1;
}
fs.writeFileSync(out, JSON.stringify(h));
console.log(`histórico: ${Object.keys(h.days).length} dias (${added} novos), ${Object.keys(h.lines).length} jogadores`);
