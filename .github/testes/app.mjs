// Carrega o index.html inteiro no Node, sem navegador: a tela é de mentira (aceita tudo e não desenha nada), o relógio é controlado
// pelo teste e a rede é a que o teste passar. Assim as contas rodam com o código de verdade, sem copiar função pra cá.
import fs from 'node:fs';
import vm from 'node:vm';

export const INDEX = process.env.INDEX || new URL('../../index.html', import.meta.url);
const html = fs.readFileSync(INDEX, 'utf8');
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);

// elemento de mentira: qualquer propriedade ou chamada devolve outro igual. O que o app desenha (innerHTML) cai em pintou()
const criaNada = pintou => { const nada = new Proxy(function () { }, {
  get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () { } : k === 'length' || k === 'scrollTop' || k === 'offsetWidth' || k === 'childElementCount' ? 0
    : k === 'then' || k === 'nextSibling' || k === 'parentElement' || k === 'nextElementSibling' ? undefined : k === 'matches' || k === 'contains' || k === 'isConnected' ? () => false
      : k === 'dataset' ? {} : k === 'textContent' || k === 'innerHTML' || k === 'value' || k === 'id' || k === 'tagName' || k === 'className' ? '' : nada,
  set: (t, k, v) => { if (k === 'innerHTML') pintou(String(v)); return true }, apply: () => nada, construct: () => nada, has: () => true, deleteProperty: () => true,
}); return nada };
const espera = () => new Promise(r => setImmediate(r));

export async function abre({ agora = '2026-12-24T15:00:00-03:00', fetch, url = 'https://site.test/courtside/', guardado = {} } = {}) {
  const loc = new URL(url), mem = new Map(Object.entries(guardado)), avisos = [], telas = [], nada = criaNada(h => { telas.push(h) });
  let t = Date.parse(agora), n = 0; const fila = new Map();
  const arma = (f, ms, rep) => { const id = ++n; fila.set(id, { t: t + Math.max(0, +ms || 0), f, rep: rep ? Math.max(1, +ms) : 0 }); return id };
  const doc = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'querySelectorAll' || k === 'getElementsByClassName' || k === 'getAnimations' ? () => [] : k === 'querySelector' ? q => /^meta\[name="fc-chave"/.test(q) || /\.ov\.on/.test(q) ? null : nada
    : k === 'hidden' ? false : k === 'activeElement' || k === 'fullscreenElement' ? null : k === 'lastModified' ? '12/24/2026 12:00:00' : k === 'fonts' ? undefined : k === 'cookie' || k === 'title' ? '' : nada });
  // respostas a caminho: com a ESPN de verdade (diario.mjs) o relógio espera elas chegarem
  const voando = new Set(), espera1 = p => { const q = p.then(r => r, () => { }).then(() => voando.delete(q)); voando.add(q) };
  const registra = nivel => (...a) => { avisos.push({ nivel, txt: a.map(x => x?.stack || String(x)).join(' ') }) };
  const g = {
    document: doc, location: { hostname: loc.hostname, pathname: loc.pathname, search: loc.search, href: loc.href, origin: loc.origin, protocol: loc.protocol, hash: '', reload() { } },
    navigator: { userAgent: 'teste', language: 'pt-BR', onLine: true }, history: { state: null, pushState() { }, replaceState() { } },
    localStorage: { get length() { return mem.size }, key: i => [...mem.keys()][i] ?? null, getItem: k => mem.has(String(k)) ? mem.get(String(k)) : null, setItem: (k, v) => void mem.set(String(k), String(v)), removeItem: k => void mem.delete(String(k)) },
    sessionStorage: { getItem: () => null, setItem() { }, removeItem() { } },
    matchMedia: () => ({ matches: false, addEventListener() { }, addListener() { } }), getComputedStyle: () => nada, addEventListener() { }, removeEventListener() { }, dispatchEvent() { }, scrollTo() { }, alert() { },
    innerWidth: 1280, innerHeight: 800, scrollY: 0, devicePixelRatio: 1, requestAnimationFrame: () => 0, cancelAnimationFrame() { },
    MutationObserver: class { observe() { } disconnect() { } }, ResizeObserver: class { observe() { } disconnect() { } unobserve() { } }, IntersectionObserver: class { observe() { } disconnect() { } unobserve() { } },
    Image: class { }, Event: class { }, CustomEvent: class { }, Element: class { }, HTMLElement: class { }, Node: class { }, CSS: { escape: s => s, supports: () => false },
    URL, URLSearchParams, AbortController, structuredClone, performance: { now: () => t }, queueMicrotask,
    console: { log() { }, info() { }, warn: registra('aviso'), error: registra('erro') },
    setTimeout: (f, ms) => arma(f, ms), setInterval: (f, ms) => arma(f, ms, true), clearTimeout: id => void fila.delete(id), clearInterval: id => void fila.delete(id),
    fetch: (...a) => { const p = Promise.resolve(fetch(...a)); espera1(p); return p }, __agora: () => t,
  };
  // página sem intermediário (DONT_CONTEXTIFY): com o jeito comum do vm, cada acesso a uma função global fica lento e a simulação demora
  const ctx = vm.createContext(vm.constants.DONT_CONTEXTIFY);
  for (const k of Object.keys(g)) Object.defineProperty(ctx, k, { value: g[k], writable: true, configurable: true, enumerable: true });
  ctx.window = ctx.self = ctx;
  vm.runInContext('{const R=Date;globalThis.Date=class Date extends R{constructor(...a){a.length?super(...a):super(__agora())}static now(){return __agora()}}}', ctx);
  scripts.forEach((s, i) => vm.runInContext(s, ctx, { filename: `index.html:script${i + 1}` }));
  const app = {
    avisos, telas, mem, ctx,
    // roda um trecho dentro da página: app.js('posEstoura') devolve a função, app.js('S.model') o modelo
    js: src => vm.runInContext(src, ctx),
    // anda o relógio: dispara o que estava agendado, na ordem, e espera as respostas chegarem
    async anda(ms = 0) {
      const fim = t + ms;
      for (let q = 0; q < 20000; q++) {
        do { await Promise.all(voando); for (let i = 0; i < 6; i++) await espera() } while (voando.size);
        const prox = [...fila].filter(([, x]) => x.t <= fim).sort((a, b) => a[1].t - b[1].t || a[0] - b[0])[0]; if (!prox) break;
        const [id, x] = prox; t = Math.max(t, x.t); if (x.rep) x.t += x.rep; else fila.delete(id); x.f();
      }
      t = Math.max(t, fim);
    },
  };
  await app.anda(0);
  return app;
}
export const plano = x => JSON.parse(JSON.stringify(x ?? null));   // objeto de dentro da página → objeto comum, pra comparar
