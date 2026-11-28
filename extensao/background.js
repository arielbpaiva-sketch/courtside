// FantasyCast+ Bridge: busca a liga na ESPN com o seu login do Chrome e entrega ao servidor local.
// Nenhum cookie e lido ou guardado aqui: o proprio Chrome anexa a sua sessao nas requisicoes.
const B = 'http://localhost:8787';
let busy = false;
let logosDone = null;
let lastExtra = 0;

// a cada 10 min: médias da temporada de todos os jogadores da liga e os jogadores livres mais escalados
async function syncExtra(L, cfg, base) {
  if (Date.now() - lastExtra < 10 * 60 * 1000) return;
  try {
    const yr = String(cfg.season || 2027);
    const ids = [];
    for (const t of L.teams || []) for (const e of (t.roster && t.roster.entries) || []) if (e.playerId) ids.push(e.playerId);
    const kona = async (filter, extra) => fetch(base + '?view=kona_player_info' + (extra || ''), {
      credentials: 'include', headers: { 'x-fantasy-filter': JSON.stringify(filter) } });
    const diag = { ids: ids.length };
    let okA = !ids.length, okF = false;
    if (ids.length) {
      // temporada, projeção, últimos 7 e últimos 15 dias
      const a = await kona({ players: { filterIds: { value: ids }, filterStatsForTopScoringPeriodIds: { value: 5, additionalValue: ['00' + yr, '10' + yr, '01' + yr, '02' + yr] } } });
      diag.avg = a.status;
      if (a.ok) { await fetch(`${B}/api/push?sp=avg`, { method: 'POST', body: await a.text() }); okA = true; }
    }
    const f = await kona({ players: { filterStatus: { value: ['FREEAGENT', 'WAIVERS'] }, limit: 80,
      sortPercOwned: { sortPriority: 1, sortAsc: false }, filterStatsForTopScoringPeriodIds: { value: 5, additionalValue: ['00' + yr, '01' + yr, '02' + yr] } } },
      '&scoringPeriodId=' + L.scoringPeriodId);
    diag.fa = f.status;
    if (f.ok) { await fetch(`${B}/api/push?sp=fa`, { method: 'POST', body: await f.text() }); okF = true; }
    if (okA && okF) lastExtra = Date.now();
    else { lastExtra = Date.now() - 9 * 60 * 1000; await reportDiag(diag); }   // falhou: tenta de novo em 1 min
  } catch (e) {
    console.warn('FantasyCast+ extra:', e.message);
    lastExtra = Date.now() - 9 * 60 * 1000;
    await reportDiag({ error: String(e && e.message || e) });
  }
}
// a cada 2 min: movimentações da liga (contratações, dispensas, waivers, trocas) dos últimos 7 dias
let lastTx = 0;
async function syncTx(L, cfg, base) {
  if (Date.now() - lastTx < 2 * 60 * 1000) return;
  lastTx = Date.now();
  try {
    const cur = L.scoringPeriodId, yr = String(cfg.season || 2027);
    const sps = []; for (let i = 0; i < 7; i++) if (cur - i > 0) sps.push(cur - i);
    const res = await Promise.all(sps.map(sp => fetch(base + '?view=mTransactions2&scoringPeriodId=' + sp, { credentials: 'include' })
      .then(r => r.ok ? r.json() : null).catch(() => null)));
    const tx = [], seen = new Set();
    for (const j of res) for (const t of (j && j.transactions) || []) {
      // ROSTER/FUTURE_ROSTER = só mudança de escalação; fica de fora
      if (seen.has(t.id) || t.status !== 'EXECUTED' || /ROSTER/.test(t.type || '')) continue; seen.add(t.id);
      const items = (t.items || []).filter(i => i.type !== 'LINEUP').map(i => ({ pid: i.playerId, type: i.type, from: i.fromTeamId, to: i.toTeamId }));
      if (items.length) tx.push({ id: t.id, type: t.type, teamId: t.teamId, date: t.proposedDate, sp: t.scoringPeriodId, bid: t.bidAmount || 0, items });
    }
    const ids = [...new Set(tx.flatMap(t => t.items.map(i => i.pid)))];
    let players = [];
    if (ids.length) {
      const k = await fetch(base + '?view=kona_player_info', { credentials: 'include', headers: { 'x-fantasy-filter': JSON.stringify({ players: {
        filterIds: { value: ids }, filterStatsForTopScoringPeriodIds: { value: 1, additionalValue: ['00' + yr, '02' + yr] } } }) } });
      if (k.ok) players = (await k.json()).players || [];
    }
    await fetch(`${B}/api/push?sp=tx`, { method: 'POST', body: JSON.stringify({ tx, players, at: Date.now() }) });
  } catch (e) { lastTx = Date.now() - 90 * 1000; console.warn('FantasyCast+ tx:', e.message); }
}
// a cada atualização: retrato pequeno das categorias de todos os confrontos da semana.
// O servidor grava num arquivo no PC, então a "timeline da noite" existe mesmo com a página fechada.
let lastSnap = '';
async function pushSnap(L) {
  const mp = L.status && L.status.currentMatchupPeriod;
  const cum = sd => (sd.cumulativeScoreLive && sd.cumulativeScoreLive.scoreByStat) ? sd.cumulativeScoreLive : (sd.cumulativeScore || {});
  const ms = (L.schedule || []).filter(x => x.matchupPeriodId === mp && x.home && x.away).map(x => {
    const a = cum(x.home), b = cum(x.away), c = {};
    for (const id of Object.keys(a.scoreByStat || {})) c[id] = [+(a.scoreByStat[id].score || 0), +((b.scoreByStat || {})[id]?.score || 0)];
    return { h: x.home.teamId, a: x.away.teamId, w: [a.wins || 0, b.wins || 0], c };
  });
  const body = JSON.stringify({ sp: L.scoringPeriodId, mp, m: ms });
  if (body === lastSnap) return;   // nada mudou: não grava de novo
  lastSnap = body;
  await fetch(`${B}/api/snap?sp=${L.scoringPeriodId}`, { method: 'POST', body });
}
// manda o motivo da falha pro servidor (fica no lugar da lista de livres até dar certo)
async function reportDiag(d) {
  try { await fetch(`${B}/api/push?sp=fa`, { method: 'POST', body: JSON.stringify({ players: [], diag: d, at: new Date().toISOString(), v: chrome.runtime.getManifest().version }) }); } catch (e) {}
}

