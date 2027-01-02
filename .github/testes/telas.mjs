// Abre o site num Chrome de verdade, sem internet e com os dados gravados, no tamanho de celular e de computador, e passa pelas seis abas.
// Falha se der erro no console, se alguma aba vier vazia, se a página passar da largura da tela ou se, no Mercado, clicar numa
// sugestão não abrir a janela com aquela troca (e fechar não devolver o foco). No computador, a barra de filtros do Mercado tem de
// ficar numa linha só em 1280 e em 1440 px, e no ultrawide as trocas não podem rolar. Rodar: node .github/testes/telas.mjs
// Máquina lenta não pode mudar o resultado: o teste espera a condição (app carregado, barra refeita) em vez de um tempo fixo.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dados, espnFalsa, LIGA, TEMP } from './espn-falsa.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url)), d = dados(), espn = espnFalsa(d);
const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
if (!chrome) { console.error('não achei o Chrome (aponte com CHROME=caminho)'); process.exit(1) }
// roda antes do app: relógio na véspera de Natal, ESPN de mentira, liga escolhida, lista de erros e o tour de boas-vindas já visto (ele abre
// sozinho 1,5 s depois, se a Home ainda estiver na tela, e em máquina lenta cobria o Mercado no meio do teste). As Novidades também
// entram como vistas, com um id maior que qualquer versão: numa versão x.y.0 a janela abre sozinha e cobre as telas
const antes = `<script>(()=>{const R=Date,dif=R.parse('2026-12-24T15:00:00-03:00')-R.now();window.Date=class Date extends R{constructor(...a){a.length?super(...a):super(R.now()+dif)}static now(){return R.now()+dif}};
window.__erros=[];const f=window.fetch.bind(window),ce=console.error;console.error=(...a)=>{__erros.push(a.map(x=>x&&x.stack||String(x)).join(' ').slice(0,400));ce(...a)};
addEventListener('error',e=>{if(e.message)__erros.push(e.message)});addEventListener('unhandledrejection',e=>__erros.push('promessa: '+(e.reason&&e.reason.stack||e.reason)));
window.fetch=(u,o)=>{const s=String(u&&u.url||u);return /^https:/.test(s)?f('/__espn?u='+encodeURIComponent(s),{headers:o&&o.headers||{}}):f(u,o)};
localStorage.setItem('fc-tour','1');localStorage.setItem('fc-novidades','9999-12-31');localStorage.setItem('cs-cfg',${JSON.stringify(JSON.stringify({ leagueId: LIGA, season: TEMP, teamId: '1' }))});localStorage.setItem('fc-corr-${LIGA}-${TEMP}',JSON.stringify(window.parent.__hist))})()</script>`;
const quadro = `<!doctype html><meta charset="utf-8"><body><script>window.__hist=null;(async()=>{
__hist=await (await fetch('/__hist')).json();const espera=ms=>new Promise(r=>setTimeout(r,ms)),out=[];
// espera até a condição valer. Devolve false se passar do prazo
const ate=async(f,ms=20000)=>{const fim=Date.now()+ms;while(!f()){if(Date.now()>fim)return false;await espera(50)}return true};
const roda=async(nome,w,h)=>{const q=document.createElement('iframe');q.width=w;q.height=h;q.style.border=0;q.src='/index.html?web=1&t='+nome;document.body.append(q);await new Promise(r=>q.onload=r);const p=q.contentWindow,js=s=>p.eval(s),r={nome,abas:{}};out.push(r);
 await ate(()=>js('S.model&&Object.keys(S.avg).length&&S.tx'),30000);
 if(!js('!!S.model')){r.falha='o app não abriu';r.erros=p.__erros;return}
 for(const v of ['home','cast','liga','jog','plano','ana']){js("setView('"+v+"')");await espera(350);await ate(()=>p.document.querySelector('#app').innerText.length>=200,10000);const e=p.document.documentElement,t=p.document.querySelector('#app').innerText;r.abas[v]={letras:t.length,sobra:Math.max(0,e.scrollWidth-p.innerWidth),quebrada:(t.match(/\\bNaN\\b|\\bundefined\\b|\\[object /)||[''])[0]}}
 r.p=p};
// Mercado: a sugestão abre "Montar a troca" com quem sai e quem chega, e fechar devolve o foco pra linha.
// Uma tela de cada vez: os dois quadros dividem o histórico do navegador, e o voltar de um fecharia a janela do outro
const janela=async r=>{const p=r.p;delete r.p;if(!p)return;const js=s=>p.eval(s);
 js("setView('jog')");await espera(350);const um=s=>p.document.querySelector(s),linha=um('.mk-r');
 // no computador os livres vêm todos, sem seletor de página; no celular são 5 por vez
 const pc=r.nome==='computador',livres=[...p.document.querySelectorAll('.mk-r[data-mkpick^="fa|"]')].filter(e=>e.offsetWidth).length,pager=um('.mk-pager')?.offsetWidth;
 if(livres>5!==pc||!!pager===pc)r.paginas=livres+' livres à vista e '+(pager?'com':'sem')+' seletor de página';
 if(!linha)r.janela='nenhuma sugestão no Mercado';else{const k=linha.dataset.mkpick,x=k.split('|'),lado=l=>[...p.document.querySelectorAll('#pov.on .mk-card.'+l+'[data-pid]')].map(c=>c.dataset.pid).sort().join(),ordem=t=>t.split(',').sort().join();
  linha.querySelector('.kgo').focus();linha.querySelector('.kgo').click();await espera(300);
  if(lado('get')!==ordem(x[2])||lado('give')!==ordem(x[3]))r.janela='a janela não abriu com a troca '+k+' (veio '+lado('give')+' por '+lado('get')+')';
  else{um('#pcx').click();await espera(300);if(um('#pov.on'))r.janela='a janela não fechou no ✕';
   else if(p.document.activeElement?.closest('.mk-r')?.dataset.mkpick!==k)r.janela='fechou e o foco não voltou pra linha'}}
 // a barra numa linha: seletores, "Preciso de" e "Abro mão" (abertos ou em botão) na mesma altura, sem estourar. Mede em 1280 (o tamanho
 // deste quadro) e em 1440 px, primeiro sem nada marcado e depois com 2 e com as 9 categorias marcadas em cada grupo, que é quando fica mais larga
 if(pc){const falhas=[],ruim=[];
  // conta as vezes que o app refaz a barra. Depois de mudar o tamanho, o teste espera a próxima: o redesenho vem 150 ms depois do
  // aviso do navegador, que na automação às vezes demora, e medir antes pega a escada da largura anterior
  js('window.__fits=0;{const f=fitMk;fitMk=()=>{__fits++;f()}}');
  // nenhum balão nem aviso na tela na hora de medir
  const limpa=()=>{js('tipHide();TQ.length=0');um('#toasts').replaceChildren()};
  // os números do momento, pra falha na automação já dizer o motivo
  const curto=(e,n=30)=>(e?.textContent||'').replace(/\\s+/g,' ').trim().slice(0,n);
  const diz=e=>e?e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+[...e.classList].map(c=>'.'+c).join('')+' "'+curto(e)+'"':'nada';
  const cx=e=>{if(!e?.offsetWidth)return 'escondido';const b=e.getBoundingClientRect();return 'em '+[b.left,b.top,b.right,b.bottom].map(Math.round).join(',')};
  const meio=e=>{const b=e.getBoundingClientRect();return p.document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)};
  const tapado=s=>[...um(s)?.querySelectorAll('button')||[]].find(x=>x.offsetWidth&&meio(x)?.closest('button')!==x);
  const numeros=s=>{const t=um('.mk-top'),x=s&&tapado(s);
   return ' [janela '+p.innerWidth+'x'+p.innerHeight+', rolagem '+p.scrollY+', mk-top "'+t?.className+'" '+t?.scrollWidth+'/'+t?.clientWidth+
    (s?', painel '+s+' '+cx(um(s))+', por cima '+(x?diz(meio(x))+' tapando '+diz(x):'nada'):'')+
    ', foco '+diz(p.document.activeElement)+', balão "'+curto(um('#tip.on'),80)+'", aviso "'+curto(um('#toasts'),80)+'"]'};
  const largura=async(w,h=p.innerHeight)=>{if(p.innerWidth!==w||p.innerHeight!==h){const n=p.__fits;p.frameElement.width=w;p.frameElement.height=h;
     if(!await ate(()=>p.__fits>n&&p.innerWidth===w&&(w>=2200)===!!um('.mk-half')))falhas.push('o app não refez a barra em '+w+'x'+h+numeros())}
    await p.document.fonts.ready;limpa()};
  const torta=()=>{const t=um('.mk-top'),m=[...p.document.querySelectorAll('.mk-top>.mk-bar,#mkF2,#mkF3,.mk-pb')].filter(e=>e.offsetWidth).map(e=>{const b=e.getBoundingClientRect();return b.top+b.height/2});return m.length<3||Math.max(...m)-Math.min(...m)>6||t.scrollWidth>t.clientWidth};
  const ids=[...p.document.querySelectorAll('#mkF3 [data-punt]')].map(b=>b.dataset.punt);
  // marca direto no estado e desenha uma vez: clicar nas 18 refazia a conta das trocas a cada clique e estourava o tempo do teste
  const marca=xs=>{js('S.mkt.need=new Set(['+xs+']);S.punt=new Set(['+xs+']);S.faWk=S.mktCache=S.poVal=null;render(S.model)');limpa()};
  for(const w of [1280,1440]){await largura(w);
   for(const n of [0,2,9]){marca(ids.slice(0,n));if(torta())ruim.push(w+' px com '+n+' marcadas'+numeros())}
   marca([])}
  if(ruim.length)r.barra='a barra do Mercado quebrou a linha em\\n  '+ruim.join('\\n  ');
  // em 1280 os dois grupos são botões. O painel abre dentro da tela e por cima da lista, fica aberto ao marcar, um fecha o outro,
  // e fecha com Esc (o foco volta pro botão), clicando fora e quando o foco sai. A dica do Mercado também abre o do "Preciso de"
  await largura(1280);
  const bt=k=>um('.mk-pb[data-mkpb="'+k+'"]'),aberto=s=>!!um(s)?.offsetWidth,abre=k=>{bt(k).focus();bt(k).click()};
  const confere=(ok,oque,s='#mkF2')=>{if(!ok)falhas.push(oque+numeros(s))},fora=s=>{const b=um(s).getBoundingClientRect();return b.left<0||b.right>p.innerWidth};
  const clicaFora=()=>p.document.body.dispatchEvent(new p.PointerEvent('pointerdown',{bubbles:true}));
  // o resto do trecho supõe os dois grupos recolhidos. Se neste navegador não for assim, a falha é essa, e não as de baixo
  if(!um('.mk-top').classList.contains('p3')||!bt('need')?.offsetWidth||!bt('punt')?.offsetWidth)
   confere(false,'pré-condição: em 1280 px a barra não recolheu os dois grupos, e os painéis ficaram sem conferir');
  else if(um('#tour.on,.ov.on'))confere(false,'pré-condição: há um tour ou uma janela aberta por cima ('+diz(um('#tour.on,.ov.on'))+'), e os painéis ficaram sem conferir');
  else{
   for(const [k,s] of [['need','#mkF2'],['punt','#mkF3']]){abre(k);limpa();confere(aberto(s)&&bt(k).getAttribute('aria-expanded')==='true',k+' não abriu',s);
    if(aberto(s))confere(!fora(s)&&!tapado(s),k+' saiu da tela ou ficou cortado',s)}
   // botão empurrado pro canto: o painel troca de lado pra não passar da tela
   clicaFora();um('.mk-pu').style.marginLeft='auto';abre('punt');confere(aberto('#mkF3')&&!fora('#mkF3'),'perto da borda o painel não alinhou pela direita','#mkF3');um('.mk-pu').style.marginLeft='';
   abre('need');confere(aberto('#mkF2')&&!aberto('#mkF3'),'abrir um não fechou o outro','#mkF3');
   const c=um('#mkF2 [data-need="6"]');c.focus();c.click();
   confere(aberto('#mkF2')&&p.document.activeElement?.dataset.need==='6','fechou ou perdeu o foco ao marcar');
   confere(bt('need').textContent.includes('REB')&&bt('need').title==='Preciso de: rebotes','o botão não diz o que está marcado (title "'+bt('need').title+'")');
   limpa();bt('need').dispatchEvent(new p.MouseEvent('mouseover',{bubbles:true}));await espera(400);
   // só o balão do próprio botão conta: com foco de teclado, a categoria marcada mostra o balão dela, e isso varia de navegador pra navegador
   confere(!(um('#tip.on')&&p.tipEl===bt('need')),'o balão do botão apareceu por cima do painel aberto');
   p.document.activeElement.dispatchEvent(new p.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
   confere(!aberto('#mkF2')&&p.document.activeElement===bt('need'),'Esc não fechou ou o foco não voltou pro botão');
   abre('need');clicaFora();confere(!aberto('#mkF2'),'clique fora não fechou');
   abre('need');um('.mk-r .kgo').focus();confere(!aberto('#mkF2'),'não fechou quando o foco saiu');
   js('dicaMercado(6)');await ate(()=>aberto('#mkF2'),5000);confere(aberto('#mkF2'),'a dica não abriu o painel');
   um('#mkF2 [data-need="6"]').click()}
  // ultrawide: em 2200x1000 e 3440x1440 as 10 trocas cabem numa coluna, sem rolar; em 2200x600 não cabem e viram duas
  const tela=async(w,h)=>{await largura(w,h);const b=um('.mk-half')?.parentNode;return !b?'sem as metades':(um('.mk-list.t2')?'2 colunas':'1 coluna')+(b.scrollHeight>b.clientHeight+1?' e rola':'')};
  const baixo=await tela(2200,600),medio=await tela(2200,1000),alto=await tela(3440,1440);
  if(!baixo.startsWith('2 colunas')||medio!=='1 coluna'||alto!=='1 coluna')r.trocas='trocas no ultrawide: 2200x600 deu '+baixo+', 2200x1000 deu '+medio+', 3440x1440 deu '+alto+numeros();
  // com altura de sobra, os livres também ficam numa coluna só, e nenhum dos dois blocos rola
  const rolam=[...p.document.querySelectorAll('.mk-col>.pgb')].filter(b=>b.scrollHeight>b.clientHeight+1).length;
  if(!um('.mk-list.l1')||rolam)r.trocas=(r.trocas?r.trocas+' · ':'')+'livres no ultrawide: 3440x1440 '+(um('.mk-list.l1')?'rola':'não ficou numa coluna só')+numeros();
  if(falhas.length)r.painel='barra e painéis do Mercado:\\n  '+falhas.join('\\n  ')}
 r.erros=p.__erros};
await Promise.all([roda('celular',375,812),roda('computador',1280,800)]);for(const r of out)await janela(r);await fetch('/__fim',{method:'POST',body:JSON.stringify(out)})})().catch(e=>fetch('/__fim',{method:'POST',body:JSON.stringify([{nome:'teste',falha:String(e&&e.stack||e)}])}))</script>`;
const TIPO = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.webmanifest': 'application/json' };
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'telas-')); let proc, avisa;
const fim = new Promise(r => { avisa = r });
const srv = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/__fim') { let b = ''; for await (const c of q) b += c; r.end(); return avisa(JSON.parse(b)) }
  if (u.pathname === '/__espn') { const x = await espn(u.searchParams.get('u'), { headers: q.headers['x-fantasy-filter'] ? { 'x-fantasy-filter': q.headers['x-fantasy-filter'] } : {} }); r.writeHead(x.status, { 'content-type': 'application/json' }); return r.end(await x.text()) }
  if (u.pathname === '/__hist') return r.end(JSON.stringify(d.hist));
  if (u.pathname === '/__quadro') { r.writeHead(200, { 'content-type': TIPO['.html'] }); return r.end(quadro) }
  const a = path.normalize(path.join(RAIZ, decodeURIComponent(u.pathname)));
  if (!a.startsWith(RAIZ) || !fs.existsSync(a) || fs.statSync(a).isDirectory()) { r.writeHead(404); return r.end() }
  let b = fs.readFileSync(u.pathname === '/index.html' && process.env.INDEX || a); if (u.pathname === '/index.html') b = Buffer.from(b.toString().replace('<head>', '<head>' + antes));
  r.writeHead(200, { 'content-type': TIPO[path.extname(a)] || 'application/octet-stream' }); r.end(b);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
