// Проверка HTTP-маршрутов и nodemon на временных копиях исходников.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const runs = [];
const results = [];
const temp = fs.mkdtempSync(path.join(root, '.verify-'));
async function waitFor(test, label) {
  for (let i = 0; i < 100; i++) {
    try { if (await test()) return; } catch {}
    await delay(200);
  }
  throw new Error(`Тайм-аут: ${label}`);
}
async function check(base, route, status, validate) {
  const response = await fetch(base + route);
  const body = await response.text();
  assert.equal(response.status, status, route);
  validate(body, response.headers.get('content-type'));
  results.push({ url: base + route, status: response.status, body });
}
async function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.start, 'node app.js');
  assert.equal(pkg.scripts.dev, 'nodemon --watch app.js app.js');
  assert.equal(pkg.scripts.example, 'node practical/app.js');
  assert.equal(pkg.scripts['example:dev'], 'nodemon --watch practical/app.js practical/app.js');
  const sources = ['app.js', 'practical/app.js'];
  for (const [index, source] of sources.entries()) {
    const file = path.join(temp, `server-${index}.js`);
    const original = fs.readFileSync(path.join(root, source), 'utf8');
    fs.writeFileSync(file, original);
    const port = 31980 + index;
    const base = `http://127.0.0.1:${port}`;
    let log = '';
    const child = spawn(process.execPath, [path.join(root, 'node_modules/nodemon/bin/nodemon.js'), '--watch', file, file], {
      cwd: root, env: { ...process.env, PORT: String(port) }, windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe']
    });
    runs.push(child);
    child.stdout.on('data', data => { log += data; });
    child.stderr.on('data', data => { log += data; });
    child.on('error', error => { log += error.message; });
    await waitFor(async () => (await fetch(base)).status === 200, source);
    if (index === 0) {
      await check(base, '/', 200, (body, type) => {
        assert.equal(body, 'Добро пожаловать в API товаров!');
        assert.match(type, /^text\/plain/);
      });
      let products, categories;
      await check(base, '/api/products', 200, (body, type) => {
        assert.match(type, /^application\/json/);
        products = JSON.parse(body); assert.equal(products.length, 3);
      });
      await check(base, '/api/categories', 200, (body, type) => {
        assert.match(type, /^application\/json/);
        categories = JSON.parse(body); assert.equal(categories.length, 2);
      });
      assert.ok(products.every(product => categories.some(category => category.id === product.categoryId)));
      for (const route of ['/anything-else', '/api/products/1', '/api/status']) {
        await check(base, route, 404, (body, type) => {
          assert.equal(body, '{"error":"Not Found"}'); assert.match(type, /^application\/json/);
        });
      }
    } else {
      await check(base, '/', 200, body => assert.equal(body, 'Добро пожаловать на базовый сервер!'));
      await check(base, '/api/status', 200, body => {
        const data = JSON.parse(body); assert.equal(data.status, 'ok'); assert.ok(data.uptime >= 0);
      });
      await check(base, '/api/info', 200, body => assert.deepEqual(JSON.parse(body), { author: 'Student', version: '1.0.0' }));
      for (const id of ['5', '123', 'ivan']) {
        await check(base, `/api/users/${id}`, 200, body => assert.deepEqual(JSON.parse(body), { message: 'Информация о пользователе', userId: id }));
      }
      await check(base, '/anything-else', 404, body => assert.deepEqual(JSON.parse(body), { error: 'Маршрут не найден' }));
    }
    const greeting = index === 0 ? 'Добро пожаловать в API товаров!' : 'Добро пожаловать на базовый сервер!';
    fs.writeFileSync(file, original.replace(greeting, 'reload-check'));
    await waitFor(async () => (await (await fetch(base)).text()) === 'reload-check', `nodemon ${source}`);
    fs.writeFileSync(file, original);
    await waitFor(async () => (await (await fetch(base)).text()) === greeting, `восстановление ${source}`);
    assert.match(log, /restarting due to changes/);
    results.push({ source, automaticRestart: 'PASS', restored: true, log: log.replace(/\x1b\[[0-9;]*m/g, '') });
  }
  console.log(JSON.stringify({ result: 'PASS', checkedAt: new Date().toISOString(), node: process.version, results }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  for (const child of runs) {
    if (process.platform === 'win32') spawnSync('taskkill.exe', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    else child.kill();
  }
  fs.rmSync(temp, { recursive: true, force: true });
});
