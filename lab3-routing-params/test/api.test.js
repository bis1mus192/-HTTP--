const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const cases = require('./cases');
const factories = { individual: require('../app').createApp, practical: require('../practical/app').createApp };

for (const [kind, factory] of Object.entries(factories)) {
  test(kind, async t => {
    const server = factory().listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    for (const spec of cases.filter(c => c.app === kind)) {
      await t.test(spec.name, async () => {
        const response = await fetch(`http://127.0.0.1:${server.address().port}${spec.url}`);
        assert.equal(response.status, spec.status);
        assert.match(response.headers.get('content-type'), /application\/json/);
        const body = await response.json();
        if (spec.check) assert.ok(spec.check(body), JSON.stringify(body));
        if (spec.status >= 400) assert.equal(typeof body.error, 'string');
      });
    }
  });
}
