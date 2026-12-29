// Backtest da chance da semana do Courtside: a chance que o app mostra bate com o que acontece?
// Reconstrói cada manhã das semanas já encerradas (elenco, placar parcial, médias só até a véspera), roda a MESMA simulação
// do app (simRun, simCompare, freioSemana, fitLineup e val9, lidos direto do index.html) e compara a chance prevista com o
// resultado. Serve pra medir qualquer mudança nas contas antes de publicar: rode antes e depois e compare as tabelas.
//
// Uso: node backtest.mjs <index.html> <historico.json> <liga> <temporada> [saida.json]
//   historico.json = o arquivo que a automação Histórico grava neste repositório (historico/corr-<liga>-<temporada>.json)
//   ex.: node .github/scripts/backtest.mjs index.html historico/corr-523629367-2027.json 523629367 2027
//
// O que sai:
//   resumo         uma linha por variante. Brier e log = erro da chance (menor é melhor; chutar 50% dá Brier 0.25).
//                  sdZ = quanto o total real se espalha em relação à faixa prevista (1 = certo; acima de 1 = o app está
//                  confiante demais). cobertura80 = quantas vezes o real caiu na faixa de 80% do app (certo = 0.80)
//   calibração     quando o app diz X% pro favorito, quantas vezes o favorito levou (e a mesma conta da semana em cada variante)
//   pareado        diferença de erro de cada variante contra o app, reamostrando confrontos inteiros
//
// 'ruído ligado w' = nas categorias de contagem, a parte w da variância do ruído de cada uma vem de um sorteio comum ao time
// na semana (a variância de cada categoria não muda, elas passam a andar juntas). 'encolhe a semana k' é só uma régua: não
// mexe na simulação, puxa a chance da semana pronta pra 50% (p' = .5 + k*(p-.5)). As duas existem só aqui, o app não tem
//
// Limites: o histórico não guarda a etiqueta de lesão da ESPN (aqui, quem faltou aos 2 últimos jogos do time conta como OUT
// e quem faltou ao último, como DAY_TO_DAY) nem a projeção da ESPN (quem ainda não jogou na temporada fica de fora).
// A primeira semana não entra, porque não há média antes dela. Uma liga e poucas semanas mostram erro grande, não casa decimal.
//
// Trava: semana encerrada com dia faltando no histórico, ou com confronto que não bate com o placar da ESPN, fica fora de todas
// as contas, com aviso no começo e no fim da saída. Sobrando menos de 3 semanas, sai com erro. O histórico só é atualizado na
// main: em outra branch, pegue o de lá (git show origin/main:historico/corr-<liga>-<temporada>.json > /tmp/corr.json).
import fs from 'node:fs';
import vm from 'node:vm';

