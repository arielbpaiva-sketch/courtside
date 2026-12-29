// Backtest da chance de playoff e de título do Courtside: a previsão dos confrontos FUTUROS bate com o que acontece?
// Pra cada semana N já encerrada e cada confronto de uma semana posterior M, refaz a chance que a simulação da temporada
// daria com o que se sabia no fim da semana N (elenco do último dia, médias e totais só até ali, jogos da NBA da semana M),
// com as MESMAS funções do app (teamWeekStr, catZ, histStr, poZ, weekWinP, lidas direto do index.html), e compara com o
// resultado. Irmão do backtest.mjs, que mede a chance da semana em andamento.
//
// Uso: node backtest-playoff.mjs <index.html> <historico.json> <liga> <temporada> [saida.json]
//   ex.: node .github/scripts/backtest-playoff.mjs index.html historico/corr-523629367-2027.json 523629367 2027
//
// O que sai:
//   resumo      uma linha por variante. Brier = erro da chance (menor é melhor; chutar 50% dá 0.25). "confronto" = quem vence
//               a semana; "categoria" = cada uma das categorias; "todos" = as mesmas contas com todos os pares de times de
//               cada semana (não só os que se enfrentaram), que dá 7 vezes mais amostra
//   distância   o erro do app 1, 2 e 3 ou mais semanas à frente, ao lado das duas linhas de base
//   calibração  quando o app diz X% pro favorito, quantas vezes o favorito levou
//   pareado     diferença de erro de cada variante contra o app, reamostrando semanas inteiras
//
// Linhas de base: sempre 50% e a campanha "vs todos" (cada time contra todos os outros nas semanas até N; a chance do
// confronto sai das duas campanhas pela fórmula log5).
//
// Limites: os mesmos do backtest.mjs (sem a etiqueta de lesão nem a projeção da ESPN; quem faltou aos 2 últimos jogos do time
// conta como OUT). Uma liga e poucas semanas: cada confronto aparece várias vezes (visto de N diferentes) e os erros andam
// juntos, então diferença pequena é ruído. Os confrontos de playoff, que valem 2 semanas, ainda não têm resultado pra medir.
//
// Trava (a mesma do backtest.mjs): semana encerrada com dia faltando no histórico, ou com confronto que não bate com o placar
// da ESPN, fica fora de todas as contas, com aviso no começo e no fim da saída. Sobrando menos de 3 semanas, sai com erro.
// O histórico só é atualizado na main: em outra branch, pegue o de lá (git show origin/main:historico/corr-<liga>-<temporada>.json).
import fs from 'node:fs';
import vm from 'node:vm';

const [, , fApp, fHist, leagueId, season, fOut] = process.argv;
if (!fApp || !fHist || !/^\d+$/.test(leagueId || '') || !/^\d{4}$/.test(season || '')) { console.error('uso: backtest-playoff.mjs <index.html> <historico.json> <liga> <temporada> [saida.json]'); process.exit(1); }
const src = fs.readFileSync(fApp, 'utf8').split('\n');
const H = JSON.parse(fs.readFileSync(fHist, 'utf8'));
const API = `https://lm-api-reads.fantasy.espn.com/apis/v3/games/fba/seasons/${season}`;
async function get(u) { for (let i = 0; i < 3; i++) { const r = await fetch(u); if (r.ok) return r.json(); if (r.status === 401 || r.status === 403) throw new Error('liga privada'); await new Promise(z => setTimeout(z, 4000)) } throw new Error('a ESPN não respondeu: ' + u) }
const L = await get(`${API}/segments/0/leagues/${leagueId}?view=mStatus&view=mSettings&view=mMatchupScore&view=mTeam`);
const P = await get(`${API}?view=proTeamSchedules_wl`);

