const express = require('express');
const { employees, tasks } = require('./data');

function createApp() {
  const app = express();
  app.disable('x-powered-by');

  // Общая проверка применяется и к сотруднику, и к его задачам.
  function findEmployee(req, res, next) {
    const raw = req.params.id;
    if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
      return res.status(400).json({ error: 'ID должен быть положительным целым числом' });
    }
    req.employee = employees.find(employee => employee.id === Number(raw));
    if (!req.employee) return res.status(404).json({ error: 'Сотрудник не найден' });
    next();
  }

  // /items - общий путь задания, /employees - путь варианта 8.
  app.get(['/items', '/employees'], (req, res) => {
    res.json({ count: employees.length, items: employees });
  });
  app.get(['/items/:id/tasks', '/employees/:id/tasks'], findEmployee, (req, res) => {
    const items = tasks.filter(task => task.employeeId === req.employee.id);
    res.json({ employeeId: req.employee.id, count: items.length, tasks: items });
  });
  app.get(['/items/:id', '/employees/:id'], findEmployee, (req, res) => {
    res.json(req.employee);
  });
  app.get(['/departments/:dept/items', '/departments/:dept/employees'], (req, res) => {
    const department = req.params.dept.trim();
    if (!department) return res.status(400).json({ error: 'Название отдела не должно быть пустым' });
    const items = employees.filter(employee => employee.department.toLowerCase() === department.toLowerCase());
    res.json({ department, count: items.length, items });
  });
  app.use((req, res) => res.status(404).json({ error: 'Маршрут не найден' }));
  // Express сообщает об ошибке декодирования URL через URIError.
  app.use((err, req, res, next) => {
    if (err instanceof URIError) return res.status(400).json({ error: 'Некорректное кодирование URL' });
    console.error(err);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  });
  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createApp().listen(port, '127.0.0.1', () => console.log(`Сотрудники: http://127.0.0.1:${port}/employees`));
}
module.exports = { createApp };
