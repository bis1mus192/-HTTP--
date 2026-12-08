// Снимки фактических журналов Python/sqlite3; результаты не подменяются.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const escape = s => String(s).replace(/[&<>"']/g,
  c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

(async () => {
  const browser = await chromium.launch({headless: true,
    ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {})});
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}, deviceScaleFactor: 1});
    fs.mkdirSync(path.join(root, 'screenshots'), {recursive: true});
    for (const kind of ['practical', 'individual']) {
      const data = JSON.parse(fs.readFileSync(path.join(root, 'evidence', kind + '.json'), 'utf8'));
      for (const e of data.events) {
        const parameters = e.params.map(p => Array.isArray(p) ? JSON.stringify(p) : JSON.stringify(p)).join('\n');
        let output = e.rows.length ? '<table><tr>' + Object.keys(e.rows[0]).map(k => '<th>'+escape(k)+'</th>').join('') + '</tr>' + e.rows.map(r => '<tr>'+Object.values(r).map(v=>'<td>'+escape(v)+'</td>').join('')+'</tr>').join('') + '</table>' : '<pre>'+(e.sql.trim().toUpperCase().startsWith('SELECT') ? '[]' : 'Изменено строк: '+e.changes)+'</pre>';
        await page.setContent(`<!doctype html><meta charset="utf-8"><style>
          *{box-sizing:border-box}body{margin:0;color:#17283b;background:#eef2f6;font:19px Arial}
          article{padding:28px}header{color:#fff;background:#23384d;padding:25px 28px}
          h1{font-size:26px;margin:0 0 10px}h2{font-size:24px;margin:0 0 20px}
          section{padding:22px;background:white;border:1px solid #ccd5de;margin-top:18px}
          pre{font:18px/1.5 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;margin:10px 0}
          th,td{padding:12px;border-bottom:1px solid #ddd;text-align:left}table{border-collapse:collapse;width:100%;font-size:18px}
          small{font-size:16px;color:#516477}footer{margin-top:20px;color:#516477;font-size:16px}
          </style><div id="capture"><header><h1>ЛР4. SQL и SQLite - вариант 8, базовый уровень</h1>
          Вывод выполнения Python/sqlite3 - ${kind==='individual'?'сотрудники':'практический пример: города'}</header>
          <article><h2>${escape(e.title)}</h2><section><small>SQL</small><pre>${escape(e.sql)}</pre>
          ${e.params.length?'<small>Параметры</small><pre>'+escape(parameters)+'</pre>':''}</section>
          <section><small>Фактический результат</small>${output}</section>
          <footer>SQLite ${escape(data.sqlite)}. Источник: evidence/${kind}.json. Шаг: ${escape(e.key)}.</footer>
          </article></div>`);
        await page.locator('#capture').screenshot({path: path.join(root,'screenshots',kind+'-'+e.key+'.png')});
      }
    }
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
