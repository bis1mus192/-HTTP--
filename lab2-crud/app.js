const express = require('express');

// Фабрика создаёт независимое хранилище для каждого запуска и теста.
function createApp({ logging = true } = {}) {
  const app = express();
  let employees = [
    { id: 1, name: 'Анна Иванова', position: 'Разработчик', salary: 90000, department: 'Разработка' },
    { id: 2, name: 'Иван Петров', position: 'Тестировщик', salary: 70000, department: 'Качество' },
    { id: 3, name: 'Мария Соколова', position: 'Аналитик', salary: 80000, department: 'Аналитика' }
  ];
  let nextId = 4;
  const fields = ['name', 'position', 'salary', 'department'];
  if (logging) app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  function validate(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Тело должно быть JSON-объектом';
    if (Object.keys(body).some(key => !fields.includes(key))) return 'Разрешены только name, position, salary, department';
    for (const key of ['name', 'position', 'department']) {
      if (typeof body[key] !== 'string' || !body[key].trim() || body[key].trim().length > 100) {
        return `Поле ${key}: обязательная непустая строка длиной до 100 символов`;
      }
    }
    if (typeof body.salary !== 'number' || !Number.isFinite(body.salary) || body.salary < 0 || body.salary > 1e9) {
      return 'Поле salary: обязательное число от 0 до 1000000000';
    }
    return null;
  }
  function normalized(body) {
    return { name: body.name.trim(), position: body.position.trim(), salary: body.salary, department: body.department.trim() };
  }
  function findEmployee(req, res, next) {
    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(Number(req.params.id))) {
      return res.status(400).json({ error: 'ID должен быть положительным целым числом' });
    }
    req.employee = employees.find(item => item.id === Number(req.params.id));
    if (!req.employee) return res.status(404).json({ error: 'Сотрудник не найден' });
    next();
  }

  // /items сохранён как обязательный путь методички; /employees - смысловой псевдоним.
  app.get(['/items', '/employees'], (req, res) => {
    const { search = '', sort = 'id', order = 'asc', page = '1', limit = '10' } = req.query;
    if ([search, sort, order, page, limit].some(value => typeof value !== 'string')) {
      return res.status(400).json({ error: 'Параметры должны быть одиночными строками' });
    }
    if (!['id', ...fields].includes(sort) || !['asc', 'desc'].includes(order)) {
      return res.status(400).json({ error: 'Недопустимое поле сортировки или порядок' });
    }
    if (![page, limit].every(value => /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value))) || Number(limit) > 100 || !Number.isSafeInteger((Number(page) - 1) * Number(limit))) {
      return res.status(400).json({ error: 'page и limit - положительные целые числа; limit не больше 100' });
    }
    const filtered = employees.filter(item => item.name.toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru')));
    filtered.sort((a, b) => {
      const cmp = typeof a[sort] === 'number' ? a[sort] - b[sort] : a[sort].localeCompare(b[sort], 'ru');
      return cmp === 0 ? a.id - b.id : cmp * (order === 'desc' ? -1 : 1);
    });
    const start = (Number(page) - 1) * Number(limit);
    const items = filtered.slice(start, start + Number(limit));
    res.json({ count: items.length, total: filtered.length, page: Number(page), limit: Number(limit), items });
  });
  app.get(['/items/:id', '/employees/:id'], findEmployee, (req, res) => res.json(req.employee));
  app.post(['/items', '/employees'], (req, res) => {
    const error = validate(req.body);
    if (error) return res.status(400).json({ error });
    const employee = { id: nextId++, ...normalized(req.body) };
    employees.push(employee);
    res.location(`${req.path}/${employee.id}`).status(201).json(employee);
  });
  app.put(['/items/:id', '/employees/:id'], findEmployee, (req, res) => {
    const error = validate(req.body);
    if (error) return res.status(400).json({ error });
    const employee = { id: req.employee.id, ...normalized(req.body) };
    employees[employees.indexOf(req.employee)] = employee;
    res.json(employee);
  });
  app.delete(['/items/:id', '/employees/:id'], findEmployee, (req, res) => {
    employees = employees.filter(item => item.id !== req.employee.id);
    res.status(204).end();
  });
  app.use((req, res) => res.status(404).json({ error: 'Маршрут не найден' }));
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Некорректный JSON' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Тело запроса слишком большое' });
    if (logging) console.error(err);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  });
  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createApp().listen(port, '127.0.0.1', () => console.log(`Сотрудники: http://127.0.0.1:${port}`));
}
module.exports = { createApp };