// Logos enviados pelos donos dos times so abrem com login: baixa uma vez e guarda no servidor local.
async function syncLogos(L) {
  try {
    if (!logosDone) logosDone = new Set((await (await fetch(B + '/api/logos')).json()).ids || []);
    for (const tm of L.teams || []) {
      const u = tm.logo || '';
      if (!u.includes('mystique-api.fantasy.espn.com')) continue;
      const id = u.split('/').pop();
      if (!/^[0-9a-f-]{36}$/.test(id) || logosDone.has(id)) continue;
      const r = await fetch(u, { credentials: 'include' });
      if (!r.ok) continue;
      await fetch(`${B}/api/logo?id=${id}`, { method: 'POST', body: await r.arrayBuffer() });
      logosDone.add(id);
    }
  } catch (e) { console.warn('FantasyCast+ logos:', e.message); }
}

async function tick() {
  if (busy) return;
  busy = true;
  try {
    const cfg = await (await fetch(B + '/api/config')).json();   // servidor desligado => cai no catch
    if (!cfg.leagueId) return;
    const url = sp =>
      `https://lm-api-reads.fantasy.espn.com/apis/v3/games/fba/seasons/${cfg.season || 2027}/segments/0/leagues/${cfg.leagueId}` +
      '?view=mTeam&view=mSettings&view=mMatchup&view=mMatchupScore&view=mBoxscore&view=mRoster' + (sp ? `&scoringPeriodId=${sp}` : '');
    const get = async sp => {
      const r = await fetch(url(sp), { credentials: 'include' });
      if (!r.ok) throw new Error('ESPN ' + r.status + ' (entre na ESPN no Chrome)');
      return r.text();
    };
    const t = await get();
    const L = JSON.parse(t);
    const cur = L.scoringPeriodId;
    await syncLogos(L);
    try { await syncExtra(L, cfg, url().split('?')[0]); } catch (e) { await reportDiag({ error: 'syncExtra: ' + e.message }); }
    try { await syncTx(L, cfg, url().split('?')[0]); } catch (e) {}
    try { await pushSnap(L); } catch (e) {}
    const r = await fetch(`${B}/api/push?sp=${cur}&cur=1`, { method: 'POST', body: t });
    const pr = await r.json();
    const want = pr.want || [];
    // a página pediu pra atualizar médias/livres agora (botão ↻): ignora o intervalo de 10 min
    if (pr.forceExtra) { lastExtra = 0; lastTx = 0; await syncExtra(L, cfg, url().split('?')[0]); await syncTx(L, cfg, url().split('?')[0]); }
    for (const sp of want) {
      if (+sp === cur) continue;
      await fetch(`${B}/api/push?sp=${sp}`, { method: 'POST', body: await get(sp) });
    }
  } catch (e) {
    console.warn('FantasyCast+ Bridge:', e.message);
  } finally {
    busy = false;
  }
}

chrome.alarms.create('tick', { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'tick') tick(); });
chrome.runtime.onInstalled.addListener(tick);
chrome.runtime.onStartup.addListener(tick);
chrome.runtime.onMessage.addListener(m => { if (m === 'tick') tick(); });
