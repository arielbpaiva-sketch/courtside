// FantasyCast+ Bridge: busca a liga na ESPN com o seu login do Chrome e entrega ao servidor local.
// Nenhum cookie e lido ou guardado aqui: o proprio Chrome anexa a sua sessao nas requisicoes.
//
// 1.9: a ESPN bloqueia (403) quem pede demais. Agora:
//  - os horarios das ultimas buscas ficam salvos (o Chrome "desliga" a extensao entre um alarme e outro,
//    e antes ela esquecia tudo e buscava medias/movimentacoes de novo a cada vez que acordava);
//  - bem menos pedidos: liga a cada 30-60 s, movimentacoes a cada 10 min, medias/livres a cada 15 min;
//  - se a ESPN responder 403/429, a extensao PARA e so tenta de novo depois (15 min, 30, 60... ate 2 h).
const B = 'http://localhost:8787';
const MIN = 60 * 1000;
let busy = false;

const load = async () => (await chrome.storage.local.get('fc')).fc || {};
const save = async s => chrome.storage.local.set({ fc: s });
const ver = () => chrome.runtime.getManifest().version;

class Blocked extends Error {}
// toda chamada a ESPN passa por aqui: 403/429 = bloqueio
async function espn(url, opts) {
  const r = await fetch(url, Object.assign({ credentials: 'include' }, opts || {}));
  if (r.status === 403 || r.status === 429) throw new Blocked('ESPN ' + r.status);
  return r;
}
async function report(s, extra) {
  try { await fetch(`${B}/api/push?sp=st`, { method: 'POST', body: JSON.stringify(Object.assign({ v: ver(), at: Date.now(), blocked: !!(s.blockedUntil && s.blockedUntil > Date.now()), until: s.blockedUntil || 0 }, extra || {})) }); } catch (e) {}
}
async function setBlocked(s, why) {
  s.backoff = s.backoff ? Math.min(s.backoff * 2, 120) : 15;   // minutos
  s.blockedUntil = Date.now() + s.backoff * MIN;
  await save(s); await report(s, { why });
  console.warn('FantasyCast+: ESPN bloqueou (' + why + '). Pausa de ' + s.backoff + ' min.');
}

// medias da temporada dos jogadores da liga + livres mais escalados (a cada 15 min)
async function syncExtra(s, L, cfg, base, force) {
  if (!force && Date.now() - (s.lastExtra || 0) < 15 * MIN) return;
  s.lastExtra = Date.now(); await save(s);
  const yr = String(cfg.season || 2027);
  const ids = [];
  for (const t of L.teams || []) for (const e of (t.roster && t.roster.entries) || []) if (e.playerId) ids.push(e.playerId);
  const kona = (filter, extra) => espn(base + '?view=kona_player_info' + (extra || ''), { headers: { 'x-fantasy-filter': JSON.stringify(filter) } });
  if (ids.length) {
    const a = await kona({ players: { filterIds: { value: ids }, filterStatsForTopScoringPeriodIds: { value: 5, additionalValue: ['00' + yr, '10' + yr, '01' + yr, '02' + yr] } } });
    if (a.ok) await fetch(`${B}/api/push?sp=avg`, { method: 'POST', body: await a.text() });
  }
  const f = await kona({ players: { filterStatus: { value: ['FREEAGENT', 'WAIVERS'] }, limit: 80,
    sortPercOwned: { sortPriority: 1, sortAsc: false }, filterStatsForTopScoringPeriodIds: { value: 5, additionalValue: ['00' + yr, '01' + yr, '02' + yr] } } },
    '&scoringPeriodId=' + L.scoringPeriodId);
  if (f.ok) await fetch(`${B}/api/push?sp=fa`, { method: 'POST', body: await f.text() });
}

// movimentacoes da liga: a cada 10 min busca hoje e ontem; 1x por hora os ultimos 7 dias
async function syncTx(s, L, cfg, base, force) {
  if (!force && Date.now() - (s.lastTx || 0) < 10 * MIN) return;
  s.lastTx = Date.now();
  const full = force || Date.now() - (s.lastTxFull || 0) > 60 * MIN;
  if (full) s.lastTxFull = Date.now();
  await save(s);
  const cur = L.scoringPeriodId, yr = String(cfg.season || 2027);
  const sps = []; for (let i = 0; i < (full ? 7 : 2); i++) if (cur - i > 0) sps.push(cur - i);
  const cache = s.txCache || {};
  for (const sp of sps) {   // um de cada vez (nada de rajada)
    const r = await espn(base + '?view=mTransactions2&scoringPeriodId=' + sp);
    if (!r.ok) continue;
    const j = await r.json();
    for (const t of j.transactions || []) {
      if (t.status !== 'EXECUTED' || /ROSTER/.test(t.type || '')) continue;
      const items = (t.items || []).filter(i => i.type !== 'LINEUP').map(i => ({ pid: i.playerId, type: i.type, from: i.fromTeamId, to: i.toTeamId }));
      if (items.length) cache[t.id] = { id: t.id, type: t.type, teamId: t.teamId, date: t.proposedDate, sp: t.scoringPeriodId, bid: t.bidAmount || 0, items };
    }
  }
  for (const k of Object.keys(cache)) if (Date.now() - (cache[k].date || 0) > 8 * 24 * 60 * MIN) delete cache[k];
  s.txCache = cache;
  const tx = Object.values(cache);
  // dados dos jogadores das movimentacoes: so na busca completa (a cada hora) ou se aparecer jogador novo
  const ids = [...new Set(tx.flatMap(t => t.items.map(i => i.pid)))];
  const known = new Set((s.txPlayers || []).map(p => p.id));
  let players = s.txPlayers || [];
  if (ids.length && (full || ids.some(id => !known.has(id)))) {
    const k = await espn(base + '?view=kona_player_info', { headers: { 'x-fantasy-filter': JSON.stringify({ players: {
      filterIds: { value: ids }, filterStatsForTopScoringPeriodIds: { value: 1, additionalValue: ['00' + yr, '02' + yr] } } }) } });
    if (k.ok) players = (await k.json()).players || [];
  }
  s.txPlayers = players; await save(s);
  await fetch(`${B}/api/push?sp=tx`, { method: 'POST', body: JSON.stringify({ tx, players, at: Date.now() }) });
}