/* ---------- 1. código do app, tirado do index.html (se o nome sumir de lá, o backtest avisa) ---------- */
function grab(re) {
  const i = src.findIndex(l => re.test(l)); if (i < 0) throw new Error('não achei no index.html: ' + re);
  let out = [], depth = 0;
  for (let j = i; j < src.length; j++) {
    const l = src[j]; out.push(l);
    let s = l.replace(/\\./g, '').replace(/'[^']*'|"[^"]*"|`[^`]*`/g, '').replace(/\/\/.*$/, '');
    for (const c of s) { if ('({['.includes(c)) depth++; else if (')}]'.includes(c)) depth--; }
    if (depth <= 0) break;
  }
  return out.join('\n');
}
const code = [
  'var S={avg:{},fa:[],faMap:{},proSched:{},model:null},PLAN_AVG=false,AVGF=null;',
  'var avgOf=p=>AVGF(p);',
  'var puntGet=()=>new Set();',
  grab(/^const PROJ_KEYS=/), grab(/^const erf=/), grab(/^const cdf=/), grab(/^const isOutP=/),
  grab(/^function slotList\(/), grab(/^const pval=/), grab(/^function fitLineup\(/),
  grab(/^const formIdx=/), grab(/^function v9Ref\(/), grab(/^const val9=/),
  grab(/^const PO_ENC=/), grab(/^function teamWeekStr\(/), grab(/^function catZ\(/), grab(/^function histStr\(/), grab(/^function poZ\(/), grab(/^function weekWinP\(/),
  // ganchos do backtest: tune troca o encolhimento, o desvio do rumo e o peso do desempenho real (os três do index.html)
  'var __app={enc:PO_ENC,rumo:PO_RUMO,hist:PO_HIST};',
  'var __api={teamWeekStr,catZ,histStr,poZ,weekWinP,cdf,S,PROJ_KEYS,app:__app,set:f=>{AVGF=f},tune:o=>{PO_ENC=o.enc??__app.enc;PO_RUMO=o.rumo??__app.rumo;PO_HIST=o.hist??__app.hist},rumo:()=>PO_RUMO};',
].join('\n').replace(/^const /gm, 'var ');
const ctx = vm.createContext({ Math, Float64Array, Float32Array, Int8Array, Map, Set, Object, Array, JSON, Number, String, WeakMap, console });
vm.runInContext(code, ctx);
const A = ctx.__api;

/* ---------- 2. dados (as mesmas reconstruções do backtest.mjs) ---------- */
const CH = [0, 1, 2, 3, 6, 11, 13, 14, 15, 16, 17, 40];           // ordem das linhas do histórico
const CATS = [19, 20, 17, 6, 3, 2, 1, 11, 0];
const m = { slots: L.settings.rosterSettings.lineupSlotCounts, catIds: CATS };
A.S.model = m;
const teams = Object.fromEntries(L.teams.map(t => [t.id, t.name])), ids = L.teams.map(t => t.id);
const spToday = L.scoringPeriodId, regEnd = L.settings.scheduleSettings.matchupPeriodCount || 99;
const weeks = [];
for (const e of L.schedule) {
  if (!e.home || !e.away || e.winner === 'UNDECIDED' || e.matchupPeriodId > regEnd) continue;
  const sps = Object.keys(e.home.pointsByScoringPeriod || {}).map(Number).sort((a, b) => a - b);
  if (!sps.length || sps[sps.length - 1] >= spToday) continue;
  let w = weeks.find(x => x.mp === e.matchupPeriodId); if (!w) weeks.push(w = { mp: e.matchupPeriodId, sps, games: [] });
  w.games.push({ h: e.home.teamId, a: e.away.teamId, hw: e.home.cumulativeScore.wins, hl: e.home.cumulativeScore.losses });
}
weeks.sort((a, b) => a.mp - b.mp);
const proDays = {}, proSched = {};
for (const t of P.settings.proTeams) { proDays[t.id] = new Set(Object.keys(t.proGamesByScoringPeriod || {}).map(Number)); for (const sp of proDays[t.id]) (proSched[sp] = proSched[sp] || new Set()).add(t.id) }
A.S.proSched = proSched;
const played = (pid, sp) => { const l = H.lines[pid]?.[sp]; return l && l[11] > 0 ? l : null };
const gamesOf = {};
for (const pid in H.lines) gamesOf[pid] = Object.keys(H.lines[pid]).map(Number).filter(sp => played(pid, sp)).sort((a, b) => a - b);
// time da NBA do jogador no dia d: o que bate com os últimos jogos dele antes de d (o histórico não guarda o time)
function proOf(pid, d) {
  const g = (gamesOf[pid] || []).filter(sp => sp < d); if (!g.length) return 0;
  const rec = g.slice(-6); let best = 0, bs = -1;
  for (const t in proDays) { let s = 0; for (const sp of rec) if (proDays[t].has(sp)) s++; if (s > bs) { bs = s; best = +t } }
  return bs === rec.length || bs >= rec.length - 1 ? best : 0;
}
// status no dia d, sem a etiqueta de lesão da ESPN: faltou aos 2 últimos jogos do time = OUT
function injOf(pid, pro, d) {
  const td = [...(proDays[pro] || [])].filter(sp => sp < d).sort((a, b) => b - a).slice(0, 2);
  if (!td.length) return 'ACTIVE';
  const miss = td.map(sp => !played(pid, sp));
  return miss[0] && (miss[1] ?? true) ? 'OUT' : miss[0] ? 'DAY_TO_DAY' : 'ACTIVE';
}
function avgWin(pid, d, n) { // média por jogo dos jogos em [d-n, d-1]
  const g = (gamesOf[pid] || []).filter(sp => sp < d && sp >= d - n); if (!g.length) return null;
  const a = {}; for (const k of CH) a[k] = 0;
  for (const sp of g) { const l = H.lines[pid][sp]; CH.forEach((k, i) => a[k] += l[i]) }
  for (const k of CH) a[k] /= g.length; return { avg: a, gp: g.length };
}
const mix = (parts) => { let W = 0; const a = {}; for (const k of CH) a[k] = 0; for (const [x, w] of parts) { if (!x || !w) continue; W += w; for (const k of CH) a[k] += x.avg[k] * w } if (!W) return null; for (const k of CH) a[k] /= W; return a };
// igual ao planAvg/planMix do index.html (temporada com peso maior nos últimos 30 e 15 dias): se mudar lá, mudar aqui
const mistura = (pid, d) => { const s = avgWin(pid, d, 400), a = avgWin(pid, d, 30), b = avgWin(pid, d, 15); return mix([[s, s?.gp], [a, a?.gp], [b, b ? b.gp * 2 : 0]]) };
function totals(tid, sps) { // soma dos titulares nos dias dados
  const v = {}; for (const k of CH) v[k] = 0;
  for (const sp of sps) for (const [pid, slot] of H.days[sp]?.[tid] || []) { if (slot >= 12) continue; const l = played(pid, sp); if (l) CH.forEach((k, i) => v[k] += l[i]) }
  v[19] = v[14] ? v[13] / v[14] : 0; v[20] = v[16] ? v[15] / v[16] : 0; return v;
}
const catRes = (x, y, id) => Math.abs(x - y) < 1e-9 ? .5 : (id === 11 ? x < y : x > y) ? 1 : 0;
// trava: só entra a semana com todos os dias no histórico (dia em "skip" é dia que a ESPN devolveu vazio) e com o placar
// reconstruído igual ao da ESPN em todos os confrontos. Semana pela metade estraga os números sem dar outro sinal
const fora = []; let ok = 0, tot = 0;
for (const w of weeks) {
  const faltam = w.sps.filter(sp => !H.days[sp] && !H.skip?.[sp]), difs = [];
  for (const g of w.games) { const fa = totals(g.h, w.sps), fb = totals(g.a, w.sps); let cw = 0, cl = 0; for (const id of CATS) { const r = catRes(fa[id], fb[id], id); if (r === 1) cw++; else if (r === 0) cl++ } tot++; if (cw === g.hw && cl === g.hl) ok++; else difs.push(`${teams[g.h]} x ${teams[g.a]}: reconstruído ${cw}-${cl}, ESPN ${g.hw}-${g.hl}`) }
  if (faltam.length || difs.length) fora.push({ mp: w.mp, faltam, difs, jogos: w.games.length });
}
for (const f of fora) weeks.splice(weeks.findIndex(w => w.mp === f.mp), 1);
function avisoFora() {
  if (!fora.length) return;
  const barra = '!'.repeat(100);
  console.log(`\n${barra}\n!!! ATENÇÃO: ${fora.length === 1 ? '1 semana ficou' : fora.length + ' semanas ficaram'} FORA de todas as contas: ${fora.map(f => 'S' + f.mp).join(', ')}`);
  for (const f of fora) {
    if (f.faltam.length) console.log(`!!!   S${f.mp}: faltam no histórico os dias ${f.faltam.join(', ')} (número do dia na temporada)`);
    if (f.difs.length) console.log(`!!!   S${f.mp}: ${f.difs.length} de ${f.jogos} confrontos não batem com a ESPN`);
    for (const d of f.difs) console.log(`!!!       ${d}`);
  }
  console.log('!!! O histórico só é atualizado na main, em outra branch ele fica velho. Pra pegar o atual:');
  console.log(`!!!   git fetch origin && git show origin/main:historico/corr-${leagueId}-${season}.json > /tmp/corr.json`);
  console.log(`!!! e passe /tmp/corr.json como historico.json.\n${barra}\n`);
}
console.log(`conferência do placar: ${ok}/${tot} confrontos batem com a ESPN`);
avisoFora();
if (weeks.length < 3) { console.error(`ERRO: sobraram ${weeks.length} semanas encerradas com o histórico completo e o backtest precisa de 3 ou mais. Nada foi calculado.`); process.exit(1); }
const real = {};   // totais de verdade de cada time em cada semana encerrada
for (const w of weeks) for (const t of ids) real[t + '-' + w.mp] = totals(t, w.sps);
const outcome = (h, a, mp) => { const fa = real[h + '-' + mp], fb = real[a + '-' + mp], c = {}; let cw = 0, cl = 0; for (const id of CATS) { c[id] = catRes(fa[id], fb[id], id); if (c[id] === 1) cw++; else if (c[id] === 0) cl++ } return { c, y: cw > cl ? 1 : cw < cl ? 0 : .5 } };

/* ---------- 3. o que se sabia no fim da semana N ---------- */
// o "m.hist" do app até a semana N: os totais de cada semana encerrada de cada time (sc), como o normalize monta
const histAte = N => Object.fromEntries(ids.map(t => [t, weeks.filter(w => w.mp <= N).map(w => ({ mp: w.mp, sc: real[t + '-' + w.mp] }))]));
const snapC = {};
function snap(N) {   // elenco do último dia da semana N, médias até ali
  if (snapC[N]) return snapC[N];
  const w = weeks.find(x => x.mp === N), d = w.sps[w.sps.length - 1] + 1;
  const avgC = {}, avg = pid => pid in avgC ? avgC[pid] : (avgC[pid] = mistura(pid, d));
  const season = {}; for (const pid in H.lines) { const s = avgWin(pid, d, 400); if (s) season[pid] = { avg: s.avg } }
  const roster = {}; for (const t of ids) { let r = []; for (let sp = d - 1; sp >= 1 && !r.length; sp--) r = H.days[sp]?.[t] || [];
    roster[t] = r.map(([pid, slot]) => { const pro = proOf(pid, d); return { id: pid, pro, elig: H.elig[pid] || [], slotId: slot, inj: pro ? injOf(pid, pro, d) : 'ACTIVE' } }).filter(p => p.pro) }
  return snapC[N] = { avg, season, roster, hist: histAte(N), str: {} };
}
// força de cada time na semana M vista do fim de N: a mesma chamada do playoffSim_ (teamWeekStr)
function forca(t, N, M) {
  const s = snap(N), k = t + '-' + M; if (s.str[k]) return s.str[k];
  A.S.avg = s.season; A.S.fa = []; A.set(p => s.avg(p.id));
  return s.str[k] = A.teamWeekStr({ id: t, roster: s.roster[t] }, weeks.find(w => w.mp === M).sps, M - N);
}
// campanha "vs todos" até N: cada time contra todos os outros em cada semana, como no placar vs todos do app
function vsTodos(N) { const W = {}, G = {}; ids.forEach(t => { W[t] = 0; G[t] = 0 });
  for (const w of weeks) { if (w.mp > N) continue; for (const a of ids) for (const b of ids) { if (a === b) continue; W[a] += outcome(a, b, w.mp).y; G[a]++ } }
  return Object.fromEntries(ids.map(t => [t, (W[t] + .5) / (G[t] + 1)])) }   // meio jogo de cada lado, pra não dar 0% nem 100%
const log5 = (a, b) => a * (1 - b) / (a * (1 - b) + b * (1 - a));

/* ---------- 4. uma previsão ---------- */
// chance de vencer a semana com o rumo sorteado por time, como na simulação: a diferença dos dois rumos tem desvio rumo×√2
// e mexe as categorias todas juntas. Aqui a média sai por integração, sem sorteio
const GRID = Array.from({ length: 41 }, (_, i) => (i - 20) / 5), GW = GRID.map(x => Math.exp(-x * x / 2)), GS = GW.reduce((s, x) => s + x, 0);
function prever(zz, rumo) {
  const sd = rumo * Math.SQRT2; let p = 0;
  GRID.forEach((x, i) => { p += GW[i] / GS * A.weekWinP(zz.map(z => A.cdf(z + x * sd))) });
  const k = Math.sqrt(1 + sd * sd); return { p, cat: zz.map(z => A.cdf(z / k)) };
}
// opt: {enc, rumo, hist} trocam as constantes do app; opt.z troca a conta inteira (linhas de base e variantes de teste)
function run(opt, pares) {
  A.tune(opt); const rows = [];
  for (const wN of weeks) for (const wM of weeks) { const N = wN.mp, M = wM.mp; if (M <= N) continue;
    const s = snap(N), vt = vsTodos(N);
    const games = pares ? ids.flatMap((h, i) => ids.slice(i + 1).map(a => ({ h, a }))) : wM.games;
    for (const g of games) {
      const o = outcome(g.h, g.a, M); let pr;
      if (opt.base === '50') pr = { p: .5, cat: CATS.map(() => .5) };
      else if (opt.base === 'vt') { const p = log5(vt[g.h], vt[g.a]); pr = { p, cat: CATS.map(() => p) } }
      else {
        const zz = opt.z ? opt.z(g, N, M, s) : A.poZ(forca(g.h, N, M), forca(g.a, N, M), A.histStr(s.hist[g.h], N), A.histStr(s.hist[g.a], N), CATS);
        pr = prever(zz, A.rumo());
      }
      rows.push({ N, M, dist: M - N, h: g.h, a: g.a, p: pr.p, y: o.y, cat: pr.cat, real: CATS.map(id => o.c[id]) });
    } }
  return rows;
}
const brier = xs => xs.reduce((s, [p, y]) => s + (p - y) ** 2, 0) / xs.length;
const fW = r => (r.p - r.y) ** 2, fC = r => r.cat.reduce((s, p, i) => s + (p - r.real[i]) ** 2, 0) / r.cat.length;
const mean = (rows, f) => rows.reduce((s, r) => s + f(r), 0) / rows.length;
function bins(xs, n = 10) { const B = Array.from({ length: n }, () => ({ n: 0, p: 0, y: 0 })); for (const [p, y] of xs) { const b = B[Math.min(n - 1, Math.floor(p * n))]; b.n++; b.p += p; b.y += y } return B.map(b => b.n ? { n: b.n, previsto: +(b.p / b.n).toFixed(3), real: +(b.y / b.n).toFixed(3) } : { n: 0 }) }
const fold = xs => xs.map(([p, y]) => p >= .5 ? [p, y] : [1 - p, 1 - y]);
// diferença pareada contra o app, reamostrando semanas M inteiras (todos os confrontos de uma semana, vistos de qualquer N, andam juntos)
function boot(ra, rb, f) { const keys = [...new Set(ra.map(r => r.M))]; const by = rows => { const o = {}; for (const r of rows) (o[r.M] = o[r.M] || []).push(r); return o }; const A1 = by(ra), B1 = by(rb); let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const ds = [];
  for (let i = 0; i < 2000; i++) { let sa = 0, sb = 0, n = 0; for (let j = 0; j < keys.length; j++) { const k = keys[Math.floor(rnd() * keys.length)]; for (const r of A1[k]) { sa += f(r); n++ } for (const r of B1[k]) sb += f(r) } ds.push((sb - sa) / n) } ds.sort((a, b) => a - b);
  return { melhoraEm: +(ds.filter(d => d < 0).length / ds.length).toFixed(3), dif: +ds[1000].toFixed(4), ic90: [+ds[100].toFixed(4), +ds[1900].toFixed(4)] } }

/* ---------- 5. roda tudo ---------- */
// 'app' = as contas que estão no index.html. As outras trocam uma coisa de cada vez
const ap = A.app, r2 = x => +x.toFixed(2);
const variantes = {
  app: {},
  'base: sempre 50%': { base: '50' },
  'base: campanha vs todos': { base: 'vt' },
  'só a força do elenco (peso 0 no desempenho real)': { hist: 0 },
  'desempenho real com peso 0.5': { hist: .5 },
  'só o desempenho real (peso 1)': { hist: 1 },
  [`encolhimento ${r2(ap.enc - .2)}`]: { enc: ap.enc - .2 },
  [`encolhimento ${r2(ap.enc + .2)}`]: { enc: ap.enc + .2 },
  'sem rumo': { rumo: 0 },
  [`rumo ${r2(ap.rumo + .2)}`]: { rumo: ap.rumo + .2 },
  // a conta antiga, com cada troca que foi testada em cima dela
  'contas de antes (0.7, rumo 0.3, só o elenco)': { enc: .7, rumo: .3, hist: 0 },
  'contas de antes com encolhimento 0.5': { enc: .5, rumo: .3, hist: 0 },
  'contas de antes com rumo 0.5': { enc: .7, rumo: .5, hist: 0 },
};
const out = { geradoEm: new Date().toISOString(), semanas: weeks.map(w => w.mp), fora, conferencia: { ok, tot }, app: ap, resumo: [], pareado: [] };
const det = {}, detP = {};
for (const [name, opt] of Object.entries(variantes)) {
  const rows = det[name] = run(opt), rp = detP[name] = run(opt, true);
  out.resumo.push({ variante: name, n: rows.length, brierConfronto: +mean(rows, fW).toFixed(4), brierCategoria: +mean(rows, fC).toFixed(4), 'n todos': rp.length, 'confronto (todos)': +mean(rp, fW).toFixed(4), 'categoria (todos)': +mean(rp, fC).toFixed(4) });
}
const dname = d => d >= 3 ? '3 ou mais' : String(d);
out.distancia = ['1', '2', '3 ou mais'].map(d => { const f = rows => rows.filter(r => dname(r.dist) === d); const a = f(det.app), ap2 = f(detP.app);
  return { 'semanas à frente': d, n: a.length, app: +mean(a, fW).toFixed(4), 'sempre 50%': +mean(f(det['base: sempre 50%']), fW).toFixed(4), 'vs todos': +mean(f(det['base: campanha vs todos']), fW).toFixed(4),
    'acerto do favorito': +(a.filter(r => r.y !== .5 && (r.p > .5) === (r.y === 1)).length / Math.max(1, a.filter(r => r.y !== .5).length)).toFixed(3),
    'n todos': ap2.length, 'app (todos)': +mean(ap2, fW).toFixed(4), 'vs todos (todos)': +mean(f(detP['base: campanha vs todos']), fW).toFixed(4) } });
out.calibConfronto = bins(fold(detP.app.map(r => [r.p, r.y]))).slice(5);
out.calibCategoria = bins(fold(detP.app.flatMap(r => r.cat.map((p, i) => [p, r.real[i]])))).slice(5);
out.pareado = Object.keys(det).filter(k => k !== 'app').map(k => ({ variante: k, confronto: JSON.stringify(boot(det.app, det[k], fW)), categoria: JSON.stringify(boot(det.app, det[k], fC)), 'confronto (todos)': JSON.stringify(boot(detP.app, detP[k], fW)), 'categoria (todos)': JSON.stringify(boot(detP.app, detP[k], fC)) }));

console.log(`semanas encerradas: ${weeks.map(w => w.mp).join(', ')} · no index.html: encolhimento ${ap.enc}, rumo ${ap.rumo}, peso do desempenho real ${ap.hist}`);
console.table(out.resumo);
console.log('APP · por distância (Brier do confronto):'); console.table(out.distancia);
console.log('APP · calibração da chance do confronto (favorito, todos os pares):'); console.table(out.calibConfronto);
console.log('APP · calibração da chance por categoria (favorito, todos os pares):'); console.table(out.calibCategoria);
console.log('diferença de Brier contra o app (negativo = a variante erra menos; melhoraEm = em quantas reamostragens ela ganhou):'); console.table(out.pareado);
avisoFora();
if (fOut) { out.detalhe = Object.fromEntries(Object.entries(det).map(([k, rows]) => [k, rows.map(r => ({ N: r.N, M: r.M, h: r.h, a: r.a, p: +r.p.toFixed(3), y: r.y }))])); fs.writeFileSync(fOut, JSON.stringify(out)); }
