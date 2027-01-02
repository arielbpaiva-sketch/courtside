// Testes das contas do app. Rodar: node --test .github/testes/contas.mjs
// Mudou uma conta de propósito? GRAVAR=1 node --test .github/testes/contas.mjs grava os números novos em esperado.json, e o git diff
// desse arquivo mostra o que mudou e quanto.
process.env.TZ = 'America/Sao_Paulo';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { abre, plano, INDEX } from './app.mjs';
import { dados, espnFalsa, junta, noDia, LIGA, TEMP, FORA } from './espn-falsa.mjs';

const CFG = JSON.stringify({ leagueId: LIGA, season: TEMP, teamId: '1' });
const abreLiga = async (d = dados(), op = {}, mais = {}) => {
  const app = await abre({ fetch: espnFalsa(d, op), ...mais, guardado: { 'cs-cfg': CFG, [`fc-corr-${LIGA}-${TEMP}`]: JSON.stringify(d.hist), ...mais.guardado } });
  await app.anda(15000); return app;   // 15 s: dá tempo de o histórico do GM do ano pegar o dia que falta
};
const app = await abreLiga();   // quinta, 24/12/2026, 15h: a maioria dos testes só lê este

/* ---------- números de hoje: qualquer conta que mude aparece aqui ---------- */
const ESP = new URL('./esperado.json', import.meta.url);
const n4 = v => Math.round(v * 1e4) / 1e4;
function retrato(a) {
  a.js('SIM_C.clear();S.wphR=S.poCache=S.mktCache=null');   // refaz tudo com os dados completos, sem o que ficou guardado do carregamento
  const m = a.js('S.model'), r = { semana: {}, playoff: {}, gm: {}, mvp: {}, trocas: [], livres: [], uso: {} };
  for (const x of m.matchups) { const p = a.js('projectionFor')(m.sides[x.home], m.sides[x.away], m);
    r.semana[`${x.home}x${x.away}`] = { vence: n4(p.pWeek), empata: n4(p.pTie), categorias: Object.fromEntries(Object.entries(p.prob).map(([k, v]) => [k, n4(v)])), total: Object.fromEntries(m.catIds.map(k => [k, n4(p.a.v[k])])) } }
  const po = a.js('playoffSim')(m); for (const t in po.teams) r.playoff[t] = { vai: n4(po.teams[t].p), vitorias: n4(po.teams[t].wins) };
  for (const x of a.js('calcCorridaGM(S.model,corridaFator(S.model),CH.h,S.model.spToday)')) r.gm[x.team] = n4(x.valor);
  for (const x of a.js('calcCorridaMVP(S.model,corridaRegua(),corridaFator(S.model),S.model.spToday)').slice(0, 10)) r.mvp[x.pid] = n4(x.valor ?? x.nota);
  const mk = a.js('marketScan')(m);
  r.trocas = plano(mk.list.filter(x => x.kind === 'tr').slice(0, 8)).map(x => ({ com: x.T, chega: x.get.map(p => p.id), sai: x.give.map(p => p.id), ganho: n4(x.wg), deles: n4(x.gT) }));
  r.livres = plano(mk.list.filter(x => x.kind === 'fa').slice(0, 8)).map(x => ({ chega: x.p.id, sai: x.give[0].id, ganho: n4(x.wg) }));
  for (const t in m.teams) r.uso[t] = n4(a.js('usoDe')(+t));
  return r;
}
const agora = retrato(app);
if (process.env.GRAVAR) fs.writeFileSync(ESP, JSON.stringify(agora, null, 1) + '\n');
const esperado = JSON.parse(fs.readFileSync(ESP, 'utf8'));
function difere(a, b, onde = '') {   // lista "onde: era X, veio Y"; números com folga de 0,0005
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 5e-4 ? [] : [`${onde}: era ${a}, veio ${b}`];
  if (a && b && typeof a === 'object' && typeof b === 'object') return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => difere(a[k], b[k], onde ? onde + ' · ' + k : k));
  return a === b ? [] : [`${onde}: era ${JSON.stringify(a)}, veio ${JSON.stringify(b)}`];
}
for (const [k, nome] of Object.entries({ semana: 'chance da semana dos confrontos', playoff: 'chance de playoff', gm: 'GM do ano', mvp: 'corrida de MVP', trocas: 'trocas sugeridas', livres: 'jogadores livres sugeridos', uso: 'uso de jogos de cada time' }))
  test('números: ' + nome, () => { const d = difere(esperado[k], agora[k]); assert.equal(d.length, 0, `${d.length} número(s) mudaram:\n  ` + d.slice(0, 12).join('\n  ')) });

test('sem sorteio solto: abrir de novo dá os mesmos números', async () => { assert.deepEqual(retrato(await abreLiga()), agora) });

