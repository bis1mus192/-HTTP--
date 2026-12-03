const newman = require('newman');
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../app');
const { createApp: createExample } = require('../practical/app');
const root = path.join(__dirname, '..');
(async () => {
  const servers = [];
  try {
    for (const app of [createApp({ logging: false }), createExample({ logging: false })]) {
      servers.push(await new Promise(resolve => { const server = app.listen(0, '127.0.0.1', () => resolve(server)); }));
    }
    fs.mkdirSync(path.join(root, 'evidence'), { recursive: true });
    const summary = await new Promise((resolve, reject) => newman.run({
      collection: require('../postman/Lab2_CRUD_API.postman_collection.json'),
      envVar: [{ key: 'base_url', value: `http://127.0.0.1:${servers[0].address().port}` }, { key: 'example_url', value: `http://127.0.0.1:${servers[1].address().port}` }],
      reporters: ['cli', 'json'], reporter: { json: { export: path.join(root, 'evidence/newman-results.json') } }
    }, (err, result) => err ? reject(err) : resolve(result)));
    fs.writeFileSync(path.join(root, 'evidence/summary.json'), JSON.stringify({ checkedAt: new Date().toISOString(), requests: summary.run.stats.requests, assertions: summary.run.stats.assertions, failures: summary.run.failures }, null, 2));
    if (summary.run.failures.length) process.exitCode = 1;
  } finally { await Promise.all(servers.map(server => new Promise(resolve => server.close(resolve)))); }
})().catch(err => { console.error(err); process.exitCode = 1; });
