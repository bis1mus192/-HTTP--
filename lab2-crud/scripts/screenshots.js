// Настоящие запросы из браузера через локальный прокси, без внешних сервисов.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../app');
const { createApp: createExample } = require('../practical/app');
const root = path.join(__dirname, '..');
const collection = require('../postman/Lab2_CRUD_API.postman_collection.json');
const html = `<!doctype html><html lang="ru"><meta charset="utf-8"><title>Лабораторная №2 · HTTP-клиент</title>
<style>*{box-sizing:border-box}body{margin:0;background:#f1f5f9;color:#17243b;font:16px Arial}header{background:#14243c;color:white;padding:22px 32px}header span{color:#bdcce1;font-size:14px}main{padding:24px 32px}h1{font-size:23px;margin:0 0 8px}h2{font-size:17px}section{background:white;border:1px solid #dbe3ec;border-radius:8px;padding:16px;margin-top:16px}#url{font:15px Consolas;word-break:break-all}.row{display:flex;gap:16px}.row section{width:50%}pre{font:15px/1.45 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;margin:0}#status{font-weight:bold;color:#157347}small{color:#53657d}.pill{background:#e7f6ee;padding:7px 12px;border-radius:4px}</style>
<header><h1>Лабораторная работа №2 · HTTP-клиент</h1><span>Вариант 8 · Средний уровень · Реальные ответы локального сервера</span></header>
<main><h2 id="name"></h2><section><div id="url"></div></section><div class="row"><section><h2>Тело запроса</h2><pre id="request"></pre></section><section><h2>Результат</h2><p><span id="status" class="pill"></span> <small id="timing"></small></p><pre id="headers"></pre></section></div><section><h2>Тело ответа</h2><pre id="response"></pre></section><p><small>Браузерный клиент для проверки API. Скриншот не является интерфейсом Postman.</small></p></main>
<script>window.send = async spec => {
 document.querySelector('#name').textContent=spec.name;
 document.querySelector('#url').textContent=spec.method+' '+spec.url;
 document.querySelector('#request').textContent=spec.body===undefined?'(без тела)':spec.body;
 const start=performance.now();
 const reply=await fetch('/proxy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(spec)});
 const result=await reply.json();
 document.querySelector('#status').textContent=result.status+' '+result.statusText;
 document.querySelector('#timing').textContent=Math.round(performance.now()-start)+' мс';
 document.querySelector('#headers').textContent=Object.entries(result.headers).map(([k,v])=>k+': '+v).join('\\n');
 let output=result.body;try{output=JSON.stringify(JSON.parse(output),null,2)}catch{}
 document.querySelector('#response').textContent=output||'(пустое тело ответа)';
 return result;
};</script></html>`;
async function listen(app) { return new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); }); }
(async () => {
  const servers = [];
  let browser;
  try {
    const apps = [await listen(createApp({ logging: false })), await listen(createExample({ logging: false }))];
    servers.push(...apps);
    const vars = { base_url: `http://127.0.0.1:${apps[0].address().port}`, example_url: `http://127.0.0.1:${apps[1].address().port}` };
    const proxy = await listen(http.createServer(async (req, res) => {
      if (req.url !== '/proxy') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(html); }
      try {
        let input = ''; for await (const chunk of req) input += chunk;
        const spec = JSON.parse(input);
        if (![vars.base_url, vars.example_url].some(base => spec.url.startsWith(base + '/'))) throw new Error('Только локальные учебные API');
        const response = await fetch(spec.url, { method: spec.method, ...(spec.body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: spec.body }) });
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ status: response.status, statusText: response.statusText, headers: { 'content-type': response.headers.get('content-type') || '(отсутствует)', ...(response.headers.has('location') ? { location: response.headers.get('location') } : {}) }, body: await response.text() }));
      } catch (err) { res.statusCode = 500; res.end(JSON.stringify({ error: err.message })); }
    }));
    servers.push(proxy);
    const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
    browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${proxy.address().port}`);
    fs.mkdirSync(path.join(root, 'screenshots'), { recursive: true });
    const evidence = [];
    let index = 0;
    for (const folder of collection.item) for (const item of folder.item) {
      index++;
      const url = item.request.url.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key]);
      const spec = { name: item.name, method: item.request.method, url, ...(item.request.body ? { body: item.request.body.raw } : {}) };
      const result = await page.evaluate(spec => window.send(spec), spec);
      const expected = Number(item.event[0].script.exec[0].match(/status\((\d+)\)/)[1]);
      if (result.status !== expected) throw new Error(`${item.name}: ${result.status}, expected ${expected}`);
      if (item.name === 'POST Create Employee') vars.employee_id = JSON.parse(result.body).id;
      if (item.name === 'POST Zero salary') vars.zero_id = JSON.parse(result.body).id;
      if (item.name === 'Example POST Create') vars.item_id = JSON.parse(result.body).id;
      const filename = `${String(index).padStart(2, '0')}.png`;
      await page.screenshot({ path: path.join(root, 'screenshots', filename), fullPage: true });
      evidence.push({ ...spec, ...result, expectedStatus: expected, screenshot: filename });
    }
    fs.writeFileSync(path.join(root, 'evidence/browser-results.json'), JSON.stringify(evidence, null, 2));
    const summary = require('../evidence/summary.json');
    const resultsHtml = `<!doctype html><meta charset="utf-8"><style>body{font:18px Arial;margin:40px;color:#14243c}h1{font-size:30px}.ok{color:#157347}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ccd5e0;text-align:left;padding:8px}p{line-height:1.6}</style><h1>Newman · Результаты коллекции Postman</h1><p>Лабораторная №2 · Вариант 8 · Средний уровень</p><h2 class="ok">PASS · ${summary.requests.total} запросов · ${summary.assertions.total} проверок · ${summary.failures.length} ошибок</h2><p>Запуск: node scripts/run-collection.js<br>Источник: evidence/newman-results.json<br>Это отчёт Newman, а не снимок Collection Runner в Postman.</p><table><tr><th>Запрос</th><th>HTTP</th><th>Результат</th></tr>${evidence.map(x => `<tr><td>${x.name.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</td><td>${x.status}</td><td class="ok">PASS</td></tr>`).join('')}</table>`;
    fs.writeFileSync(path.join(root, 'evidence/newman-report.html'), resultsHtml);
    await page.setContent(resultsHtml);
    await page.screenshot({ path: path.join(root, 'screenshots/newman-results.png'), fullPage: true });
    console.log(`${evidence.length} browser requests and screenshots saved`);
  } finally {
    if (browser) await browser.close();
    await Promise.all(servers.map(s => new Promise(resolve => s.close(resolve))));
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
