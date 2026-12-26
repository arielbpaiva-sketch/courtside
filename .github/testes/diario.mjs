// Conferência com a ESPN de verdade: a liga pública do site, os dados de agora. Rodar: node --test .github/testes/diario.mjs
// Pega duas coisas que os outros testes não pegam: a ESPN mudar o formato da resposta e o histórico da temporada sair do placar oficial.
process.env.TZ = 'America/Sao_Paulo';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { abre, plano, INDEX } from './app.mjs';

const LIGA = fs.readFileSync(INDEX, 'utf8').match(/const DEFAULT_LEAGUE='(\d+)'/)[1], hoje = new Date(), TEMP = hoje.getUTCMonth() >= 7 ? hoje.getUTCFullYear() + 1 : hoje.getUTCFullYear();
const ARQ = new URL(`../../historico/corr-${LIGA}-${TEMP}.json`, import.meta.url), H = fs.existsSync(ARQ) ? JSON.parse(fs.readFileSync(ARQ, 'utf8')) : null;
const pausa = ms => new Promise(r => setTimeout(r, ms));
// 3 tentativas pra oscilação de rede; tradutor e notícias ficam de fora
const pedidos = [];
async function rede(u, o = {}) {
  u = String(u); if (!/^https:\/\/(lm-api-reads\.fantasy|site\.api)\.espn\.com\//.test(u) || /\/news\//.test(u)) return { ok: false, status: 404, headers: new Map(), json: async () => ({}), text: async () => '' };
  pedidos.push(u);
  for (let i = 0; ; i++) { try { const r = await fetch(u, { headers: o.headers || {}, signal: AbortSignal.timeout(20000) }); if (r.ok || i === 2) { const t = await r.text(); return { ok: r.ok, status: r.status, headers: r.headers, text: async () => t, json: async () => JSON.parse(t) } } } catch (e) { if (i === 2) throw e } await pausa(2000 * (i + 1)) }
}
const app = await abre({ agora: hoje.toISOString(), fetch: rede, guardado: { 'cs-cfg': JSON.stringify({ leagueId: LIGA, season: TEMP, teamId: '1' }), ...(H ? { [`fc-corr-${LIGA}-${TEMP}`]: JSON.stringify(H) } : {}) } });
await app.anda(3000);
const m = app.js('S.model'), acabou = m && m.spToday >= (app.js('W.L').status?.finalScoringPeriod || 1e9);

test('o app abre com a resposta de hoje da ESPN', () => {
  assert.ok(m, 'o app não montou a liga: ' + JSON.stringify(app.avisos.slice(0, 3)));
  assert.equal(m.mode, 'cat'); assert.equal(m.catIds.length, 9); assert.ok(m.home.players.length > 5 && m.away.players.length > 5);
  assert.deepEqual(app.avisos.map(x => x.txt.slice(0, 200)), [], 'o app registrou falhas');
});
test('os campos que as contas usam continuam vindo', { skip: acabou }, () => {
  const ps = Object.values(m.teams).flatMap(t => t.roster || []), av = app.js('S.avg'), com = f => ps.filter(f).length / ps.length;
  assert.ok(com(p => p.name && p.pro && p.elig?.length) > .95, 'nome, time ou posição dos jogadores'); assert.ok(com(p => p.inj !== undefined) > .95, 'lesão');
  assert.ok(com(p => av[p.id]?.avg?.[0] != null) > .9, 'média da temporada'); assert.ok(com(p => av[p.id]?.games?.length) > .7, 'últimos jogos');
  assert.ok(app.js('S.fa')?.length > 40, 'jogadores livres'); assert.ok(Object.keys(app.js('S.proG') || {}).length === 30, 'tabela da temporada'); assert.ok(app.js('S.spAnchor'), 'data de cada dia');
  assert.ok(m.slots && m.po.rounds.length && m.trocaAte && Object.keys(m.posMax).length, 'regras da liga');
  assert.ok(!pedidos.some(u => /view=mTeam/.test(u) && /mRoster/.test(u)), 'o pedido leve falhou e o app caiu no completo');
});
test('as seis abas desenham com os dados de hoje', () => {
  for (const v of ['home', 'cast', 'liga', 'jog', 'plano', 'ana']) { app.telas.length = 0; app.js(`S.view='${v}';render(S.model)`);
    const t = app.telas.join('\n'); assert.ok(t.length > 200, `aba ${v} vazia`); assert.equal(t.match(/\bNaN\b|\bundefined\b|\[object /), null, 'aba ' + v) }
});
test('histórico da temporada bate com o placar oficial das semanas encerradas', { skip: !H }, () => {
  const L = app.js('W.L'), CH = [0, 1, 2, 3, 6, 11, 13, 14, 15, 16, 17], erros = []; let n = 0;
  for (const x of L.schedule) { if (!(x.matchupPeriodId < L.status.currentMatchupPeriod)) continue;
    for (const s of [x.home, x.away]) { const sps = Object.keys(s?.pointsByScoringPeriod || {}); if (!sps.length || sps.some(sp => !H.days[sp])) continue;
      const t = Object.fromEntries(CH.map(k => [k, 0])); for (const sp of sps) for (const [pid, slot] of H.days[sp][s.teamId] || []) if (slot < 12) CH.forEach((k, i) => t[k] += H.lines[pid]?.[sp]?.[i] || 0);
      t[19] = t[13] / t[14]; t[20] = t[15] / t[16];
      for (const k in s.cumulativeScore?.scoreByStat || {}) { if (t[k] === undefined) continue; n++; if (Math.abs(s.cumulativeScore.scoreByStat[k].score - t[k]) > 1e-4) erros.push(`semana ${x.matchupPeriodId}, time ${s.teamId}, categoria ${k}: ESPN ${s.cumulativeScore.scoreByStat[k].score}, soma ${t[k]}`) } } }
  console.log(`${n} totais conferidos, ${erros.length} diferentes`); if (erros.length) console.log(erros.slice(0, 20).join('\n'));
  // a ESPN corrige um ou outro número dias depois, e o histórico guarda o do dia: até 2% de diferença é isso
  assert.ok(erros.length <= n * .02, erros.slice(0, 10).join('\n'));
});
test('números dos jogadores no último dia com jogo batem com a súmula da NBA', { skip: acabou }, async () => {
  let sp = m.spToday - 1; while (sp > m.spToday - 9 && !Object.keys(app.js('S.proDay')[sp] || {}).length) sp--;
  const jogos = Object.keys(app.js('S.proDay')[sp] || {}); if (!jogos.length) return console.log('sem jogo nos últimos dias');
  const h = { days: {}, lines: {}, elig: {}, names: {}, pro: {} }; app.js('chTake')(h, sp, await (await rede(`https://lm-api-reads.fantasy.espn.com/apis/v3/games/fba/seasons/${TEMP}/segments/0/leagues/${LIGA}?view=mBoxscore&view=mMatchupScore&scoringPeriodId=${sp}`)).json());
  const sumula = {}, par = s => String(s).split('-').map(Number);
  await Promise.all(jogos.map(async id => { const j = await (await rede('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary?event=' + id)).json();
    for (const t of j.boxscore?.players || []) for (const g of t.statistics || []) { const ix = Object.fromEntries((g.names || g.labels).map((k, i) => [k, i]));
      for (const a of g.athletes || []) if (a.stats?.length) { const v = k => a.stats[ix[k]], [fgm, fga] = par(v('FG')), [tpm] = par(v('3PT')), [ftm, fta] = par(v('FT')); sumula[a.athlete.id] = [+v('PTS'), +v('BLK'), +v('STL'), +v('AST'), +v('REB'), +v('TO'), fgm, fga, ftm, fta, tpm] } } }));
  const erros = []; let n = 0;
  for (const pid in h.lines) { const l = h.lines[pid][sp]; if (!l || !(l[11] > 0)) continue; n++; if (!sumula[pid] || sumula[pid].some((x, i) => x !== l[i])) erros.push(`${h.names[pid]}: fantasy ${l.slice(0, 11)}, súmula ${sumula[pid] || 'não achei'}`) }
  console.log(`dia ${sp}: ${jogos.length} jogos, ${n} jogadores conferidos, ${erros.length} diferentes`);
  assert.ok(n > 0, 'nenhum jogador conferido'); assert.ok(erros.length <= Math.max(1, n * .03), erros.slice(0, 10).join('\n'));
});
