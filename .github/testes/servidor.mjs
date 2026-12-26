// Testa o server.ps1 (a versão que roda no PC) numa pasta temporária, com uma configuração de mentira. Precisa de PowerShell, então roda
// no Windows do GitHub. No Windows: node --test .github/testes/servidor.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url)), PORTA = 8799, EU = `http://localhost:${PORTA}`, SWID = '{00000000-TESTE}';
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'servidor-')), cfg = path.join(pasta, 'config.json');
for (const f of ['server.ps1', 'index.html']) fs.copyFileSync(path.join(RAIZ, f), path.join(pasta, f));
fs.writeFileSync(cfg, JSON.stringify({ leagueId: '111', season: 2027, teamId: '1', espn_s2: 'segredo-de-teste', swid: SWID }));
let saida = ''; const ps = spawn(process.env.POWERSHELL || 'powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(pasta, 'server.ps1'), '-NoBrowser', '-Port', String(PORTA)]);
ps.stdout.on('data', b => saida += b); ps.stderr.on('data', b => saida += b);
const pede = (url, { metodo = 'GET', origem, chave, corpo } = {}) => new Promise((ok, erro) => {
  const q = http.request({ host: 'localhost', port: PORTA, path: url, method: metodo, headers: { ...(origem ? { Origin: origem } : {}), ...(chave ? { 'X-FC-Chave': chave } : {}), ...(corpo != null ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(corpo) } : {}) } }, r => {
    let t = ''; r.setEncoding('utf8'); r.on('data', c => t += c); r.on('end', () => ok({ status: r.statusCode, headers: r.headers, t, j: (() => { try { return JSON.parse(t) } catch { return null } })() })) });
  q.on('error', erro); q.setTimeout(15000, () => q.destroy(new Error('demorou'))); if (corpo != null) q.write(corpo); q.end() });
const liga = () => String(JSON.parse(fs.readFileSync(cfg, 'utf8').replace(/^﻿/, '')).leagueId), troca = id => JSON.stringify({ leagueId: id });
let chave;

test.before(async () => { for (let i = 0; ; i++) { try { await pede('/api/push-status'); return } catch (e) { if (i > 60 || ps.exitCode !== null) throw new Error('o servidor não ligou: ' + saida); await new Promise(r => setTimeout(r, 500)) } } });
test.after(() => { ps.kill(); try { fs.rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }) } catch { } });

test('a página vem inteira, com a chave, e nenhum site pode ler ela', async () => {
  const r = await pede('/'); assert.equal(r.status, 200); chave = r.t.match(/<meta name="fc-chave" content="([0-9a-f]{64})">/)?.[1]; assert.ok(chave, 'sem a chave');
  assert.equal(r.t.replace(`<meta name="fc-chave" content="${chave}">`, ''), fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8')); assert.equal(r.headers['access-control-allow-origin'], undefined);
});
test('sem a chave ninguém troca a configuração', async () => {
  for (const o of [{}, { origem: EU }, { origem: EU, chave: 'f'.repeat(64) }, { origem: 'https://fantasy.espn.com', chave }, { origem: 'https://site-qualquer.com', chave }, { chave }])
    assert.equal((await pede('/api/config', { metodo: 'POST', corpo: troca('999'), ...o })).status, 403, JSON.stringify(Object.keys(o)));
  assert.equal(liga(), '111');
});
test('a página do app troca a liga', async () => { assert.equal((await pede('/api/config', { metodo: 'POST', corpo: troca('222'), origem: EU, chave })).status, 200); assert.equal(liga(), '222') });
test('SWID só pra página do app; espn_s2 pra ninguém', async () => {
  const fora = await pede('/api/config'), pagina = await pede('/api/config', { chave });
  assert.equal(fora.j.leagueId, '222'); assert.equal(fora.j.season, 2027); assert.equal(fora.j.swid, undefined); assert.equal(pagina.j.swid, SWID); assert.ok(!(fora.t + pagina.t).includes('segredo-de-teste'));
});
test('a extensão continua entregando os dados, e a página continua lendo', async () => {
  const ext = 'chrome-extension://abcdefghijklmnop', dia = JSON.stringify({ scoringPeriodId: 66, teams: [] });
  assert.equal((await pede('/api/push?sp=66&cur=1', { metodo: 'POST', corpo: dia, origem: ext })).status, 200); assert.equal((await pede('/api/league')).t, dia);
  assert.equal((await pede('/api/push-status')).j.connected, true); assert.equal((await pede('/api/force-extra', { metodo: 'POST', origem: EU })).status, 200);
  assert.equal((await pede('/api/push?sp=66&cur=1', { metodo: 'POST', corpo: dia, origem: ext })).j.forceExtra, true);
});
test('programa sem origem e site de fora não empurram dados', async () => {
  for (const o of [{}, { origem: 'https://site-qualquer.com' }]) assert.equal((await pede('/api/push?sp=66&cur=1', { metodo: 'POST', corpo: '{"falso":1}', ...o })).status, 403);
  assert.ok(!(await pede('/api/league')).t.includes('falso'));
});
test('o gráfico da chance grava e volta', async () => {
  assert.equal((await pede('/api/wph?mp=10&season=2027', { metodo: 'POST', corpo: '[{"t":1000,"p":0.5}]', origem: EU })).status, 200); assert.deepEqual((await pede('/api/wph?mp=10&season=2027')).j, [{ t: 1000, p: .5 }]);
});
