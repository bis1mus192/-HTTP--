// Реальные GET-запросы из Chromium и снимки отображённых ответов.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const cases = require('../test/cases');
const root = path.join(__dirname, '..');
const html = `<!doctype html><html lang="ru"><meta charset="utf-8"><title>Проверка API лабораторной 3</title>
<style>body{margin:0;background:#f2f5f8;color:#182a42;font:17px Arial}header{background:#182a42;color:white;padding:25px 32px}h1{font-size:25px;margin:0 0 10px}main{margin:25px 32px}section{background:white;border:1px solid #d5dee8;border-radius:8px;padding:20px;margin-top:18px}pre{font:16px/1.5 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}#url{font:17px Consolas}#status{font-weight:bold}small{color:#607086}</style>
<header><h1>Лабораторная работа №3</h1>Вариант 8 · Базовый уровень · Браузерный HTTP-клиент</header>
<main><h2 id="name"></h2><section><div id="url"></div><p id="status"></p><small id="type"></small></section><section><pre id="body"></pre></section></main>
<script>window.send=async spec=>{document.querySelector('#name').textContent=spec.name;document.querySelector('#url').textContent='GET '+spec.url;const r=await fetch('/proxy?app='+spec.app+'&path='+encodeURIComponent(spec.path));const data=await r.json();document.querySelector('#status').textContent=data.status+' '+data.statusText;document.querySelector('#type').textContent=data.contentType;document.querySelector('#body').textContent=JSON.stringify(data.body,null,2);return data;};</script></html>`;

async function main() {
  const servers = [];
  let browser;
  async function listen(app) {
    const server = app.listen(0, '127.0.0.1');
    servers.push(server);
    await once(server, 'listening');
    return `http://127.0.0.1:${server.address().port}`;
  }
  try {
    const urls = { individual: await listen(require('../app').createApp()), practical: await listen(require('../practical/app').createApp()) };
    const client = await listen(http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname !== '/proxy') {
        res.setHeader('content-type', 'text/html; charset=utf-8');
        return res.end(html);
      }
      try {
        const base = urls[url.searchParams.get('app')];
        const target = new URL(url.searchParams.get('path'), base);
        if (!base || target.origin !== base) throw new Error('Только локальные API');
        const response = await fetch(target);
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({ status: response.status, statusText: response.statusText, contentType: response.headers.get('content-type'), body: await response.json() }));
      } catch (error) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: error.message }));
      }
    }));
    browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    await page.goto(client);
    fs.mkdirSync(path.join(root, 'screenshots'), { recursive: true });
    fs.mkdirSync(path.join(root, 'evidence'), { recursive: true });
    const results = [];
    for (const spec of cases) {
      const url = `${urls[spec.app]}${spec.url}`;
      const result = await page.evaluate(spec => window.send(spec), { name: spec.name, url, app: spec.app, path: spec.url });
      assert.equal(result.status, spec.status, spec.name);
      if (spec.check) assert.ok(spec.check(result.body), spec.name);
      if (spec.status >= 400) assert.equal(typeof result.body.error, 'string');
      await page.screenshot({ path: path.join(root, 'screenshots', `${spec.key}.png`), fullPage: true });
      results.push({ name: spec.name, app: spec.app, url, expectedStatus: spec.status, ...result, screenshot: `screenshots/${spec.key}.png` });
    }
    fs.writeFileSync(path.join(root, 'evidence/browser-results.json'), JSON.stringify({ generatedAt: new Date().toISOString(), requests: results.length, failures: 0, results }, null, 2));
    const collection = {
      info: { name: 'Lab3 Routing - Variant 8 - Basic', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
      variable: [{ key: 'base_url', value: 'http://127.0.0.1:3000' }, { key: 'example_url', value: 'http://127.0.0.1:3001' }],
      item: ['individual', 'practical'].map(kind => ({ name: kind, item: cases.filter(c => c.app === kind).map(c => ({
        name: c.name,
        request: { method: 'GET', url: `{{${kind === 'individual' ? 'base_url' : 'example_url'}}}${encodeURI(c.url).replace(/%25/g, '%')}` },
        event: [{ listen: 'test', script: { type: 'text/javascript', exec: [
          `pm.test('HTTP ${c.status}', () => pm.response.to.have.status(${c.status}));`,
          "pm.test('JSON', () => pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json'));",
          ...(c.check ? [`pm.test('Response body', () => pm.expect((${c.check.toString()})(pm.response.json())).to.eql(true));`] : ["pm.test('Error message', () => pm.expect(pm.response.json().error).to.be.a('string'));"])
        ] } }]
      })) }))
    };
    fs.writeFileSync(path.join(root, 'Lab3_Routing.postman_collection.json'), JSON.stringify(collection, null, 2));
    console.log(`${results.length} browser requests passed; ${results.length} screenshots saved.`);
  } finally {
    if (browser) await browser.close();
    await Promise.all(servers.map(server => new Promise(resolve => server.close(resolve))));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
