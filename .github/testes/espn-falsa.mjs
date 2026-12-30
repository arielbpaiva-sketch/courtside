// ESPN de mentira pros testes: responde os mesmos pedidos que o app e a automação Histórico fazem, com dados gravados em 24/12/2026
// (dia 66 do fantasy, semana 10). A liga foi anonimizada: os times são "Time 1" a "Time 10" e não há dono, e-mail nem escudo.
import fs from 'node:fs';
import zlib from 'node:zlib';

export const LIGA = '523629367', TEMP = 2027;
const cru = zlib.gunzipSync(fs.readFileSync(new URL('./dados.json.gz', import.meta.url))).toString();
export const dados = () => JSON.parse(cru);
const CH = [0, 1, 2, 3, 6, 11, 13, 14, 15, 16, 17, 40];

// um dia já encerrado (mBoxscore), refeito a partir do histórico gravado
function diaDoHist(h, sp) {
  const lado = tid => ({ teamId: +tid, rosterForCurrentScoringPeriod: { entries: h.days[sp][tid].map(([pid, slot]) => ({ playerId: pid, lineupSlotId: slot, playerPoolEntry: { player: {
    id: pid, eligibleSlots: h.elig[pid], fullName: h.names[pid], proTeamId: h.pro[pid],
    stats: h.lines[pid]?.[sp] ? [{ scoringPeriodId: sp, statSplitTypeId: 5, statSourceId: 0, stats: Object.fromEntries(CH.map((k, i) => [k, h.lines[pid][sp][i]])) }] : [] } } })) } });
  const t = Object.keys(h.days[sp] || {}), s = [];
  for (let i = 0; i < t.length; i += 2) s.push({ id: i, home: lado(t[i]), away: lado(t[i + 1]) });
  return { schedule: s };
}
const pickups = (h, sp) => ({ transactions: (h.adds[sp] || []).map(([teamId, a, d], i) => ({ id: sp + '-' + i, type: 'WAIVER', status: 'EXECUTED', teamId, scoringPeriodId: sp, proposedDate: 0,
  items: [...a.map(playerId => ({ type: 'ADD', playerId, fromTeamId: 0, toTeamId: teamId })), ...d.map(playerId => ({ type: 'DROP', playerId, fromTeamId: teamId, toTeamId: 0 }))] })) });
const jogosDe = (h, pid, ate) => Object.entries(h.lines[pid] || {}).filter(([sp]) => +sp < ate).map(([sp, l]) => ({ scoringPeriodId: +sp, seasonId: TEMP, statSplitTypeId: 5, statSourceId: 0, stats: Object.fromEntries(CH.map((k, i) => [k, l[i]])) }));

// placar da NBA de uma data (AAAAMMDD), pela tabela da temporada; op.jogo(jogo) devolve o estado de cada um (padrão: ainda não começou)
const SIGLA = d => Object.fromEntries(d.pro.settings.proTeams.map(t => [t.id, t.abbrev.toUpperCase()]));
export function jogosDoDia(d, data, jogo) {
  const nome = SIGLA(d), vistos = new Map();
  for (const t of d.pro.settings.proTeams) for (const gs of Object.values(t.proGamesByScoringPeriod)) for (const g of gs) vistos.set(g.id, g);
  const dia = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).replaceAll('-', '');
  return [...vistos.values()].filter(g => dia(g.date) === data).sort((a, b) => a.date - b.date || a.id - b.id).map(g => ({ id: String(g.id), date: new Date(g.date).toISOString(), competitions: [{
    date: new Date(g.date).toISOString(), type: { abbreviation: 'STD' },
    status: { period: 0, clock: 0, displayClock: '0:00', type: { state: 'pre', name: 'STATUS_SCHEDULED', shortDetail: '', ...(jogo?.(g) || {}) } },
    competitors: [{ homeAway: 'home', score: '0', team: { abbreviation: nome[g.homeProTeamId] } }, { homeAway: 'away', score: '0', team: { abbreviation: nome[g.awayProTeamId] } }] }] }));
}

// a lista de todos os jogadores da NBA (players_wl): os dos dados gravados mais três que não estão em elenco nem entre os livres
export const FORA = [{ id: 900001, fullName: 'Zé Forafora', proTeamId: 13, defaultPositionId: 1, eligibleSlots: [0, 11], ownership: { percentOwned: 0.4 } },
  { id: 900002, fullName: 'Tuca Semtime', proTeamId: 0, defaultPositionId: 5, eligibleSlots: [4, 11], ownership: { percentOwned: 0.1 } },
  { id: 900003, fullName: 'Forafora Silva', proTeamId: 2, defaultPositionId: 2, eligibleSlots: [1, 11], ownership: { percentOwned: 0.2 } }];
function todosDe(d) {
  const h = d.hist, m = new Map(Object.entries(h.names).map(([id, fullName]) => [+id, { id: +id, fullName, proTeamId: h.pro[id], defaultPositionId: 1 }]));
  const poe = (id, p) => m.set(id, { ...m.get(id), ...p });   // junta: o elenco não traz o percentual de escalação
  for (const x of [...d.livres.players, ...d.medias.players]) poe(x.player.id, x.player);
  for (const t of d.elenco.teams) for (const e of t.roster.entries) poe(e.playerId, e.playerPoolEntry.player);
  return [...m.values(), ...FORA];
}