proc = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--window-size=1700,900', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--user-data-dir=' + pasta, `http://127.0.0.1:${srv.address().port}/__quadro`], { stdio: 'ignore' });
const res = await Promise.race([fim, new Promise(r => setTimeout(() => r([{ nome: 'teste', falha: 'passou de 150 s' }]), 150000))]);
proc.kill(); srv.close(); srv.closeAllConnections(); await new Promise(r => proc.exitCode !== null || proc.signalCode ? r() : proc.once('exit', r));
fs.rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
const ruins = [];
for (const t of res) { if (t.falha) ruins.push(`${t.nome}: ${t.falha}`); if (t.janela) ruins.push(`${t.nome}: ${t.janela}`); if (t.paginas) ruins.push(`${t.nome}: ${t.paginas}`); if (t.painel) ruins.push(`${t.nome}: ${t.painel}`); if (t.barra) ruins.push(`${t.nome}: ${t.barra}`); if (t.trocas) ruins.push(`${t.nome}: ${t.trocas}`); for (const e of t.erros || []) ruins.push(`${t.nome}: erro no console: ${e}`);
  for (const [v, x] of Object.entries(t.abas || {})) { if (x.letras < 200) ruins.push(`${t.nome}: aba ${v} vazia`); if (x.sobra > 1) ruins.push(`${t.nome}: aba ${v} passa ${x.sobra} px da largura`); if (x.quebrada) ruins.push(`${t.nome}: aba ${v} mostra "${x.quebrada}"`) }
  console.log(t.nome, JSON.stringify(t.abas)) }
if (ruins.length) { console.error('FALHOU\n' + ruins.join('\n')); process.exit(1) }
console.log('telas ok');
process.exit(0);