/* ---------- cenários que já deram problema ---------- */
const TELAS = ['home', 'cast', 'liga', 'jog', 'plano', 'ana'];
const abas = a => { const r = {}; for (const v of TELAS) { a.telas.length = 0; a.js(`S.view='${v}';render(S.model)`); r[v] = a.telas.join('\n') } a.js("S.view='home'"); return r };
// texto de uma tela sem as etiquetas
const texto = h => h.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
function telasOk(a, quando) {   // confere o HTML todo, com o que aparece ao passar o mouse
  const t = abas(a);
  for (const v of TELAS) { assert.ok(t[v].length > 500, `${quando}: a aba ${v} veio vazia`); const ruim = t[v].match(/.{0,40}(\bNaN\b|\bundefined\b|\[object |\bInfinity\b).{0,40}/); assert.equal(ruim, null, `${quando}: a aba ${v} mostra "${ruim?.[0]}"`) }
  assert.deepEqual(a.avisos.filter(x => x.nivel === 'erro').map(x => x.txt.slice(0, 300)), [], quando + ': erro no console');
  return t;
}
test('as seis abas desenham sem conta quebrada', () => { const t = telasOk(app, 'quinta'); assert.ok(!/Montando o histórico/.test(t.liga), 'o GM do ano não terminou de montar') });

test('segunda-feira: palavra no lugar da porcentagem, e na terça ela volta', async () => {
  const seg = await abreLiga(noDia(dados(), 70), {}, { agora: '2026-12-28T10:00:00-03:00' }), ter = await abreLiga(noDia(dados(), 71), {}, { agora: '2026-12-29T10:00:00-03:00' });
  const f = a => a.js('semanaCedo(S.model)'); assert.equal(f(seg), true); assert.equal(f(ter), false);
  assert.match(texto(telasOk(seg, 'segunda').home), /equilibrada|favorito/); telasOk(ter, 'terça');
});
test('semana do All-Star tem 14 dias e a tabela segue certa', async () => {
  const a = await abreLiga(noDia(dados(), 119), {}, { agora: '2027-02-15T10:00:00-03:00' }), m = a.js('S.model');
  assert.equal(m.curMp, 18); assert.deepEqual([m.days[0], m.days.at(-1), m.days.length], [119, 132, 14]);
  assert.deepEqual([m.nextDays[0], m.nextDays.at(-1)], [133, 139]); assert.deepEqual(plano(m.po.rounds.map(r => [r.a, r.b])), [[140, 153], [154, 167]]);
  assert.equal(app.js('S.model').futSps[18].length, 14); telasOk(a, 'All-Star');
});
test('depois do prazo de trocas o Mercado não sugere troca', async () => {
  const d = dados(); d.leve.settings.tradeSettings.deadlineDate = Date.parse('2026-12-20T12:00:00Z');
  const a = await abreLiga(d); assert.equal(a.js('trocaOn(S.model)'), false);
  assert.equal(a.js('marketScan(S.model).list.filter(x=>x.kind==="tr").length'), 0); assert.ok(a.js('marketScan(S.model).list.length') > 0, 'os livres continuam'); telasOk(a, 'prazo passou');
});
test('trocas sugeridas: mesmo nível, boas pros dois e sem passar do limite de pivôs', () => {
  const m = app.js('S.model'), l = app.js('marketScan(S.model).list.filter(x=>x.kind==="tr")'); assert.ok(l.length > 0);
  for (const x of l) { assert.ok(app.js('trocaJusta')(x.give, x.get)); assert.ok(x.gT >= .5 * x.wg); assert.equal(app.js('posEstoura')(m, m.teams[m.my].roster, x.give.concat(x.fm?.out || []), x.get.concat(x.fm?.inn || [])), null) }
});
test('ordem das trocas: média harmônica dos dois ganhos, com o corte de metade nos dois modos', async () => {
  const a = await abreLiga();
  const trocas = need => { a.js(`S.mkt.need=new Set(${JSON.stringify(need)});S.mktCache=null`); return a.js('marketScan(S.model).list.filter(x=>x.kind==="tr")') };
  const tam = x => x.give.length + x.get.length, nota = x => 2 * x.wg * x.gT / (x.wg + x.gT) * (1 - .1 * (tam(x) - 2));
  const l = trocas([]);
  assert.ok(l.length > 0); l.forEach((x, i) => { assert.ok(x.gT >= .5 * x.wg); assert.ok(!i || nota(l[i - 1]) >= nota(x), 'fora da ordem na posição ' + i) });
  assert.ok(l.some((x, i) => l.slice(i + 1).some(y => tam(y) === tam(x) && y.wg > x.wg)), 'alguma troca passa na frente de outra do mesmo tamanho em que você ganha mais');
  const com = trocas([17]);   // 17 = bolas de 3
  assert.ok(com.length > 0); for (const x of com) assert.ok(x.gT >= .5 * x.wg);
});
test('limite de contratações: 7 por semana, e pode mais de uma no mesmo dia', async () => {
  // a ESPN manda "1 por dia" (matchupLimitPerScoringPeriod), mas o que vale é a soma da semana
  const abreTime = (time, d, agora) => abreLiga(d, {}, { agora, guardado: { 'cs-cfg': JSON.stringify({ leagueId: LIGA, season: TEMP, teamId: time }) } });
  const usou = (d, time, n) => { d.leve.teams.find(t => t.id === +time).transactionCounter.matchupAcquisitionTotals[d.leve.status.currentMatchupPeriod] = n; return d };
  assert.deepEqual(plano(app.js('acqInfo(S.model)')), { lim: 7, used: 5, left: 2 }); assert.equal(app.js('acqInfo(S.model,1).lim'), 7);
  const a = await abreTime('7', usou(noDia(dados(), 71), '7', 0), '2026-12-29T10:00:00-03:00'), st = a.js('streamPlan(S.model)'), porDia = plano(st.days.map(d => d.mv.length));
  assert.ok(Math.max(...porDia) > 1, 'o streaming sugere mais de um no mesmo dia: ' + porDia); assert.ok(st.moves.length <= 7);
  assert.match(texto(telasOk(a, 'semana cheia').jog), /restam 7 movimentações nesta semana/);
  const u = await abreTime('1', usou(dados(), '1', 7)); assert.equal(u.js('streamPlan(S.model).moves.length'), 0);
  const t = telasOk(u, 'limite usado'); assert.match(texto(t.jog), /Você já usou 7 movimentações nesta semana/); assert.match(texto(t.plano), /limite da semana usado/);
  const um = await abreTime('1', usou(dados(), '1', 6)); assert.equal(um.js('streamPlan(S.model).moves.length'), 1);
});
test('streaming: acha o livre bom pra semana mesmo fora dos 6 de maior valor geral', async () => {
  // sexta 01/01: Ace Bailey é o 7º em valor nas 9 categorias × jogos e é a melhor contratação. Testando só 6, o plano parava em 78%
  const a = await abreLiga(noDia(dados(), 74), {}, { agora: '2027-01-01T10:00:00-03:00' });
  const r = plano(a.js(`(()=>{const m=S.model,st=streamPlan(m),x=st.moves[0];
    const jogos=p=>(m.games.some(g=>g.state==='pre'&&(g.home===p.pro||g.away===p.pro))?1:0)+m.days.filter(d=>d>x.sp&&S.sched[dateForSp(d)]?.has(p.pro)).length;
    const geral=S.fa.filter(p=>!isOutP(p)&&p.avg&&faArrive(p,m)<=x.sp&&jogos(p)>0).sort((a,b)=>(val9(b.avg)+TV0)*jogos(b)-(val9(a.avg)+TV0)*jogos(a));
    return {nome:x.ad.name,dia:x.sp,posto:geral.findIndex(p=>p.id===x.ad.id)+1,ganho:x.to-x.from,fim:st.pj.pWeek}})()`));
  assert.equal(r.dia, 74, 'a primeira troca é hoje'); assert.equal(r.nome, 'Ace Bailey'); assert.ok(r.posto > 6, 'posto em valor geral: ' + r.posto);
  assert.ok(r.ganho > .05 && r.fim > .81, JSON.stringify(r));
});
test('streaming: olhar mais livres não pode piorar o plano', async () => {
  // sexta 01/01, time 4: olhando 100 livres, o plano troca a troca parava em 50%. O que olha os 6 de maior valor geral chega a 61%
  const a = await abreLiga(noDia(dados(), 74), {}, { agora: '2027-01-01T10:00:00-03:00', guardado: { 'cs-cfg': JSON.stringify({ leagueId: LIGA, season: TEMP, teamId: '4' }) } });
  const st = plano(a.js('(()=>{const s=streamPlan(S.model);return {fim:s.pj.pWeek,n:s.moves.length}})()'));
  assert.ok(st.fim > .6 && st.n <= 7, JSON.stringify(st));
});
test('Mercado nesta semana: a melhor contratação aparece mesmo fora dos 12 de maior valor geral', async () => {
  // quinta 31/12, time 4: Fred VanVleet é o 25º em valor nas 9 categorias × jogos e o que mais sobe a chance. Testando só 12, ficava de fora
  const a = await abreLiga(noDia(dados(), 73), {}, { agora: '2026-12-31T10:00:00-03:00', guardado: { 'cs-cfg': JSON.stringify({ leagueId: LIGA, season: TEMP, teamId: '4' }) } });
  const r = plano(a.js(`(()=>{const m=S.model,x=faWeek(m).best[0];
    const jogos=p=>(m.games.some(g=>g.state==='pre'&&(g.home===p.pro||g.away===p.pro))?1:0)+m.days.filter(d=>d>m.spToday&&S.sched[dateForSp(d)]?.has(p.pro)).length;
    const geral=S.fa.filter(p=>!isOutP(p)&&p.avg&&jogos(p)>0).sort((a,b)=>(val9(b.avg)+TV0)*jogos(b)-(val9(a.avg)+TV0)*jogos(a));
    S.mkt.view='week';const tela=mktListHTML(m).includes('data-mkpick="fa||'+x.ad.id+'|');S.mkt.view='season';
    return {nome:x.ad.name,posto:geral.findIndex(p=>p.id===x.ad.id)+1,ganho:x.d,tela}})()`));
  assert.equal(r.nome, 'Fred VanVleet'); assert.ok(r.posto > 12, 'posto em valor geral: ' + r.posto); assert.ok(r.ganho > .11 && r.tela, JSON.stringify(r));
});
test('Mercado, Streaming e Pela chance partem da mesma chance da Home', async () => {
  const base = a => plano(a.js('[projectionFor(mySide(S.model),S.model.home===mySide(S.model)?S.model.away:S.model.home,S.model),faWeek(S.model).base,streamPlan(S.model).base,lineupOpt(S.model).base].map(p=>p.pWeek)'));
  // o histórico chega depois da primeira conta: as três refazem na hora, sem esperar os 5 min do que ficou guardado
  const h = app.js('__h=CH.h'); app.js('CH.h=null'); let sem; try { sem = base(app) } finally { app.js('CH.h=__h') }
  const com = base(app); assert.ok(h); assert.notEqual(sem[0], com[0], 'o histórico muda a conta'); assert.equal(new Set(com).size, 1, 'uma tela ficou com a conta antiga: ' + com);
  for (const time of ['1', '7']) {   // no 7, a conta com menos sorteios dava 17% e a da Home 18%
    const a = time === '1' ? app : await abreLiga(dados(), {}, { guardado: { 'cs-cfg': JSON.stringify({ leagueId: LIGA, season: TEMP, teamId: time }) } });
    a.js('__m=S.model;__H=mySide(__m);__O=__H===__m.home?__m.away:__m.home'); const home = a.js('projectionFor(__H,__O,__m).pWeek');
    assert.equal(a.js('faWeek(__m).base.pWeek'), home, 'Mercado'); assert.equal(a.js('streamPlan(__m).base.pWeek'), home, 'Streaming'); assert.equal(a.js('lineupOpt(__m).base.pWeek'), home, 'Pela chance');
    // o "depois" também: aplicar o plano de streaming no Planejamento dá o número prometido
    a.js('__st=streamPlan(__m);S.planSim=__st.moves.map(x=>({src:"fa",add:x.ad.id,tm:0,drop:x.dr.id,from:x.sp,nm:x.ad.name}));__x=mySides(__m);__y=simSides(__m,__x.s,__x.o)');
    assert.equal(n4(a.js('projectionFor(__y.s,__y.o,__m).pWeek')), n4(a.js('__st.pj.pWeek')), 'streaming aplicado'); a.js('S.planSim=[]');
  }
});
test('"começou em" se refaz quando os livres e o histórico chegam', () => {
  const ini = () => app.js('wphRecon(S.model)[0].p'), nova = () => { app.js('S.wphR=null'); return ini() };
  const certo = nova(); app.js('__fm=S.faMap;__av=S.avg;__ud=usoDe');
  try {
    app.js('S.faMap={};S.wphR=null'); ini(); app.js('S.faMap=__fm'); assert.equal(ini(), certo, 'os livres chegaram');
    app.js('S.avg=Object.fromEntries(Object.entries(__av).slice(0,40));S.wphR=null'); const meia = ini(); app.js('S.avg=__av'); assert.notEqual(meia, certo); assert.equal(ini(), certo, 'as médias chegaram');
    app.js('usoDe=()=>1;S.wphR=null'); const sem = ini(); app.js('usoDe=__ud'); assert.notEqual(sem, certo); assert.equal(ini(), certo, 'o ritmo de jogos chegou');
  } finally { app.js('S.faMap=__fm;S.avg=__av;usoDe=__ud;S.wphR=null') }
});
test('Ao vivo: o gráfico da chance termina no mesmo número do topo', () => {
  const k = app.js('wphKey()'), antes = app.mem.get(k), agora = app.js('Date.now()'), real = app.js('projection(S.model).pWeek');
  try {
    for (const dif of [.004, -.004, .03]) {   // meio ponto pra menos não entra no histórico; 3 pontos = as médias mudaram entre duas buscas
      app.mem.set(k, JSON.stringify([{ t: agora - 7200e3, p: .5 }, { t: agora - 60e3, p: real + dif }])); app.telas.length = 0;
      app.js("S.view='cast';render(S.model)"); const h = app.telas.join('\n'), topo = h.match(/sua chance: (\d+)%/)?.[1];
      assert.ok(topo, 'o topo não mostrou a chance'); assert.equal(h.match(/class="lv">(\d+)%/)?.[1], topo, 'gráfico pequeno');
      assert.equal(app.js("S.pc={wz:1,day:null,t:null};wzChart(wphAll(S.model),[],800)").match(/class="lv">(\d+)%/)?.[1], topo, 'gráfico grande');
      assert.equal(app.js('wphAll(S.model).at(-1).p'), real, 'sem arredondar');
    }
    assert.equal(JSON.parse(app.mem.get(k)).length, 2, 'o último ponto não é guardado');
  } finally { app.js("S.view='home';S.pc=null"); antes == null ? app.mem.delete(k) : app.mem.set(k, antes) }
});
test('Ao vivo: cada evento mostra só o efeito dele na chance, e o gráfico leva o nome de quem mais pesou', () => {
  // um roubo de bola seu e os pontos do rival chegam na mesma atualização; "antes" é a chance do ponto anterior do gráfico
  const k = app.js('wphKey()'), antes = app.mem.get(k), real = app.js('projection(S.model).pWeek'), t = app.js('Date.now()');
  const leva = (dif, evs) => {
    app.mem.set(k, JSON.stringify([{ t: t - 60e3, p: real - dif }])); app.ctx.__e = evs.map(e => ({ t, kind: 'play', ...e }));
    return { nome: app.js('S.feed=__e;S.wphAt=0;wphTag(projection(S.model).pWeek,S.model)'), dp: plano(app.js('S.feed.map(e=>e.dp)')) };
  };
  const meu = { name: 'Meu', side: 'a', txt: '+2 STL', d: { 2: 2 } }, dele = { name: 'Rival', side: 'b', txt: '+9 PTS  +5 REB', d: { 0: 9, 6: 5 } };
  try {
    assert.ok(real > .02 && real < .98, 'a semana já está decidida nos dados do teste');
    for (const ordem of [[meu, dele], [dele, meu]]) {
      const r = leva(-.01, ordem), i = ordem.indexOf(meu);
      assert.ok(r.dp[i] > 0, 'roubo de bola seu não tira chance'); assert.ok(r.dp[1 - i] < 0, 'pontos do rival não dão chance');
      assert.equal(r.nome, 'Rival: +9 PTS +5 REB', 'queda leva o nome do rival'); assert.equal(leva(.002, ordem).nome, 'Meu: +2 STL', 'subida leva o seu');
    }
    assert.equal(leva(-.3, [meu]).nome, 'Ritmo dos jogos', 'queda sem lance do rival'); assert.equal(leva(-.3, []).nome, '', 'sem evento, sem nome');
  } finally { app.js('S.feed=[];S.wphAt=0'); antes == null ? app.mem.delete(k) : app.mem.set(k, antes) }
});
test('5º pivô passa do limite da liga; troca de pivô por pivô não', () => {
  const p = (id, pos, slotId = 12) => ({ id, pos, slotId }), ros = [1, 2, 3, 4].map(i => p(i, 'C')).concat(p(5, 'PG')), m = { posMax: { C: 4 } }, f = app.js('posEstoura');
  assert.deepEqual(plano(f(m, ros, [ros[4]], [p(9, 'C')])), { pos: 'C', n: 5, max: 4 });
  assert.equal(f(m, ros, [ros[0]], [p(9, 'C')]), null);
  assert.equal(f(m, [p(1, 'C', 13), ...ros.slice(1)], [ros[4]], [p(9, 'C')]), null, 'quem está na IR não conta');
});
test('quem está OUT vale menos, mas não some', () => {
  const f = app.js('dispo'), p = (inj, faltas) => ({ id: -1, inj, faltas });
  assert.equal(f(p('ACTIVE')), 1); assert.equal(f(p('INJURY_RESERVE')), .3);
  const v = [1, 2, 3, 4, 5].map(n => f(p('OUT', n))); assert.ok(v.every(x => x > .3 && x < 1)); assert.ok(v[0] > v[1] && v[1] > v[2], 'quanto mais faltou, menos vale');
});
test('correção da ESPN aparece com o nome certo e não vira lance', () => {
  const z = { min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tpm: 0, to: 0, fgm: 0, fga: 0, ftm: 0, fta: 0 }, a = { ...z, pts: 20, reb: 8 };
  assert.deepEqual(plano(app.js('statDiff')(a, { ...a, reb: 9 })), ['+1 REB']);
  const c = plano(app.js('statDiff')(a, { ...a, reb: 7 })); assert.equal(c[0], 'Correção da ESPN:'); assert.equal(c[1], '−1 REB');
  const m = { sp: 66, spToday: 66, mode: 'cat', sel: {} }, foto = s => ({ at: 0, sp: 66, mid: 'x', p: { '1:7:Fulano': { name: 'Fulano', team: 1, side: 'a', stats: s } } });
  assert.ok(app.js('lanceList')(foto(a), foto({ ...a, pts: 23, tpm: 1, fgm: 1, fga: 1 }), m).length > 0); assert.equal(app.js('lanceList')(foto(a), foto({ ...a, pts: 18 }), m).length, 0);
});
test('jogo adiado não conta como jogo', async () => {
  const d = noDia(dados(), 67), a = await abreLiga(d, { jogo: () => ({ state: 'post', name: 'STATUS_POSTPONED', shortDetail: 'Postponed' }) }, { agora: '2026-12-25T18:00:00-03:00' });
  assert.equal(a.js('[...S.model.home.players,...S.model.away.players].filter(p=>p.state==="in"||p.state==="pre"||p.state==="post").length'), 0); telasOk(a, 'tudo adiado');
});
test('no intervalo aparece Intervalo no lugar do relógio parado', async () => {
  const jogo = name => ({ jogo: () => ({ state: 'in', name, shortDetail: 'Halftime' }) }), em = { agora: '2026-12-25T18:00:00-03:00' }, ver = a => [...new Set(plano(a.js('S.model.games.map(g=>g.detail)')))];
  const a = await abreLiga(noDia(dados(), 67), jogo('STATUS_HALFTIME'), em); assert.deepEqual(ver(a), ['Intervalo']); assert.match(texto(telasOk(a, 'intervalo').cast), /Intervalo/);
  assert.match(ver(await abreLiga(noDia(dados(), 67), jogo('STATUS_IN_PROGRESS'), em))[0], /^Q\d /);
});
test('placar da NBA fora do ar: usa a tabela da temporada', async () => {
  const a = await abreLiga(noDia(dados(), 67), { placar: () => null }, { agora: '2026-12-25T18:00:00-03:00' });
  assert.equal(a.js('S.model.games.length'), 5); assert.ok(a.js('[...S.model.home.players,...S.model.away.players].filter(p=>p.state==="in"||p.state==="pre").length') > 0); telasOk(a, 'sem placar');
  assert.ok(a.avisos.some(x => /placar da NBA/.test(x.txt)), 'a falha fica registrada no console');
});

/* ---------- busca na ESPN ---------- */
const SITE = { leagueId: LIGA, season: TEMP, teamId: '1' };
const modelo = L => { app.ctx.__L = L; const s = app.js('S.mid'); try { return plano(app.js('normalize(__L,null,66,S.cfg)')) } finally { app.ctx.__s = s; app.js('S.mid=__s') } };
test('pedido leve e pedido completo dão o mesmo resultado', async () => {
  const L = await app.js('webLeague')(SITE); assert.deepEqual(modelo(L), modelo(junta(dados())));
});
const falha = async muda => { const op = { muda }, a = await abreLiga(dados(), op); return { a, op } };
test('elenco não veio: cai no pedido completo e o app abre', async () => {
  const { a, op } = await falha(u => { const v = u.searchParams.getAll('view'); return v.length === 1 && v[0] === 'mMatchup' ? { status: 500 } : null });
  assert.ok(op.log.some(x => /mMatchup&view=mMatchupScore|mSettings&view=mMatchup&/.test(x)), 'pediu o completo'); assert.deepEqual(plano(a.js('S.model.home.players.length')), plano(app.js('S.model.home.players.length')));
});
test('médias, livres e movimentações fora do ar: o app abre e registra o motivo', async () => {
  const { a } = await falha(u => /kona_player_info|mTransactions2/.test(u.search) ? { status: 500 } : null);
  assert.ok(a.js('!!S.model')); telasOk(a, 'sem médias');
  for (const n of ['médias dos jogadores', 'jogadores livres', 'movimentações']) assert.ok(a.avisos.some(x => x.nivel === 'aviso' && x.txt.includes(n)), 'faltou registrar: ' + n);
});
test('atualização comum pede só o leve (28 KB no lugar de 200)', async () => {
  const op = {}, a = await abreLiga(dados(), op); op.log.length = 0; await a.anda(61000);
  const liga = op.log.filter(x => /\/leagues\//.test(x) && /mTeam/.test(x)); assert.equal(liga.length, 1); assert.ok(!/mRoster|view=mMatchup(&|$)/.test(liga[0]));
});
test('teste e oficial guardam os dados do aparelho separados', async () => {
  const mem = { 'fc-theme': 'dark', 'cs-cfg': CFG }, a = await abre({ url: 'https://site.test/courtside/staging/', fetch: espnFalsa(dados()), guardado: mem });
  assert.equal(a.js('LS').getItem('fc-theme'), 'dark'); a.js('LS').setItem('fc-theme', 'light');
  assert.equal(a.mem.get('fc-theme'), 'dark'); assert.equal(a.mem.get('stg-fc-theme'), 'light'); assert.ok(!app.js('LS').keys().some(k => k.startsWith('stg-')));
});

test('contador de uso: só a aba, sem liga nem time, e respeita quem desligou', async () => {
  const liga = async (url, prefs) => { const a = await abre({ url, fetch: espnFalsa(dados()), guardado: { 'cs-cfg': CFG, ...prefs } });   // o init já rodou: liga o contador e refaz os passos
    a.js("CONTA.cod='';__foi=[];Image=class{set src(v){__foi.push([v,this.referrerPolicy])}}"); await a.anda(15000); assert.equal(a.js('__foi.filter(x=>/goatcounter/.test(x[0])).length'), 0, 'sem conta não envia nada');
    a.js("CONTA.cod='xx';CONTA.foi.clear();conta('/abriu','Abriu o app');for(const v of ['home','jog','home']){S.view=v;render(S.model)}"); return plano(a.js('__foi.filter(x=>/goatcounter/.test(x[0]))')) };
  const foi = await liga('https://site.test/courtside/?liga=' + LIGA, {}), p = foi.map(x => new URL(x[0]));
  assert.deepEqual(p.map(u => u.searchParams.get('p')), ['/abriu', '/aba/home', '/aba/jog']); assert.deepEqual(p.map(u => u.searchParams.get('t')), ['Abriu o app', 'Home', 'Mercado']); assert.ok(p.every(u => u.origin + u.pathname === 'https://xx.goatcounter.com/count'));
  for (const [u, ref] of foi) { assert.equal(ref, 'no-referrer'); assert.deepEqual([...new URL(u).searchParams.keys()], ['p', 't', 'rnd']); assert.ok(!u.includes(LIGA)) }
  assert.equal(new URL((await liga('https://site.test/courtside/staging/', {}))[0][0]).searchParams.get('p'), '/teste/abriu');
  assert.deepEqual(await liga('https://site.test/courtside/', { 'fc-prefs': '{"conta":0}' }), []); assert.deepEqual(await liga('http://localhost/?web=1', {}), []);
});

/* ---------- busca (lupa): qualquer jogador da NBA ---------- */
// campo de busca e lista de mentira, pra digitar e ler o que foi desenhado
const busca = a => { a.js(`__in={value:'',focus(){},blur(){}};__ls={innerHTML:''};{const q=document.querySelector;document.querySelector=s=>s==='#fIn'?__in:s==='#fList'?__ls:q(s)}`);
  return { abre: () => a.js('findOpen()'), digita: q => a.js(`__in.value=${JSON.stringify(q)};FIND.sel=0;findPaint()`), lista: () => plano(a.js('FIND.list.map(x=>x.id)')), html: () => a.js('__ls.innerHTML') } };
test('busca: acha quem não está em elenco nem entre os livres, com time, posição e Livre', async () => {
  const op = {}, a = await abreLiga(dados(), op), b = busca(a);
  b.abre(); await a.anda(0); b.digita('forafora');
  assert.deepEqual(b.lista(), [900001, 900003], 'sobrenome empata com nome, e o mais escalado vem antes'); assert.match(texto(b.html()), /Zé Forafora\s+LAL · PG\s+Livre/);
  b.digita('semtime'); assert.match(texto(b.html()), /Tuca Semtime\s+C\s+Livre/);
  assert.equal(a.js('S.fa.some(p=>p.id===900001)'), false, 'os dados do Mercado não mudam');
  a.js('findClose()'); b.abre(); await a.anda(0);
  assert.equal(op.log.filter(x => /players_wl/.test(x)).length, 1, 'um pedido só: a lista fica guardada');
  const g = await abreLiga(dados(), op, { guardado: { [`fc-nomes-${TEMP}`]: a.mem.get(`fc-nomes-${TEMP}`) } }), bg = busca(g); op.log.length = 0;
  bg.abre(); bg.digita('forafora'); assert.deepEqual(bg.lista(), [900001, 900003], 'vale a guardada, sem esperar'); await g.anda(0); assert.ok(!op.log.some(x => /players_wl/.test(x)));
});
test('busca aberta antes dos dados chegarem se refaz, com o texto e a seleção', async () => {
  let solta; const trava = new Promise(r => { solta = r }), falsa = espnFalsa(dados());
  const a = await abreLiga(dados(), {}, { fetch: async (u, o) => { if (/players_wl/.test(String(u))) await trava; return falsa(u, o) } }), b = busca(a);
  b.abre(); b.digita('j'); const antes = b.lista();
  // marca o mais escalado abaixo do topo: ele continua entre os 8 quando os outros nomes chegam
  const i = a.js('FIND.list.map((x,i)=>[i>0&&!x.cmd?S.avg[x.id]?.own??-1:-1,i]).sort((a,b)=>b[0]-a[0])[0][1]'); assert.ok(i > 0); a.js(`FIND.sel=${i};findPaint()`); const marcado = antes[i];
  assert.ok(!antes.includes(900001)); solta(); await a.anda(0);
  assert.equal(a.js('FIND.pool.some(p=>p.id===900001)'), true); assert.equal(a.js('__in.value'), 'j'); assert.ok(b.lista().includes(marcado)); assert.equal(a.js('FIND.list[FIND.sel].id'), marcado, 'a seleção continua no mesmo jogador');
  b.digita('forafora'); a.js("S.nomes.m={};FIND.pool=findPool();findPaint()"); assert.deepEqual(b.lista(), []);
  a.js('S.nomes.at=0;S.nomes.try=0;loadNomes()'); await a.anda(0); assert.deepEqual(b.lista(), [900001, 900003], 'redesenhou sozinha'); assert.match(texto(b.html()), /Forafora/);
});
test('busca: quem está no elenco e na lista de nomes aparece uma vez só', async () => {
  const a = await abreLiga(), b = busca(a); b.abre(); await a.anda(0);
  const p = plano(a.js('S.model.teams[1].roster[0]')); b.digita(p.name);
  assert.equal(b.lista().filter(id => id === p.id).length, 1); assert.equal(a.js('FIND.pool.length'), a.js('new Set(FIND.pool.map(x=>x.id)).size'));
  assert.match(b.html(), /<em class="me">Seu<\/em>/);
});
test('ficha de quem só está na lista: busca os números na hora, e sem resposta mostra um aviso decente', async () => {
  const stats = { id: `00${TEMP}`, averageStats: { 0: 7, 6: 3 }, stats: { 42: 4 } };
  const resp = u => u.searchParams.get('view') === 'kona_player_info' ? { players: [{ id: 900001, status: 'WAIVERS', player: { id: 900001, fullName: 'Zé Forafora', proTeamId: 13, defaultPositionId: 1, stats: [stats] } }] } : null;
  for (const [muda, esperado] of [[resp, /Na waiver/], [u => /kona_player_info/.test(u.search) ? { status: 500 } : null, /Não consegui buscar os números/]]) {
    const a = await abreLiga(dados(), {}), b = busca(a); b.abre(); await a.anda(0); a.js('findClose()');
    a.ctx.__f = espnFalsa(dados(), { muda }); a.js('fetch=__f'); a.telas.length = 0; a.js('openPlayer(900001)'); await a.anda(0);
    const t = texto(a.telas.join('\n')); assert.match(t, /Zé Forafora/); assert.match(a.telas.at(-1) + a.telas.join(''), esperado);
    assert.deepEqual(a.avisos.filter(x => x.nivel === 'erro'), []); assert.equal(t.match(/\bNaN\b|\bundefined\b/), null);
  }
});

const respUm = (u, inj = 'ACTIVE') => u.searchParams.get('view') === 'kona_player_info' ? { players: [{ id: 900001, status: 'FREEAGENT', player: { id: 900001, fullName: 'Zé Forafora', proTeamId: 13, defaultPositionId: 1, injuryStatus: inj, stats: [{ id: `00${TEMP}`, averageStats: { 0: 7, 3: 2, 6: 3 }, stats: { 42: 4 } }] } }] } : null;
// a ESPN de mentira responde os números do Zé só quando o pedido é só dele
const comZe = (inj, log) => { const base = espnFalsa(dados()), ze = espnFalsa(dados(), { muda: u => respUm(u, inj) });
  return (u, o) => { const ids = JSON.parse(o?.headers?.['x-fantasy-filter'] || '{}').players?.filterIds?.value; log?.push(String(u) + ' ' + (ids || '')); return ids?.includes(900001) ? ze(u, o) : base(u, o) } };
test('De olho: quem está fora das listas continua na Home depois de recarregar, sem aviso falso', async () => {
  const log = [], mem = { 'fc-watch': '[900001]', 'fc-watch-st': JSON.stringify({ inj: { 900001: 'OUT' }, hot: {} }) };
  const a = await abreLiga(dados(), {}, { fetch: comZe('ACTIVE', log), guardado: mem });
  const h = a.js('watchHTML(S.model)'), t = texto(h); assert.match(t, /Zé Forafora/); assert.match(t, /LAL · PG/); assert.match(t, /7[.,]0 PTS/); assert.match(h, /<em class="fa">Livre<\/em>/);
  assert.equal(log.filter(x => /players_wl/.test(x)).length, 1); assert.equal(log.filter(x => / 900001$/.test(x)).length, 1);
  assert.equal(JSON.parse(a.mem.get('fc-watch-st')).inj[900001], 'ACTIVE');
  // outra abertura em que os números chegam depois da primeira conferida: o que mudou com o app fechado não avisa
  const estado = inj => a.js(`S.um={};S.umSt={};delete AQ.um900001;memSet('fc-watch-st',JSON.stringify({inj:{900001:'${inj}'},hot:{}}))`);
  a.js('__n=[];notify=t=>__n.push(t)'); estado('OUT'); a.js('watchAlerts(S.model);loadWatch()'); await a.anda(0);
  assert.deepEqual(plano(a.js('__n')), []);
  a.js("memSet('fc-watch-st',JSON.stringify({inj:{900001:'OUT'},hot:{}}));watchAlerts(S.model)");
  assert.deepEqual(plano(a.js('__n')), ['Zé Forafora voltou'], 'com o app aberto, avisa');
  const semNada = []; await abreLiga(dados(), {}, { fetch: comZe('ACTIVE', semNada) });
  assert.ok(!semNada.some(x => /players_wl/.test(x)), 'sem ninguém De olho, não pede a NBA inteira');
  a.js('S.umSt={};S.um={}'); assert.match(texto(a.js('watchHTML(S.model)')), /Zé Forafora/); assert.ok(!/<em/.test(a.js('watchHTML(S.model)')), 'sem os números, não diz que está livre');
});
test('comparar: oferece a NBA inteira e mostra os números de quem está fora das listas', async () => {
  const a = await abreLiga(dados(), {}, { fetch: comZe() }); a.js('loadNomes()'); await a.anda(0);
  assert.equal(a.js("playerIndex().get('Zé Forafora')"), 900001);
  assert.deepEqual(plano(a.js("cmpNomes('forafora')")), ['Zé Forafora', 'Forafora Silva']); assert.ok(a.js("cmpNomes('a').length") <= 20);
  assert.ok(!a.js("cmpNomes('').includes('Zé Forafora')"), 'sem digitar, só quem o app já carregou');
  const eu = a.js('S.model.teams[1].roster[0].id'); a.telas.length = 0; a.js(`openPlayer(${eu},900001)`);
  assert.match(texto(a.telas.join('\n')), /Buscando os números de Zé Forafora na ESPN…/); a.telas.length = 0; await a.anda(0);
  const t = texto(a.telas.join('\n')); assert.match(t, /Lado a lado/); assert.match(t, /7\.0/); assert.ok(!/Buscando os números de/.test(t));
  assert.equal(t.match(/\bNaN\b|\bundefined\b/), null); assert.deepEqual(a.avisos.filter(x => x.nivel === 'erro'), []);
});

/* ---------- notícias da ficha ---------- */
test('notícias: manchete em português montada no app, e null no que ela não reconhece', () => {
  const h = app.js('ptHead');
  for (const [en, pt] of [
    ["Wembanyama (left ankle sprain) is questionable for Tuesday's game against the Grizzlies.", 'Wembanyama (entorse no tornozelo esquerdo) é dúvida para o jogo de terça contra o Grizzlies.'],
    ["Davis (back) isn't listed on the injury report for Sunday's game at Cleveland.", 'Davis (costas) não aparece na lista de lesionados do jogo de domingo contra o Cavaliers.'],
    ["Haliburton (hamstring) will be re-evaluated in approximately three weeks, Tony East of Forbes.com reports.", 'Haliburton (posterior da coxa) será reavaliado em cerca de três semanas, segundo Tony East (Forbes.com).'],
    ["Johnson will be re-evaluated in approximately 10-14 days due to a sprained left ankle, Kevin Chouinard of the Hawks' official site reports.", 'Johnson será reavaliado em cerca de 10 a 14 dias por causa de entorse no tornozelo esquerdo, segundo Kevin Chouinard (site oficial do Hawks).'],
    ["Avdija logged 16 points (5-17 FG, 2-9 3Pt, 4-7 FT), 12 rebounds and one steal over 40 minutes during Saturday's 119-108 overtime win over the Hornets.", 'Avdija teve 16 pontos, 12 rebotes e 1 roubo de bola em 40 minutos na vitória de sábado sobre o Hornets por 119 a 108 na prorrogação.'],
    ["Castle ended Wednesday's 94-90 loss to Brooklyn with 14 points (4-10 FG), one rebound and two blocks across 33 minutes.", 'Castle teve 14 pontos, 1 rebote e 2 tocos em 33 minutos na derrota de quarta para o Nets por 94 a 90.'],
    ["Curry hyperextended his right knee during Sunday's game against the Timberwolves and is out for Monday's game against the Suns, Anthony Slater of ESPN.com reports.", null],
    ["Smith (spleen) is out for Sunday's game against the Heat.", null], ["Smith (knee) is out for Sunday's game against Real Madrid.", null]]) assert.equal(h(en), pt, en);
});
test('notícias: matéria longa não derruba a tradução, e tradutor fora do ar deixa a manchete em português', async () => {
  const curta = { id: 901, r: true, h: "Smith (knee) is out for Sunday's game against the Heat.", s: 'Smith struggled from downtown. He has a season-high seven turnovers.', t: Date.now() };
  const longa = { id: 902, r: false, h: 'Risers and fallers this week', s: 'The veteran guard is on the shelf again. '.repeat(300), t: Date.now() };
  let modo = 'ok'; const idas = [];
  const a = await abreLiga(dados(), {}, { fetch: (u, o) => { u = String(u); if (!u.startsWith('https://translate.googleapis.com/')) return espnFalsa(dados())(u, o);
    if (modo === 'fora') return Promise.reject(new TypeError('Failed to fetch'));
    const q = new URL(u).searchParams.get('q'); idas.push(q); const junta1 = modo === 'embaralha' && q.includes('###') ? q.replaceAll('###', '') : q;
    return Promise.resolve({ ok: true, status: 200, json: async () => [[[junta1]]] }) } });
  const traduz = async itens => { a.ctx.__i = itens; a.js('__f=0;trNewsAll(__i).then(()=>{__f=1})'); await a.anda(0); assert.equal(a.js('__f'), 1); return a.js('newsBlockHTML(__i,true)') };
  let t = await traduz([curta, longa]); assert.equal(idas.length, 1); assert.ok(idas[0].length < 2500, 'pedido de ' + idas[0].length); assert.ok(!/tradutor não respondeu/.test(t));
  assert.ok(!/downtown|on the shelf/.test(idas[0]), 'gíria trocada antes de ir'); assert.match(t, /recorde da temporada/); assert.ok(!/ZQ/.test(t));
  a.js('TR={}'); modo = 'embaralha'; t = await traduz([curta, { ...longa, h: longa.h }]); assert.ok(a.js('TR[901]'), 'resposta embaralhada: tenta uma por uma'); assert.equal(a.js('trWait'), 0, 'e não trava os outros jogadores');
  a.js('TR={}'); modo = 'fora'; t = await traduz([curta]); assert.match(t, /Smith \(joelho\) está fora do jogo de domingo contra o Heat\./); assert.match(t, /só a manchete/); assert.ok(!/struggled/.test(t));
});

test('Mercado: abaixo de 1200 px, 10 livres e 10 trocas em páginas de 5, e filtro novo volta pra página 1', () => {
  const lista = muda => app.js(`${muda || ''};mktListHTML(S.model)`), livres = h => [...h.matchAll(/data-mkpick="fa\|\|(\d+)\|/g)].map(x => +x[1]);
  const paginas = h => h.split('<div class="mk-pager">')[0].split('<div class="mk-pg"').slice(1), trocas = h => h.split('data-mkpick="tr|').length - 1;
  const top = plano(app.js('marketScan(S.model).list.filter(x=>x.kind==="fa"&&x.wg>.001).slice(0,10).map(x=>x.p.id)'));
  assert.equal(top.length, 10, 'os dados de teste têm de dar 10 livres');
  let h = lista(), [p1, p2] = paginas(h);
  assert.equal(paginas(h).length, 2); assert.ok(!p1.startsWith(' hidden')); assert.ok(p2.startsWith(' hidden'));
  assert.deepEqual(livres(p1).sort(), top.slice(0, 5).sort()); assert.deepEqual(livres(p2).sort(), top.slice(5).sort());
  assert.equal(trocas(h), 10); assert.match(h, /Livres <small>10<\/small>/); assert.match(h, /aria-label="De outros times 10"/); assert.match(h, /Todos <small>20<\/small>/);
  [p1, p2] = paginas(lista('S.mkt.pg=1')); assert.ok(p1.startsWith(' hidden')); assert.ok(!p2.startsWith(' hidden'), 'redesenhar mantém a página');
  [p1] = paginas(lista("S.mkt.f='fa'")); assert.equal(app.js('S.mkt.pg'), 0); assert.ok(!p1.startsWith(' hidden'));
  app.js("S.mkt.f='all';S.mkt.pg=0;S.mkt.pgDe=''");
  // as trocas têm as suas duas páginas, com a página guardada à parte
  const dasTrocas = muda => paginas(lista(muda).split('<div class="mk-col">')[2]);
  let [t1, t2] = dasTrocas(); assert.equal(trocas(t1), 5); assert.equal(trocas(t2), 5); assert.ok(!t1.startsWith(' hidden')); assert.ok(t2.startsWith(' hidden'));
  assert.match(lista(), /aria-label="Páginas das trocas"/);
  [t1, t2] = dasTrocas('S.mkt.pgT=1'); assert.ok(t1.startsWith(' hidden')); assert.ok(!t2.startsWith(' hidden'), 'redesenhar mantém a página das trocas'); assert.equal(app.js('S.mkt.pg'), 0, 'a dos livres não anda junto');
  lista("S.mkt.f='tr'"); assert.equal(app.js('S.mkt.pgT'), 0, 'filtro novo volta pra página 1');
  app.js("S.mkt.f='all';S.mkt.pgT=0;S.mkt.pgDe=''");
});

test('Mercado: no computador os 10 livres vêm numa lista só, sem seletor de página; no ultrawide vêm em duas metades', () => {
  const lista = muda => app.js(`${muda || ''};mktListHTML(S.model)`), livres = h => [...h.matchAll(/data-mkpick="fa\|\|(\d+)\|/g)].map(x => +x[1]);
  const top = plano(app.js('marketScan(S.model).list.filter(x=>x.kind==="fa"&&x.wg>.001).slice(0,10).map(x=>x.p.id)'));
  for (const f of ['all', 'fa']) {
    const h = lista(`DESK.matches=true;S.mkt.f='${f}'`);
    assert.ok(!h.includes('mk-pager') && !h.includes('class="mk-pg"'), 'sem páginas no computador');
    assert.deepEqual(livres(h).sort(), [...top].sort());
    assert.equal(h.split('data-mkpick="tr|').length - 1, f === 'all' ? 10 : 0, 'as 10 trocas de uma vez');
    const quem = [...h.matchAll(/<div class="mk-grp"[^>]*>Solte <b data-pid="(\d+)"/g)].map(x => x[1]);
    assert.ok(quem.length); assert.equal(new Set(quem).size, quem.length, 'cada "Solte" aparece uma vez');
  }
  const trocas = h => [...h.matchAll(/data-mkpick="(tr\|[^"]+)"/g)].map(x => x[1]), pc = trocas(lista("S.mkt.f='all'")), u = lista('ULTRA.matches=true');
  assert.equal(u.split('class="mk-pg"').length - 1, 2);
  // numa coluna só (.l1), o "Solte" repetido na segunda metade some: sobra um por jogador, e quem repete tem a mesma ordem
  const soltes = [...u.matchAll(/<div class="mk-grp( mk-rep)?" style="--o:(\d+)">Solte <b data-pid="(\d+)"/g)].map(x => ({ rep: !!x[1], o: x[2], id: x[3] })), um = soltes.filter(x => !x.rep);
  assert.ok(um.length); assert.equal(new Set(um.map(x => x.id)).size, um.length); assert.equal(new Set(um.map(x => x.o)).size, um.length);
  for (const x of soltes) assert.equal(x.o, um.find(y => y.id === x.id)?.o);
  // no ultrawide as trocas vêm em duas metades de 5, na mesma ordem da lista: a primeira com as 5 de cima
  assert.deepEqual(u.split('<div class="mk-half">').slice(1).map(trocas), [pc.slice(0, 5), pc.slice(5)]);
  app.js("DESK.matches=ULTRA.matches=false;S.mkt.f='all';S.mkt.pg=0;S.mkt.pgDe=''");
});

test('Mercado, Nesta semana: a tabela por categoria só vem no ultrawide, com os livres na ordem da lista', () => {
  const html = u => app.js(`DESK.matches=true;ULTRA.matches=${u};S.mkt.view='week';mktListHTML(S.model)`);
  // garante livres na lista: os de teste podem não melhorar a semana
  app.js("{const w=faWeek(S.model);w.best.slice(0,7).forEach((x,i)=>{x.d=.05-i*.005})}");
  const pc = html(false), u = html(true), ids = (h, re) => [...h.matchAll(re)].map(x => x[1]);
  assert.ok(!pc.includes('mk-wc'), 'sem a tabela no computador comum');
  const tab = u.slice(u.indexOf('<table class="mk-wc">'), u.indexOf('</table>')), col = ids(tab, /<th data-pid="(\d+)"/g);
  assert.ok(col.length >= 7); assert.deepEqual([...col].sort(), ids(u, /data-mkpick="fa\|\|(\d+)\|/g).sort());
  assert.deepEqual(ids(tab, /<td class="hj">(\d+)%/g).map(Number), plano(app.js('CAT_ORDER.filter(id=>S.model.catIds.includes(id)).map(id=>Math.round(faWeek(S.model).base.prob[id]*100))')));
  app.js("DESK.matches=ULTRA.matches=false;S.mkt.view='season';S.mkt.pg=0;S.mkt.pgDe='';S.faWk=null");
});

test('Mercado, Próxima semana: parte da prévia do Planejamento, e o ganho é o de simular a troca lá', () => {
  app.js('__m=S.model;__sets=__m.nextDays.map(d=>[dateForSp(d),S.sched[dateForSp(d)]]);S.planN={};S.planSimN=[];S.faNx=null');
  // sem o calendário: avisa que está carregando e não quebra
  app.js('__m.nextDays.forEach(d=>delete S.sched[dateForSp(d)]);__lsd=loadSchedDates;loadSchedDates=()=>{};S.mkt.view="next"');
  assert.ok(app.js('mktListHTML(__m)').includes('Carregando o calendário da próxima semana'));
  app.js('loadSchedDates=__lsd;__pros=Object.keys(S.proG);__m.nextDays.forEach((d,i)=>S.sched[dateForSp(d)]=new Set(__pros.filter(p=>S.proG[p].has(d))))');
  const r = plano(app.js('(()=>{const f=faNext(__m);return {base:f.base.pWeek,opp:f.opp.id,n:f.best.length,top:f.best.slice(0,3).map(x=>({ad:x.ad.id,dr:x.dr.id,arr:x.ad.arr,nm:x.ad.name,g:x.ad.games,d:x.d}))}})()'));
  assert.equal(r.opp, app.js('__m.next[__m.my]')); assert.ok(r.n > 0);
  assert.equal(n4(r.base), n4(app.js('planNext(__m).pj.pWeek')), 'a mesma chance do Planejamento');
  for (const x of r.top) {
    assert.ok(x.arr >= app.js('__m.nextDays[0]') && x.g > 0 && x.g <= 7);
    app.js(`S.planSimN=[{src:'fa',add:${x.ad},tm:0,drop:${x.dr},from:${x.arr},nm:''}]`);
    if (x.arr === app.js('__m.nextDays[0]')) assert.equal(n4(app.js('planNext(__m).pj.pWeek')), n4(r.base + x.d), 'ganho de ' + x.nm);
    app.js('S.planSimN=[]');
  }
  const h = app.js('mktListHTML(__m)'); assert.ok(h.includes('data-v="next" aria-pressed="true"')); assert.ok(!/NaN|undefined/.test(h)); assert.ok(!h.includes('Vence domingo'));
  const u = app.js('ULTRA.matches=true;S.faNx.res.best[0].d=.05;mktListHTML(__m)'); app.js('ULTRA.matches=false'); assert.ok(u.includes('mk-wc') && u.includes('muda a sua chance na próxima semana') && !u.includes('${'));
  // sem próximo adversário (última semana): o botão some e a tela volta pra Contra a liga
  app.js('__nx=__m.next;__m.next={}'); const f = app.js('mktListHTML(__m)'); app.js('__m.next=__nx');
  assert.ok(!f.includes('data-v="next"')); assert.ok(f.includes('data-v="season" aria-pressed="true"'));
  app.js("__sets.forEach(([k,v])=>{if(v)S.sched[k]=v;else delete S.sched[k]});S.mkt.view='season';S.mkt.pg=0;S.mkt.pgDe='';S.faNx=null");
});

test('Análise: a chance da próxima semana é a mesma do Planejamento nos três lugares', async () => {
  const a = await abreLiga(); a.js('__m=S.model;__d=__m.nextDays.map(dateForSp);S.planN={};S.planSimN=[]');
  const mp = a.js('__m.curMp+1'), opp = a.js('__m.next[__m.my]');
  const le = () => { a.js("S.anaOpp='next';__po=playoffSim(__m)"); const falta = a.js('anaLeftHTML(__m,__po)'), vs = a.js('anaVsHTML(__m,__po)'), adv = a.js('anaOppHTML(__m,__po)');
    const linha = vs.split('<div class="avt"').find(x => x.startsWith(` data-tid="${opp}"`)), sem = linha.match(/<span>((?:<b>Agora<\/b>|S\d+)(?:, S\d+)*)<\/span>/)[1].split(', ');
    return { falta: falta.split('<button').find(x => x.includes(`data-ifk="${mp}"`)).match(/<b>([^<]+)<\/b>/)[1],
      vs: [...linha.slice(linha.indexOf('apcs')).matchAll(/<span class="(?:apc|dimt)[^>]*>([^<]+)</g)].map(x => x[1])[sem.indexOf('S' + mp)], adv: adv.match(/<div class="aop">.*?<b[^>]*>([^<]+)</)?.[1] } };
  // calendário a caminho: fica em branco, sem mostrar antes o número da temporada, e não pede de novo a cada desenho
  a.js('__n=0;__lsd=loadSchedDates;loadSchedDates=()=>{__n++};__d.forEach(d=>delete S.sched[d]);S.anaNxAt=0');
  assert.deepEqual(le(), { falta: '–', vs: '–', adv: undefined }); assert.equal(a.js('__n'), 1);
  a.js('loadSchedDates=__lsd;__m.nextDays.forEach((d,i)=>S.sched[__d[i]]=new Set(Object.keys(S.proG).filter(p=>S.proG[p].has(d))))');
  const confere = () => { const p = Math.round(a.js('planNext(__m).pj.pWeek') * 100) + '%'; assert.deepEqual(le(), { falta: p, vs: p, adv: p }); return p };
  const p0 = confere(), pT = Math.round(a.js('__po.dec.find(d=>d.mp===__m.curMp+1).pWin') * 100) + '%';
  assert.notEqual(p0, pT, 'nos dados do teste as duas contas dão números diferentes');
  // o plano da próxima semana também vale: sem ninguém escalado a chance cai nos dois
  a.js('__m.nextDays.forEach(d=>{S.planN[d]={};__m.teams[__m.my].roster.forEach(p=>S.planN[d][p.id]=false)})'); assert.notEqual(confere(), p0);
});

test('Mercado: a tela mostra as 10 trocas escolhidas pelo seu ganho, do maior pro menor', () => {
  const chave = (T, get, give) => `${T}:${get.map(Number).sort()}>${give.map(Number).sort()}`;
  const tela = need => [...app.js(`S.mkt.need=new Set(${JSON.stringify(need)});mktListHTML(S.model)`).matchAll(/data-mkpick="tr\|(\d+)\|([\d,]+)\|([\d,]+)"/g)].map(x => chave(x[1], x[2].split(','), x[3].split(',')));
  const dez = () => plano(app.js('marketScan(S.model).list.filter(x=>x.kind==="tr").slice(0,10).map(x=>({T:x.T,get:x.get.map(p=>p.id),give:x.give.map(p=>p.id),wg:x.wg}))'));
  const chaves = l => l.map(x => chave(x.T, x.get, x.give));
  const desenhadas = tela([]), escolhidas = dez(), porGanho = chaves([...escolhidas].sort((a, b) => b.wg - a.wg));
  assert.equal(desenhadas.length, 10); assert.deepEqual(desenhadas, porGanho);
  assert.notDeepEqual(porGanho, chaves(escolhidas), 'os dados de teste têm de separar a ordem da tela da ordem que escolhe as 10');
  const comPreciso = tela([17]); assert.deepEqual(comPreciso, chaves(dez()), 'com "Preciso de", fica a ordem das categorias marcadas');
  app.js("S.mkt.need=new Set();S.mkt.pgDe=''");
});

test('Plano: desenha a visão Dia, e abaixo de 1200 px a visão salva no aparelho é ignorada', async () => {
  const a = await abreLiga(dados(), {}, { guardado: { 'fc-planvis': 'grade' } }), tela = () => abas(a).plano;
  const dias = h => new Set([...h.matchAll(/class="pv-ficha[^"]*" data-pvdia="(\d+)"/g)].map(x => +x[1]));
  // este teste vale pra qualquer conjunto de visões ligadas: começa só com a Dia e depois liga a Grade à mão
  a.js("planVisoes=()=>[['dia','Dia']]");
  let h = tela();
  assert.match(h, /class="pv pv-dia" data-wk="cur"/, 'só a Dia existe: o computador abre nela, mesmo com outra salva');
  assert.ok(!h.includes('data-vis='), 'com uma visão só, o seletor fica escondido');
  assert.deepEqual([...dias(h)], plano(a.js('S.model.days')), 'uma ficha por dia');
  assert.match(texto(h), /Hoje, quinta[\s\S]*vagas com jogo/);
  a.js('S.planDia=S.model.days[0]'); assert.match(texto(tela()), /Como foi segunda/, 'dia que já foi mostra o resultado');
  a.js("S.planDia=null;S.planWk='next'"); tela(); await a.anda(5000);   // o calendário da semana que vem chega depois
  assert.match(tela(), /class="pv pv-dia" data-wk="next"/); a.js("S.planWk='cur'");
  // quando as outras visões existirem: no computador vale a escolha salva; no celular e no tablet, sempre a Dia
  a.js("planVisoes=()=>[['grade','Grade'],['dia','Dia']]");
  assert.equal(a.js('planVis()'), 'grade'); assert.match(tela(), /data-vis="grade" class="on"/);
  a.ctx.innerWidth = 1199; h = tela();
  assert.equal(a.js('planVis()'), 'dia'); assert.match(h, /class="pv pv-dia"/); assert.ok(!h.includes('data-vis='), 'sem seletor abaixo de 1200 px');
});
test('Plano: o computador abre na Grade, uma linha por jogador e uma coluna por dia, e o banco escala no plano do dia', async () => {
  const a = await abreLiga(), tela = () => abas(a).plano;
  let h = tela();
  assert.equal(a.js('planVis()'), 'grade'); assert.match(h, /class="pv pv-grade" data-wk="cur"/);
  const elenco = plano(a.js('S.model.teams[S.model.my].roster.map(p=>p.id)')), dias = plano(a.js('S.model.days'));
  const linhas = x => x.split('role="row" class="pv-gl"').slice(1);
  assert.equal(linhas(h).length, elenco.length, 'uma linha por jogador do elenco');
  for (const l of linhas(h)) assert.equal(l.split('class="pv-gf"')[0].match(/role="cell"/g).length, dias.length, 'uma célula por dia');
  assert.deepEqual([...h.matchAll(/onclick="planGradeDia\((\d+)\)"/g)].map(x => +x[1]), dias, 'um cabeçalho por dia');
  // clicar numa célula de banco: o mesmo botão e o mesmo caminho do + da visão Dia (bindPanel)
  const banco = h.match(/class="pv-gc bco[^"]*" data-pvx data-sp="(\d+)" data-id="(\d+)" data-on="0" data-nm="([^"]*)"/);
  assert.ok(banco, 'tem alguém no banco com jogo'); const [, sp, id, nm] = banco;
  a.ctx.__b = { dataset: { sp, id, on: '0', nm } };
  a.js(`bindPanel({querySelectorAll:s=>s==='[data-pvx]'?[__b]:[],querySelector:()=>null});__b.onclick()`);
  assert.equal(a.js(`S.plan[${sp}][${id}]`), true, 'o plano daquele dia mudou');
  assert.ok(!new RegExp(`class="pv-gc bco[^"]*" data-pvx data-sp="${sp}" data-id="${id}"`).test(tela()), 'a célula deixou de ser banco');
  // cabeçalho do dia: abre a visão Dia nele sem mexer na visão salva, e sair da aba volta pra Grade
  a.js(`planGradeDia(${dias.at(-1)})`);
  assert.deepEqual([a.js('planVis()'), a.js('S.planDia'), a.js("memGet('fc-planvis')")], ['dia', dias.at(-1), null]);
  a.js("setView('home');setView('plano')"); assert.equal(a.js('planVis()'), 'grade');
});
test('Plano: a Trilha tem um degrau por jogada, termina na chance do plano e mostra um cartão por dia', async () => {
  const a = await abreLiga(dados(), {}, { guardado: { 'fc-planvis': 'trilha' } }), tela = () => abas(a).plano;
  const h = tela(); assert.match(h, /class="pv pv-trilha" data-wk="cur"/, 'no computador abre na visão salva');
  a.js("S.view='plano'"); const s = plano(a.js("planJogadas(S.model,'cur').stream")); a.js("S.view='home'");
  assert.ok(s.jogadas.length > 0, 'os dados de teste têm de dar jogada');
  const degraus = [...h.matchAll(/class="pt-degrau" data-sp="(\d+)" data-de="([\d.]+)" data-para="([\d.]+)"/g)];
  assert.deepEqual(degraus.map(x => +x[1]), s.jogadas.map(x => x.sp), 'um degrau por jogada, no dia dela');
  assert.equal(degraus[0][2], s.de.toFixed(4)); assert.equal(degraus.at(-1)[3], s.para.toFixed(4));
  assert.ok(h.includes(`>${Math.round(s.para * 100)}% até domingo</text>`));
  assert.deepEqual([...h.matchAll(/data-ptdia="(\d+)"/g)].map(x => +x[1]), plano(a.js('S.model.days')), 'um cartão por dia');
  // abrir um dia leva pra Dia sem mudar a escolha salva
  a.js('ptAbreDia(S.model.spToday)'); assert.equal(a.js('planVis()'), 'dia'); assert.equal(a.mem.get('fc-planvis'), 'trilha');
  a.js('S.planVisTmp=null'); assert.equal(a.js('planVis()'), 'trilha');
  // segunda-feira: sem porcentagem no gráfico
  const seg = await abreLiga(noDia(dados(), 70), {}, { agora: '2026-12-28T10:00:00-03:00', guardado: { 'fc-planvis': 'trilha' } });
  const svg = abas(seg).plano.match(/<svg class="pt-svg"[\s\S]*?<\/svg>\s*<\/div>/)[0];
  assert.ok(!/>[^<]*\d%[^<]*<\/text>|aria-label="[^"]*\d%/.test(svg), 'porcentagem no gráfico da segunda'); assert.match(svg, /A porcentagem abre na terça/);
});
test('Análise: um cartão só embaixo, com três opções; Ranking da liga traz o menu de categoria', async () => {
  const a = await abreLiga(), tela = () => abas(a).ana;
  const cartao = h => { const s = h.match(/<section class="pg frame37 ana-v\b[\s\S]*?<\/section>/g); assert.equal(s?.length, 1, 'um cartão só'); assert.equal(h.match(/<section /g).length, 3); return s[0] };
  const opcoes = c => [...c.matchAll(/data-av="anaL:(\w+)" class="\w*" aria-pressed="(true|false)">([^<]+)</g)].map(x => [x[1], x[2] === 'true', x[3]]);
  let c = cartao(tela());
  assert.deepEqual(opcoes(c), [['vs', true, 'Contra cada time'], ['luck', false, 'Sorte e tabela'], ['rk', false, 'Ranking da liga']]);
  assert.ok(!/data-rkdd|class="rkm"/.test(c), 'sem o ranking enquanto ele não é o escolhido');
  // escolher no seletor: o mesmo caminho do clique (bindPanel)
  a.ctx.__b = { dataset: { av: 'anaL:rk' } };
  a.js(`bindPanel({querySelectorAll:s=>s==='button[data-av]'?[__b]:[],querySelector:()=>null});__b.onclick()`);
  c = cartao(tela()); assert.equal(a.mem.get('fc-anaL'), 'rk');
  assert.deepEqual(opcoes(c).map(x => x[1]), [false, false, true]);
  assert.match(c, /data-rkdd[^>]*><small>Ver<\/small><b>Média<\/b>/); assert.match(c, /ana-rk rk-avg/);
  assert.equal(c.match(/class="rkm-r /g).length, Object.keys(a.js('S.model.teams')).length, 'um bloco por time');
  // numa categoria: o menu mostra a escolhida e a tabela destaca a coluna dela
  a.js("S.rkCat='6'"); c = cartao(tela());
  assert.match(c, /<b>REB<\/b>/); assert.match(c, /ana-rk rk-cat/); assert.equal(c.match(/<td class="kc"/g).length, Object.keys(a.js('S.model.teams')).length);
  // quem já tinha uma das duas opções salva continua vendo a mesma
  const b = await abreLiga(dados(), {}, { guardado: { 'fc-anaL': 'luck' } });
  assert.deepEqual(opcoes(cartao(abas(b).ana)).map(x => x[1]), [false, true, false]);
});

test('Liga: no computador uma tabela só com classificação e chance de playoff; abaixo de 1200 px, o seletor Campanha / Playoffs', async () => {
  const a = await abreLiga(), cartao = () => abas(a).liga.match(/<section class="pg frame37 lg-cl[\s\S]*?<\/section>/)[0];
  const ths = h => [...h.matchAll(/<th\b[^>]*>([^<]*)<\/th>/g)].map(x => x[1]).filter(Boolean);
  const times = h => [...h.matchAll(/class="tn2" data-tid="(\d+)"/g)].map(x => +x[1]), ordem = plano(a.js('standingsOrder(S.model).map(t=>t.id)'));
  let h = cartao();
  assert.equal(h.match(/<table/g).length, 1, 'uma tabela só');
  assert.deepEqual(ths(h), ['Chance de playoff', '#', 'Time', 'V-D-E', 'Seq.', 'Semana', 'Próx.', 'Playoffs', 'Proj.', '1º', 'Campeão']);
  assert.deepEqual(times(h), ordem, 'uma linha por time, na ordem da classificação');
  assert.ok(!h.includes('data-liga='), 'sem seletor no computador');
  // médias ainda carregando: a tabela fica inteira, com o aviso no lugar da previsão
  a.js('__av=S.avg;S.avg={}'); const esp = cartao(); a.js('S.avg=__av');
  assert.deepEqual(times(esp), ordem); assert.deepEqual(ths(esp), ths(h)); assert.match(esp, /class="po1 lg-wait" colspan="4" rowspan="8"/); assert.ok(!esp.includes('class="pob"'));
  // abaixo de 1200 px: a mesma lista de antes em cada lado do seletor, e a escolha fica salva
  a.ctx.innerWidth = 1199; h = cartao();
  assert.match(h, /data-liga="camp" class="on"[^>]*>Campanha<\/button><button[^>]*data-liga="po"[^>]*>Playoffs</);
  assert.equal(h.match(/<table/g).length, 1); assert.deepEqual(times(h), ordem); assert.deepEqual(ths(h), ['#', 'Time', 'V-D-E', 'Seq.', 'Semana', 'Próx.']);
  a.js("ligaTabSet('po')"); h = cartao();
  assert.equal(a.mem.get('fc-ligatab'), 'po'); assert.match(h, /lg-cl lg-po/); assert.deepEqual(ths(h), ['Time', 'Playoffs', 'Proj.', '1º', 'Campeão']); assert.equal(times(h).length, ordem.length);
});

/* ---------- novidades ---------- */
test('novidades: a janela só abre sozinha quando há uma versão x.y.0 sem ver, e mostra tudo o que não foi visto', async () => {
  const a = await abreLiga();
  // lista de mentira, da mais nova pra mais antiga: o teste não depende das versões de verdade
  a.js(`RELEASES.splice(0,RELEASES.length,...[['5','9.2.2'],['4','9.2.1'],['3','9.2.0'],['2','9.1.1'],['1','9.1.0']].map(([id,v])=>({id,v,nome:v,data:'',itens:[{ic:'placar',t:v,d:''}]})));memSet('fc-tour','1')`);
  const visita = (visto, novo = false) => { a.js(`${visto ? `LS.setItem(NOV_KEY,'${visto}')` : 'LS.removeItem(NOV_KEY)'};novStart(${novo})`);
    return { abre: a.js('S.visit') === 'nov', naoVistas: plano(a.js('novRels().map(r=>r.v)')), guardado: a.js('novSeen()') } };
  assert.deepEqual(visita('1'), { abre: true, naoVistas: ['9.2.2', '9.2.1', '9.2.0', '9.1.1'], guardado: '1' });
  assert.deepEqual(visita('3'), { abre: false, naoVistas: ['9.2.2', '9.2.1'], guardado: '3' }, 'só correções: não abre e seguem como não vistas');
  assert.deepEqual(visita('5'), { abre: false, naoVistas: [], guardado: '5' });
  assert.deepEqual(visita(null), { abre: false, naoVistas: ['9.2.2', '9.2.1', '9.2.0', '9.1.1'].slice(0, 1), guardado: '4' }, 'sem nada guardado numa correção');
  assert.deepEqual(visita(null, true), { abre: false, naoVistas: [], guardado: '5' }, 'primeira vez no app');
});

/* ---------- histórico ---------- */
test('semanas 1 a 9: somar os titulares dia a dia dá o placar oficial', () => {
  const d = dados(), CH = [0, 1, 2, 3, 6, 11, 13, 14, 15, 16, 17], erros = []; let n = 0;
  for (const x of d.leve.schedule) { if (!(x.matchupPeriodId < 10)) continue;
    for (const s of [x.home, x.away]) { const t = Object.fromEntries(CH.map(k => [k, 0]));
      for (const sp of Object.keys(s.pointsByScoringPeriod)) for (const [pid, slot] of d.hist.days[sp]?.[s.teamId] || []) if (slot < 12) CH.forEach((k, i) => t[k] += d.hist.lines[pid]?.[sp]?.[i] || 0);
      t[19] = t[13] / t[14]; t[20] = t[15] / t[16];
      for (const k in s.cumulativeScore.scoreByStat) { n++; const of = s.cumulativeScore.scoreByStat[k].score; if (Math.abs(of - t[k]) > 1e-4) erros.push(`semana ${x.matchupPeriodId}, time ${s.teamId}, categoria ${k}: ESPN ${of}, soma ${t[k]}`) } } }
  assert.equal(n, 936); assert.deepEqual(erros, []);
});
test('a automação Histórico e o app montam o mesmo arquivo (a conta mora nos dois lugares)', async () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'corr-')), saida = path.join(pasta, 'h.json');
  const antes = `import{espnFalsa,dados}from ${JSON.stringify(new URL('./espn-falsa.mjs', import.meta.url).href)};globalThis.fetch=espnFalsa(dados());const s=setTimeout;globalThis.setTimeout=(f,ms,...a)=>s(f,0,...a)`;
  execFileSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(antes), new URL('../scripts/historico-corr.mjs', import.meta.url).pathname, LIGA, String(TEMP), saida], { stdio: 'pipe' });
  const robo = JSON.parse(fs.readFileSync(saida)); fs.rmSync(pasta, { recursive: true });
  const a = await abreLiga(); a.js(`clearTimeout(S.timer);CH.h=null;CH.busy=true;LS.removeItem(chKey())`);
  for (let i = 0; i < 12 && (i === 0 || a.js('chNeed(CH.h,S.model).length||chNeedAdds(CH.h,S.model).length||CH.h.kona<S.model.spToday-1')); i++) { a.ctx.__f = 0; a.js('chRun(S.model).then(()=>{__f=1},e=>{__f=e.message})'); await a.anda(65000); assert.equal(a.ctx.__f, 1); a.js('clearTimeout(S.timer)') }
  const doApp = plano(a.js('CH.h')); assert.ok(Object.keys(robo.days).length >= 64); assert.ok(Object.keys(robo.lines).length > 100);
  for (const k of new Set([...Object.keys(robo), ...Object.keys(doApp)])) assert.deepEqual(doApp[k], robo[k], 'parte diferente: ' + k);
});

/* ---------- código ---------- */
test('nenhuma função sem uso no index.html', () => {
  const js = [...fs.readFileSync(INDEX, 'utf8').matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  const usos = new Map(); for (const [w] of js.matchAll(/[A-Za-z_$][\w$]*/g)) usos.set(w, (usos.get(w) || 0) + 1);
  assert.deepEqual([...js.matchAll(/^(?:async )?function ([\w$]+)|^(?:const|let|var) ([\w$]+)\s*=/gm)].map(m => m[1] || m[2]).filter(n => usos.get(n) < 2), []);
});
