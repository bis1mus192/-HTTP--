const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../app');

test('Данные теряются при перезапуске, сервер выдаёт независимые ID и не меняет хранилище при сортировке', async () => {
  async function session(action) {
    const server = createApp({ logging: false }).listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    try { return await action(`http://127.0.0.1:${server.address().port}`); }
    finally { await new Promise(resolve => server.close(resolve)); }
  }
  const records = [];
  await session(async base => {
    const created = await fetch(base + '/items', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Временный сотрудник', position: 'Стажёр', salary: 0, department: 'Разработка' }) });
    assert.equal(created.status, 201);
    records.push({ phase: 'before-restart', count: (await (await fetch(base + '/items')).json()).total });
    assert.equal(records[0].count, 4);
    await fetch(base + '/items?sort=salary&order=asc');
    assert.deepEqual((await (await fetch(base + '/items')).json()).items.map(x => x.id), [1, 2, 3, 4]);
    const response = await fetch(base + '/items', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'x'.repeat(101), position: 'Стажёр', salary: 1, department: 'Отдел' }) });
    assert.equal(response.status, 400);
  });
  await session(async base => {
    const result = await (await fetch(base + '/items')).json();
    assert.equal(result.total, 3);
    assert.equal((await fetch(base + '/items/4')).status, 404);
    records.push({ phase: 'after-restart', count: result.total });
  });
  fs.mkdirSync(path.join(__dirname, '../evidence'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '../evidence/restart-results.json'), JSON.stringify(records, null, 2));
});