const [, , fApp, fHist, leagueId, season, fOut] = process.argv;
if (!fApp || !fHist || !/^\d+$/.test(leagueId || '') || !/^\d{4}$/.test(season || '')) { console.error('uso: backtest.mjs <index.html> <historico.json> <liga> <temporada> [saida.json]'); process.exit(1); }
const src = fs.readFileSync(fApp, 'utf8').split('\n');
const H = JSON.parse(fs.readFileSync(fHist, 'utf8'));
const API = `https://lm-api-reads.fantasy.espn.com/apis/v3/games/fba/seasons/${season}`;
async function get(u) { for (let i = 0; i < 3; i++) { const r = await fetch(u); if (r.ok) return r.json(); if (r.status === 401 || r.status === 403) throw new Error('liga privada'); await new Promise(z => setTimeout(z, 4000)) } throw new Error('a ESPN não respondeu: ' + u) }
const L = await get(`${API}/segments/0/leagues/${leagueId}?view=mStatus&view=mSettings&view=mMatchupScore&view=mTeam`);   // confrontos, semanas e vagas
const P = await get(`${API}?view=proTeamSchedules_wl`);                                                                 // jogos de cada time da NBA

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
let FS0 = 0;   // fator do time que está no index.html
const code = [
  'var S={extraAt:0,avg:{},fa:[],faMap:{}},PLAN_AVG=false,AVGF=null,VS=1,FS=0,LIGA=0;',
  'var avgOf=p=>AVGF(p);',
  'var puntGet=()=>new Set();',
  grab(/^const PROJ_KEYS=/), grab(/^const varOf=/), grab(/^const PLAYQ=/), grab(/^const playQ=/),
  grab(/^const SIM_N=/), grab(/^const SIM_C=/), grab(/^const gaussR=/),
  grab(/^const USO_M=/), grab(/^function usoJogos\(/), grab(/^function usoFator\(/), grab(/^function repEnt\(/),
  grab(/^function simRun\(/), grab(/^function simMean\(/), grab(/^function simCompare\(/), grab(/^const FREIO_G=/), grab(/^function freioSemana\(/),
  grab(/^function nwHash\(|^const nwHash=/), grab(/^function nwRng\(/),
  grab(/^function slotList\(/), grab(/^const pval=/), grab(/^function fitLineup\(/),
  grab(/^const formIdx=/), grab(/^function v9Ref\(/), grab(/^const val9=/),
  grab(/^const VOLTA=/), grab(/^function faltas\(/), grab(/^function outQ\(/), grab(/^function voltaDia\(/),
  // ganchos do backtest: VS multiplica a variação de jogo pra jogo (1 = igual ao app), FS é o fator do time e LIGA é o ruído ligado
  'var __api={usoJogos,usoFator,repEnt,freioSemana,simRun,simMean,simCompare,fitLineup,playQ,voltaDia,SIM_C,SIM_N,S,slots:0,set:f=>{AVGF=f},tune:(v,f,l)=>{VS=v;FS=f;LIGA=l}};',
].join('\n').replace(/^const /gm, 'var ')
  .replace(/(var varOf=.*\(k===0\?[\d.]+:[\d.]+\));/, '$1*VS;').replace(/1\+([\d.]+)\*gaussR\(rT\)/, (_, f) => { FS0 = +f; return '1+FS*gaussR(rT)' });
if (!/\*VS;/.test(code) || !FS0) throw new Error('o varOf ou o fator do time mudou de formato no index.html: acerte os ganchos do backtest');
// ruído ligado (só no backtest): o sorteio comum tem semente própria e só é usado com LIGA > 0, então com LIGA = 0 o simRun
// faz os mesmos sorteios, na mesma ordem, e dá o mesmo número do app
const simLiga = code
  .replace("const rT=nwRng('sim|'+tid)", "$&,rC=nwRng('sim|'+tid+'|comum')")
  .replace('const F=1+FS*gaussR(rT);', '$&const zc=LIGA?gaussR(rC):0;')
  .replace('Math.sqrt(sv[j])*gaussR(rT)', 'Math.sqrt(sv[j])*(LIGA?Math.sqrt(1-LIGA)*gaussR(rT)+Math.sqrt(LIGA)*zc:gaussR(rT))');
for (const g of ["'|comum')", 'const zc=', 'Math.sqrt(LIGA)*zc']) if (!simLiga.includes(g)) throw new Error('o simRun mudou de formato no index.html: acerte o gancho do ruído ligado (' + g + ')');
const ctx = vm.createContext({ Math, Float64Array, Float32Array, Int8Array, Map, Set, Object, Array, JSON, Number, String, console });
vm.runInContext(simLiga, ctx);
const A = ctx.__api;

/* ---------- 2. dados ---------- */
const CH = [0, 1, 2, 3, 6, 11, 13, 14, 15, 16, 17, 40];           // ordem das linhas do histórico
const CATS = [19, 20, 17, 6, 3, 2, 1, 11, 0], CN = { 19: 'FG%', 20: 'FT%', 17: '3PM', 6: 'REB', 3: 'AST', 2: 'STL', 1: 'BLK', 11: 'TO', 0: 'PTS' };
const m = { slots: L.settings.rosterSettings.lineupSlotCounts };
A.slots = Object.entries(m.slots).reduce((t, [k, n]) => t + (+k < 12 ? n : 0), 0);   // vagas de titular
const teams = Object.fromEntries(L.teams.map(t => [t.id, t.name]));
const spToday = L.scoringPeriodId;
const weeks = [];
for (const e of L.schedule) {
  if (!e.home || !e.away || e.winner === 'UNDECIDED') continue;
  const sps = Object.keys(e.home.pointsByScoringPeriod || {}).map(Number).sort((a, b) => a - b);
  if (!sps.length || sps[sps.length - 1] >= spToday) continue;
  let w = weeks.find(x => x.mp === e.matchupPeriodId); if (!w) weeks.push(w = { mp: e.matchupPeriodId, sps, games: [] });
  w.games.push({ h: e.home.teamId, a: e.away.teamId, winner: e.winner, hw: e.home.cumulativeScore.wins, hl: e.home.cumulativeScore.losses });
}
// dias em que cada time da NBA joga
const proDays = {};
for (const t of P.settings.proTeams) proDays[t.id] = new Set(Object.keys(t.proGamesByScoringPeriod || {}).map(Number));
const played = (pid, sp) => { const l = H.lines[pid]?.[sp]; return l && l[11] > 0 ? l : null };
const gamesOf = {};  // dias jogados por jogador, em ordem
for (const pid in H.lines) gamesOf[pid] = Object.keys(H.lines[pid]).map(Number).filter(sp => played(pid, sp)).sort((a, b) => a - b);
// time da NBA do jogador no dia d: o que bate com os últimos jogos dele antes de d (o histórico não guarda o time)
function proOf(pid, d) {
  const g = (gamesOf[pid] || []).filter(sp => sp < d); if (!g.length) return 0;
  const rec = g.slice(-6); let best = 0, bs = -1;
  for (const t in proDays) { let s = 0; for (const sp of rec) if (proDays[t].has(sp)) s++; if (s > bs) { bs = s; best = +t } }
  return bs === rec.length || bs >= rec.length - 1 ? best : 0;
}
// status no dia d, sem a etiqueta de lesão da ESPN (o histórico não guarda): faltou aos 2 últimos jogos do time = OUT; ao último = DAY_TO_DAY
function injOf(pid, pro, d, mode) {
  if (mode === 'semlesao') return 'ACTIVE';
  const td = [...(proDays[pro] || [])].filter(sp => sp < d).sort((a, b) => b - a).slice(0, 2);
  if (!td.length) return 'ACTIVE';
  const miss = td.map(sp => !played(pid, sp));
  return miss[0] && (miss[1] ?? true) ? 'OUT' : miss[0] ? 'DAY_TO_DAY' : 'ACTIVE';
}
// jogos seguidos do time que ele faltou até o dia d (a mesma conta do faltas() do app)
function faltasDe(pid, pro, d) { let n = 0; for (const sp of [...(proDays[pro] || [])].filter(sp => sp < d).sort((a, b) => b - a).slice(0, 5)) { if (played(pid, sp)) break; n++ } return n }
function avgWin(pid, d, n) { // média por jogo dos jogos em [d-n, d-1]
  const g = (gamesOf[pid] || []).filter(sp => sp < d && sp >= d - n); if (!g.length) return null;
  const a = {}; for (const k of CH) a[k] = 0;
  for (const sp of g) { const l = H.lines[pid][sp]; CH.forEach((k, i) => a[k] += l[i]) }
  for (const k of CH) a[k] /= g.length; return { avg: a, gp: g.length };
}
const mix = (parts) => { let W = 0; const a = {}; for (const k of CH) a[k] = 0; for (const [x, w] of parts) { if (!x || !w) continue; W += w; for (const k of CH) a[k] += x.avg[k] * w } if (!W) return null; for (const k of CH) a[k] /= W; return a };
// de onde sai a média de cada jogador. 'mistura' = igual ao planAvg/planMix do index.html: se mudar lá, mudar aqui
// (o planAvg do app lê as médias prontas da ESPN, que o histórico não tem; aqui elas são refeitas jogo a jogo)
const MEAN = {
  d15: (pid, d) => (avgWin(pid, d, 15) || avgWin(pid, d, 30) || avgWin(pid, d, 400))?.avg || null,
  temporada: (pid, d) => avgWin(pid, d, 400)?.avg || null,
  d30: (pid, d) => (avgWin(pid, d, 30) || avgWin(pid, d, 400))?.avg || null,
  // temporada com peso maior no recente: cada jogo dos últimos 30 dias conta 2 vezes e cada jogo dos últimos 15 conta 4
  mistura: (pid, d) => { const s = avgWin(pid, d, 400), a = avgWin(pid, d, 30), b = avgWin(pid, d, 15); return mix([[s, s?.gp], [a, a?.gp], [b, b ? b.gp * 2 : 0]]) },
};
const rosterAt = (d, tid) => { for (let sp = d; sp >= 1; sp--) { const r = H.days[sp]?.[tid]; if (r) return r } return [] };
function totals(tid, sps) { // soma dos titulares nos dias dados
  const v = {}; for (const k of CH) v[k] = 0;
  for (const sp of sps) for (const [pid, slot] of H.days[sp]?.[tid] || []) { if (slot >= 12) continue; const l = played(pid, sp); if (l) CH.forEach((k, i) => v[k] += l[i]) }
  v[19] = v[14] ? v[13] / v[14] : 0; v[20] = v[16] ? v[15] / v[16] : 0; return v;
}
const catRes = (x, y, id) => Math.abs(x - y) < 1e-9 ? .5 : (id === 11 ? x < y : x > y) ? 1 : 0;

// uso de jogos de cada time pras previsões da semana w: só com as semanas anteriores, pelas funções do app (usoJogos, usoFator)
const usoC = {};
function usoDe(tid, w) { const u = usoC[w.mp] || (usoC[w.mp] = A.usoJogos(H, weeks.filter(v => v.mp < w.mp), proOf, (pro, sp) => proDays[pro].has(sp), A.slots)); return A.usoFator(u, tid) }

/* ---------- 3. uma previsão: time tid, no começo do dia d da semana w ---------- */
function side(tid, w, d, opt) {
  const roster = rosterAt(d, tid).filter(([, slot]) => slot !== 13).map(([pid]) => {
    const pro = proOf(pid, d); return { id: pid, pro, elig: H.elig[pid] || [], slotId: 12, inj: pro ? injOf(pid, pro, d, opt.inj) : 'ACTIVE', faltas: pro && opt.volta ? faltasDe(pid, pro, d) : 0 }
  });
  // volta de quem está OUT, como no projectSide do app. Na ESPN todo mundo que faltou o último jogo aparece OUT, então nos dias
  // seguintes quem faltou 1 ou mais entra pela VOLTA; no dia d vale o status aproximado do injOf (no dia do jogo a ESPN já atualizou)
  const outs = opt.volta ? roster.filter(p => p.pro && p.faltas > 0 && opt.avg(p.id)).map(p => ({ ...p, inj: 'OUT' })) : []; A.S.spToday = d; A.S.proG = proDays;
  const pool = roster.filter(p => p.pro && p.inj !== 'OUT' && opt.avg(p.id));
  const done = totals(tid, w.sps.filter(sp => sp < d));
  const cur = {}; for (const k of [0, 6, 3, 2, 1, 17, 11, 13, 14, 15, 16]) cur[k] = done[k];
  // uso de jogos, como no projectSide do app: 'os dois' = fator inteiro; 'menos' = só quando o time costuma jogar menos (o "seu time" no app)
  const uso = opt.uso ? usoDe(tid, w) : 1, kq = uso < 1 ? uso : 1; let fut = 0;
  const ent = new Map(); let games = 0;
  for (const sp of w.sps) { if (sp < d) continue;
    const put = (p, q) => { if (sp > d) fut += q; let e = ent.get(p.id); if (!e) ent.set(p.id, e = { p, g: [] }); e.g.push(1, q); games++ };
    const list = A.fitLineup(pool.filter(p => proDays[p.pro].has(sp) && (sp === d || !opt.volta || !p.faltas)), m).players;
    const v = sp > d && outs.length ? A.voltaDia(list, outs.filter(p => proDays[p.pro].has(sp)), sp, m) : null;
    for (const p of list) put(p, A.playQ(p, sp === d) * (sp === d ? 1 : kq) * (v?.cut.get(p.id) ?? 1));
    for (const x of v?.add || []) put(x.p, x.q * kq * (v.cut.get(x.p.id) ?? 1)) }
  const E = [...ent.values()];
  if (uso > 1 && opt.uso !== 'menos') { const r = A.repEnt(tid, pool, (uso - 1) * fut); if (r) E.push(r) }
  A.SIM_C.clear();
  const expG = E.reduce((t, e) => { for (let i = 0; i < e.g.length; i += 2) t += e.g[i + 1]; return t }, 0);
  let realG = 0; for (const sp of w.sps) if (sp >= d) for (const [pid, slot] of H.days[sp]?.[tid] || []) if (slot < 12 && played(pid, sp)) realG++;
  return { expG, realG, cur, E, games, mean: A.simMean(cur, E), sim: A.simRun(tid, cur, E, A.SIM_N), semMedia: roster.filter(p => !opt.avg(p.id)).length };
}

/* ---------- 4. roda tudo ---------- */
function run(name, opt) {
  A.tune(opt.vs || 1, opt.fs ?? FS0, opt.liga || 0);
  const rows = [];
  for (const w of weeks) { if (w.mp < opt.fromMp) continue;
    for (const g of w.games) {
      const fa = totals(g.h, w.sps), fb = totals(g.a, w.sps);
      const real = {}; let cw = 0, cl = 0; for (const id of CATS) { real[id] = catRes(fa[id], fb[id], id); if (real[id] === 1) cw++; else if (real[id] === 0) cl++ }
      const y = cw > cl ? 1 : cw < cl ? 0 : .5;
      w.sps.forEach((d, di) => {
        // médias e referência de valor (val9) do dia: só o que já tinha acontecido até a véspera
        const avgC = {}; const avg = pid => pid in avgC ? avgC[pid] : (avgC[pid] = opt.mean(pid, d));
        A.S.avg = {}; A.S.fa = []; for (const pid in H.lines) { const s = avgWin(pid, d, 400); if (s) A.S.avg[pid] = { avg: s.avg } }
        A.set(p => p.rep || avg(p.id));
        // 'app' = como o app: o fator de jogos entra inteiro no adversário e, no "seu time", só pra menos. Cada confronto é
        // visto duas vezes, uma com cada time no papel de "seu time". Nas outras variantes as duas linhas saem iguais
        for (const eu of ['h', 'a']) {
        const o = { avg, inj: opt.inj, volta: opt.volta, uso: opt.uso === 'app' ? 'os dois' : opt.uso }, oEu = { ...o, uso: opt.uso === 'app' ? 'menos' : o.uso };
        const a = side(g.h, w, d, eu === 'h' ? oEu : o), b = side(g.a, w, d, eu === 'a' ? oEu : o);
        // parte da semana já jogada, como no projectionFor_ do app: pontos feitos sobre os projetados, ou os dias que já passaram
        const done = a.cur[0] + b.cur[0], tot = a.mean[0] + b.mean[0], jogado = Math.max(tot > 0 ? done / tot : 0, di / w.sps.length);
        const c0 = A.simCompare(a.sim, b.sim, CATS, A.SIM_N), c = opt.semFreio ? c0 : A.freioSemana(c0, jogado);
        // z de cada total real dentro do sorteio (pra medir se a variação do modelo bate com a da vida real)
        const z = {}; for (const [s, f, t] of [[a, fa, 'h'], [b, fb, 'a']]) for (const id of CATS) { const xs = s.sim[id]; let mu = 0; for (const x of xs) mu += x; mu /= xs.length; let v = 0; for (const x of xs) v += (x - mu) ** 2; const sd = Math.sqrt(v / xs.length); let lo = 0; for (const x of xs) if (x < f[id]) lo++;
          z[t + id] = { z: sd ? (f[id] - mu) / sd : 0, pit: lo / xs.length, mu, sd, real: f[id] } }
        rows.push({ expG: a.expG + b.expG, realG: a.realG + b.realG, mp: w.mp, di, left: w.sps.length - di, h: g.h, a: g.a, p: c.pWeek + c.pTie / 2, pTie: c.pTie, y, prob: c.prob, real, z, miss: a.semMedia + b.semMedia, score: [cw, cl] });
        }
      });
    } }
  return rows;
}
const brier = (xs) => xs.reduce((s, [p, y]) => s + (p - y) ** 2, 0) / xs.length;
const logl = (xs) => -xs.reduce((s, [p, y]) => { const q = Math.min(.999, Math.max(.001, p)); return s + y * Math.log(q) + (1 - y) * Math.log(1 - q) }, 0) / xs.length;
function bins(xs, n = 5) { const B = Array.from({ length: n }, () => ({ n: 0, p: 0, y: 0 })); for (const [p, y] of xs) { const b = B[Math.min(n - 1, Math.floor(p * n))]; b.n++; b.p += p; b.y += y } return B.map(b => b.n ? { n: b.n, previsto: +(b.p / b.n).toFixed(3), real: +(b.y / b.n).toFixed(3) } : { n: 0 }) }
// dobra em torno de 50% (o favorito): junta as duas pontas e dobra a amostra por faixa
const fold = xs => xs.map(([p, y]) => p >= .5 ? [p, y] : [1 - p, 1 - y]);
function report(name, rows) {
  const wk = rows.map(r => [r.p, r.y]), ct = rows.flatMap(r => CATS.map(id => [r.prob[id], r.real[id]]));
  const zs = rows.flatMap(r => Object.values(r.z).map(v => v.z)), sdz = Math.sqrt(zs.reduce((s, z) => s + z * z, 0) / zs.length);
  const pit = rows.flatMap(r => Object.values(r.z).map(v => v.pit)), cov80 = pit.filter(p => p >= .1 && p <= .9).length / pit.length;
  return { name, n: rows.length, brierSemana: +brier(wk).toFixed(4), logSemana: +logl(wk).toFixed(4), brierCat: +brier(ct).toFixed(4), logCat: +logl(ct).toFixed(4), sdZ: +sdz.toFixed(2), cobertura80: +cov80.toFixed(3) };
}

// 'app' = as contas que estão no index.html. As outras trocam uma coisa de cada vez, pra ver o que cada escolha vale
const base = { mean: MEAN.mistura, inj: 'proxy', fromMp: 2, uso: 'app', volta: 1 };
const variantes = {
  app: base,
  'sem o freio do começo da semana': { ...base, semFreio: 1 },
  'sem o uso de jogos de cada time': { ...base, uso: null },
  'uso de jogos inteiro nos dois lados': { ...base, uso: 'os dois' },
  'OUT fora até o fim da semana': { ...base, volta: 0 },
  'sem info de lesão': { ...base, inj: 'semlesao', volta: 0 },
  'média: só a temporada': { ...base, mean: MEAN.temporada },
  'média: últimos 15 dias': { ...base, mean: MEAN.d15 },
  'variação de jogo x1.5': { ...base, vs: 1.5 },
  'fator do time 10%': { ...base, fs: .10 },
  'fator do time 20%': { ...base, fs: .20 },
  'fator do time 25%': { ...base, fs: .25 },
  'ruído ligado 0.3': { ...base, liga: .3 },
  'ruído ligado 0.5': { ...base, liga: .5 },
  'contas de antes de tudo (15 dias, 2.7/1.3, 5%, sem freio, sem uso)': { volta: 0, mean: MEAN.d15, inj: 'proxy', fromMp: 2, vs: 1 / 1.3, fs: .05, semFreio: 1 },
};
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
const out = { geradoEm: new Date().toISOString(), semanas: weeks.map(w => w.mp), fora, conferencia: { ok, tot }, resumo: [], detalhe: {} };

for (const [name, opt] of Object.entries(variantes)) {
  const rows = run(name, opt); const r = report(name, rows); out.resumo.push(r); out.detalhe[name] = rows;
  if (name === 'app') {
    const wk = rows.map(r => [r.p, r.y]), ct = rows.flatMap(r => CATS.map(id => [r.prob[id], r.real[id]]));
    out.app = {
      calibSemana: bins(fold(wk), 10).slice(5), calibCat: bins(fold(ct), 10).slice(5),
      porDia: [...new Set(rows.map(r => r.left))].sort((a, b) => b - a).map(left => { const rs = rows.filter(r => r.left === left); const c = rs.flatMap(r => CATS.map(id => [r.prob[id], r.real[id]])); const zs = rs.flatMap(r => Object.values(r.z).map(v => v.z));
        return { diasRestantes: left, n: rs.length, brierSemana: +brier(rs.map(r => [r.p, r.y])).toFixed(3), acertoFavorito: +(rs.filter(r => r.y !== .5 && (r.p > .5) === (r.y === 1)).length / rs.filter(r => r.y !== .5).length).toFixed(3), brierCat: +brier(c).toFixed(3), sdZ: +Math.sqrt(zs.reduce((s, z) => s + z * z, 0) / zs.length).toFixed(2) } }),
      porCategoria: CATS.map(id => { const c = rows.map(r => [r.prob[id], r.real[id]]); const zs = rows.flatMap(r => [r.z['h' + id].z, r.z['a' + id].z]); const mz = zs.reduce((s, z) => s + z, 0) / zs.length;
        const f = fold(c).filter(([p]) => p >= .9);
        return { cat: CN[id], brier: +brier(c).toFixed(3), viesZ: +mz.toFixed(2), sdZ: +Math.sqrt(zs.reduce((s, z) => s + (z - mz) ** 2, 0) / zs.length).toFixed(2), 'n>=90%': f.length, 'acerto>=90%': f.length ? +(f.reduce((s, [, y]) => s + y, 0) / f.length).toFixed(3) : null } }),
      semMedia: +(rows.reduce((s, r) => s + r.miss, 0) / rows.length).toFixed(2),
    };
  }
}
// régua, sem mexer na simulação: as linhas do app com a chance da semana encolhida pra 50% (a por categoria fica igual)
for (const k of [.9, .85, .8]) { const name = `encolhe a semana k=${k}`, rows = out.detalhe.app.map(r => ({ ...r, p: .5 + k * (r.p - .5) })); out.resumo.push(report(name, rows)); out.detalhe[name] = rows; }
// calibração da semana em cada variante: por faixa do favorito, o que ela diz, o que aconteceu e quantas previsões caíram ali
out.calibVariantes = Object.entries(out.detalhe).map(([name, rows]) => ({ name, ...Object.fromEntries(bins(fold(rows.map(r => [r.p, r.y])), 10).slice(5).map((b, i) => [`${50 + i * 10}-${60 + i * 10}%`, b.n ? `${(100 * b.previsto).toFixed(1)} → ${(100 * b.real).toFixed(1)} (${b.n})` : '-'])) }));
// linhas de base pra comparar: sempre 50% e "quem está na frente leva"
{ const rows = out.detalhe.app; out.resumo.push({ name: 'base: sempre 50%', n: rows.length, brierSemana: +brier(rows.map(r => [.5, r.y])).toFixed(4), brierCat: +brier(rows.flatMap(r => CATS.map(id => [.5, r.real[id]]))).toFixed(4) }) }
// jogos que o modelo espera x jogos que os titulares fizeram de verdade no resto da semana
{ const rows = out.detalhe.app; out.jogos = [...new Set(rows.map(r => r.left))].sort((a, b) => b - a).map(left => { const rs = rows.filter(r => r.left === left); const e = rs.reduce((s, r) => s + r.expG, 0), g = rs.reduce((s, r) => s + r.realG, 0); return { diasRestantes: left, esperados: +(e / rs.length / 2).toFixed(1), reais: +(g / rs.length / 2).toFixed(1), 'real/esperado': +(g / e).toFixed(3) } }) }
// segunda-feira (7 dias restantes) e calibração da melhor variante
out.segunda = Object.entries(out.detalhe).map(([k, rows]) => { const rs = rows.filter(r => r.left === 7); return { name: k, brierSemana: +brier(rs.map(r => [r.p, r.y])).toFixed(3), brierCat: +brier(rs.flatMap(r => CATS.map(id => [r.prob[id], r.real[id]]))).toFixed(3) } });
// diferença pareada contra o app, reamostrando confrontos inteiros (os 7 dias de um confronto andam juntos)
function boot(ra, rb, f) { const keys = [...new Set(ra.map(r => r.mp + '-' + r.h))]; const by = (rows) => { const o = {}; for (const r of rows) (o[r.mp + '-' + r.h] = o[r.mp + '-' + r.h] || []).push(r); return o }; const A1 = by(ra), B1 = by(rb); let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const ds = [];
  for (let i = 0; i < 2000; i++) { let sa = 0, sb = 0, n = 0; for (let j = 0; j < keys.length; j++) { const k = keys[Math.floor(rnd() * keys.length)]; for (const r of A1[k]) { sa += f(r); n++ } for (const r of B1[k]) sb += f(r) } ds.push((sb - sa) / n) } ds.sort((a, b) => a - b);
  return { melhoraEm: +(ds.filter(d => d < 0).length / ds.length).toFixed(3), dif: +ds[1000].toFixed(4), ic90: [+ds[100].toFixed(4), +ds[1900].toFixed(4)] } }
const fW = r => (r.p - r.y) ** 2, fC = r => CATS.reduce((s, id) => s + (r.prob[id] - r.real[id]) ** 2, 0) / CATS.length;
out.pareado = Object.keys(out.detalhe).filter(k => k !== 'app').map(k => ({ name: k, semana: JSON.stringify(boot(out.detalhe.app, out.detalhe[k], fW)), categoria: JSON.stringify(boot(out.detalhe.app, out.detalhe[k], fC)) }));
console.table(out.resumo);
console.log('jogos esperados x reais (por time):'); console.table(out.jogos);
console.log('só segunda-feira:'); console.table(out.segunda);
console.log('calibração da semana por variante (favorito: previsto → real (previsões)):'); console.table(out.calibVariantes);
console.log('diferença de Brier contra o app (negativo = a variante erra menos; melhoraEm = em quantas reamostragens ela ganhou):'); console.table(out.pareado.map(r => ({ variante: r.name, semana: r.semana, categoria: r.categoria })));

console.log('\nAPP · calibração da chance da semana (favorito):'); console.table(out.app.calibSemana);
console.log('APP · calibração da chance por categoria (favorito):'); console.table(out.app.calibCat);
console.log('APP · por dias restantes na semana:'); console.table(out.app.porDia);
console.log('APP · por categoria:'); console.table(out.app.porCategoria);
console.log('jogadores sem média por previsão (média):', out.app.semMedia);
avisoFora();
if (fOut) { for (const k in out.detalhe) out.detalhe[k] = out.detalhe[k].map(r => ({ mp: r.mp, left: r.left, h: r.h, a: r.a, p: +r.p.toFixed(3), y: r.y, score: r.score })); fs.writeFileSync(fOut, JSON.stringify(out)); }