// retrato das categorias de todos os confrontos (o servidor grava a "timeline da noite"); nao pede nada a ESPN
async function pushSnap(s, L) {
  const mp = L.status && L.status.currentMatchupPeriod;
  const cum = sd => (sd.cumulativeScoreLive && sd.cumulativeScoreLive.scoreByStat) ? sd.cumulativeScoreLive : (sd.cumulativeScore || {});
  const ms = (L.schedule || []).filter(x => x.matchupPeriodId === mp && x.home && x.away).map(x => {
    const a = cum(x.home), b = cum(x.away), c = {};
    for (const id of Object.keys(a.scoreByStat || {})) c[id] = [+(a.scoreByStat[id].score || 0), +((b.scoreByStat || {})[id]?.score || 0)];
    return { h: x.home.teamId, a: x.away.teamId, w: [a.wins || 0, b.wins || 0], c };
  });
  const body = JSON.stringify({ sp: L.scoringPeriodId, mp, m: ms });
  if (body === s.lastSnap) return;
  s.lastSnap = body; await save(s);
  await fetch(`${B}/api/snap?sp=${L.scoringPeriodId}`, { method: 'POST', body });
}

// logos personalizados dos times (so abrem com login): baixa uma vez e guarda no servidor local
async function syncLogos(s, L) {
  const done = new Set(s.logos || []);
  try { for (const id of ((await (await fetch(B + '/api/logos')).json()).ids || [])) done.add(id); } catch (e) {}
  for (const tm of L.teams || []) {
    const u = tm.logo || '';
    if (!u.includes('mystique-api.fantasy.espn.com')) continue;
    const id = u.split('/').pop();
    if (!/^[0-9a-f-]{36}$/.test(id) || done.has(id)) continue;
    const r = await espn(u);
    if (!r.ok) continue;
    await fetch(`${B}/api/logo?id=${id}`, { method: 'POST', body: await r.arrayBuffer() });
    done.add(id);
  }
  s.logos = [...done]; await save(s);
}

async function tick(source) {
  if (busy) return;
  busy = true;
  let s = await load();
  try {
    // pausado por bloqueio da ESPN: nao pede nada ate passar o tempo
    if (s.blockedUntil && Date.now() < s.blockedUntil) { await report(s); return; }
    // intervalo minimo entre buscas da liga: 30 s com uma aba da ESPN aberta, 55 s pelo alarme
    const minGap = source === 'tab' ? 28 * 1000 : 55 * 1000;
    if (Date.now() - (s.lastTick || 0) < minGap) return;
    const cfg = await (await fetch(B + '/api/config')).json();   // servidor desligado => cai no catch
    if (!cfg.leagueId) return;
    s.lastTick = Date.now(); await save(s);
    const url = sp =>
      `https://lm-api-reads.fantasy.espn.com/apis/v3/games/fba/seasons/${cfg.season || 2027}/segments/0/leagues/${cfg.leagueId}` +
      '?view=mTeam&view=mSettings&view=mMatchup&view=mMatchupScore&view=mBoxscore&view=mRoster' + (sp ? `&scoringPeriodId=${sp}` : '');
    const base = url().split('?')[0];
    const get = async sp => { const r = await espn(url(sp)); if (!r.ok) throw new Error('ESPN ' + r.status); return r.text(); };
    const t = await get();
    const L = JSON.parse(t);
    const cur = L.scoringPeriodId;
    if (s.backoff) { s.backoff = 0; s.blockedUntil = 0; await save(s); }   // voltou ao normal
    const r = await fetch(`${B}/api/push?sp=${cur}&cur=1`, { method: 'POST', body: t });
    const pr = await r.json();
    await report(s);
    await pushSnap(s, L);
    await syncLogos(s, L);
    await syncExtra(s, L, cfg, base, !!pr.forceExtra);
    await syncTx(s, L, cfg, base, !!pr.forceExtra);
    // dias anteriores pedidos pela pagina: no maximo 1 por vez
    const want = (pr.want || []).filter(sp => +sp !== cur);
    if (want.length) await fetch(`${B}/api/push?sp=${want[0]}`, { method: 'POST', body: await get(want[0]) });
  } catch (e) {
    if (e instanceof Blocked) await setBlocked(s, e.message);
    else console.warn('FantasyCast+ Bridge:', e.message);
  } finally {
    busy = false;
  }
}

chrome.alarms.create('tick', { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'tick') tick('alarm'); });
chrome.runtime.onInstalled.addListener(async () => {
  // ao instalar/recarregar: zera os intervalos, mas MANTEM uma pausa de bloqueio que estiver valendo
  const s = await load(); s.lastTick = 0; s.lastExtra = 0; s.lastTx = 0; await save(s); tick('alarm');
});
chrome.runtime.onStartup.addListener(() => tick('alarm'));
chrome.runtime.onMessage.addListener(m => { if (m === 'tick') tick('tab'); });