// d = dados(); op.placar(data) devolve o placar da NBA do dia (null = fora do ar); op.muda(url, resposta) mexe numa resposta; op.log = pedidos
export function espnFalsa(d, op = {}) {
  const h = d.hist;
  return async function fetch(url, opt = {}) {
    const u = new URL(String(url), 'https://site.test/'), v = u.searchParams.getAll('view'), sp = +u.searchParams.get('scoringPeriodId') || 0;
    const hd = opt.headers || {}, f = hd['x-fantasy-filter'] ? JSON.parse(hd['x-fantasy-filter']) : null;
    (op.log = op.log || []).push(u.pathname + u.search);
    let j = null, status = 200;
    if (/\/scoreboard$/.test(u.pathname)) { j = op.placar ? op.placar(u.searchParams.get('dates')) : { events: jogosDoDia(d, u.searchParams.get('dates'), op.jogo) }; if (!j) status = 503 }
    else if (v.includes('proTeamSchedules_wl')) j = d.pro;
    else if (v.includes('players_wl')) j = todosDe(d);
    else if (v.includes('mDraftDetail')) j = { draftDetail: { picks: h.draft.map(([overallPickNumber, playerId, teamId]) => ({ overallPickNumber, playerId, teamId })) } };
    else if (v.includes('mTransactions2')) j = d.mov[sp] ? { scoringPeriodId: sp, transactions: d.mov[sp] } : pickups(h, sp);
    else if (v.includes('kona_player_info')) {
      const ids = f?.players?.filterIds?.value;
      if (!ids) j = d.livres;
      else if (f.players.filterStatsForTopScoringPeriodIds?.value > 5) j = { players: ids.filter(id => h.names[id]).map(id => ({ id, player: { id, fullName: h.names[id], eligibleSlots: h.elig[id], proTeamId: h.pro[id], stats: jogosDe(h, id, d.leve.scoringPeriodId) } })) };
      else { const m = new Map([...d.livres.players, ...d.medias.players].map(p => [p.id, p])); j = { players: ids.map(id => m.get(id)).filter(Boolean) } }
    }
    else if (/\/leagues\//.test(u.pathname)) {
      if (sp && sp !== d.leve.scoringPeriodId && h.days[sp] && !v.includes('mTeam') && !v.includes('mMatchup')) j = diaDoHist(h, sp);
      else j = v.includes('mMatchup') && !v.includes('mTeam') && !v.includes('mSettings') ? d.elenco : v.includes('mMatchup') ? junta(d) : d.leve;
    }
    else if (/\/games$/.test(u.pathname)) j = { events: op.quadra || [] };
    else if (/\/news\/players$/.test(u.pathname)) j = { feed: [] };
    else status = 404;
    if (op.muda) { const r = op.muda(u, j && structuredClone(j)); if (r?.status) { status = r.status; j = null } else if (r) j = r }
    const txt = JSON.stringify(j ?? {});
    return { ok: status < 400, status, headers: new Map(), json: async () => JSON.parse(txt), text: async () => txt };
  };
}
// o pedido completo (o de antes): placar, regras e elenco numa resposta só
export function junta(d) {
  const L = structuredClone(d.leve), t = new Map(d.elenco.teams.map(x => [x.id, x.roster]));
  for (const x of L.teams) x.roster = t.get(x.id);
  const pl = new Map(d.elenco.teams.flatMap(x => x.roster.entries.map(e => [e.playerId, e.playerPoolEntry.player.injuryStatus])));
  for (const x of L.schedule) for (const s of [x.home, x.away]) for (const e of s?.rosterForCurrentScoringPeriod?.entries || []) { const p = e.playerPoolEntry.player; if (p.injuryStatus === undefined) p.injuryStatus = pl.get(e.playerId) }
  return L;
}
// a mesma liga em outro dia do fantasy: muda a semana atual e zera o placar dela (pra testar segunda-feira, All-Star, fim do prazo…)
export function noDia(d, sp) {
  const ini = k => k <= 18 ? Math.max(1, 7 * (k - 1)) : 133, fim = k => k <= 17 ? 7 * k - 1 : k === 18 ? 132 : 139;
  let mp = 1; while (sp > fim(mp)) mp++;
  const molde = {}; for (const parte of ['leve', 'elenco']) { molde[parte] = {}; for (const x of d[parte].schedule) if (x.matchupPeriodId === 10) for (const s of [x.home, x.away]) molde[parte][s.teamId] = s }
  for (const parte of ['leve', 'elenco']) {
    const L = d[parte]; L.scoringPeriodId = sp; L.status.currentMatchupPeriod = mp;
    for (const x of L.schedule) for (const k of ['home', 'away']) {
      if (!x[k]) continue; const w = x.matchupPeriodId;
      if (w === mp) { x[k] = structuredClone(molde[parte][x[k].teamId]); delete x[k].cumulativeScore; delete x[k].cumulativeScoreLive }
      else delete x[k].rosterForCurrentScoringPeriod;
      x[k].pointsByScoringPeriod = {}; if (w <= mp) for (let q = ini(w); q <= Math.min(fim(w), sp); q++) x[k].pointsByScoringPeriod[q] = 0;
    }
  }
  return d;
}
