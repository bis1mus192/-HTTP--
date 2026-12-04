# Отчёт по лабораторной работе №3

**Маршрутизация, параметры пути и query-параметры**

| Сведения | Значение |
| --- | --- |
| Студент | Рождествин Даниил Сергеевич |
| Группа | ПИЖ-б-о-25-2 |
| Вариант | 8 - сотрудники |
| Уровень | Базовый |
| Технология | Node.js, Express 5, JavaScript |

## Цель работы

Изучить маршрутизацию, передачу параметров через URL и различия между req.params, req.query и req.body. Создать маршруты списка, одного элемента, вложенного ресурса и категории, научиться проверять параметры и возвращать корректные HTTP-коды.

## Теоретическое обоснование

Маршрутизация связывает HTTP-метод и путь запроса с обработчиком. В Express маршрут объявляется методом app.get(path, handler). Именованные сегменты URL доступны в req.params: в /employees/1 значение id равно строке "1". Обработчики проверяются в порядке объявления; общий обработчик неизвестных адресов располагается после маршрутов.

req.params содержит значения сегментов пути; req.query - параметры после знака вопроса; req.body - разобранное тело запроса при подключённом соответствующем middleware. В базовом задании используются параметры пути. Название лабораторной включает query-параметры, однако поиск, сортировка и пагинация относятся к среднему уровню.

Вложенный маршрут /employees/:id/tasks отражает принадлежность задач сотруднику. Перед поиском ID проверяется целиком и преобразуется в число. Неправильный формат даёт 400 Bad Request, отсутствие сотрудника - 404 Not Found. У существующего сотрудника без задач возвращается успешный ответ с пустым массивом. Аналогично обрабатывается отдел без сотрудников.

## Выполнение практического примера

Выполнена базовая часть примера с городами: список, город по ID, площадь и города страны. Добавлена одинаковая проверка ID для города и площади. Средние и продвинутые маршруты не включены.

Команды из папки lab3-routing-params:

```powershell
npm ci
npm run example:dev
```

Сервер запускается на 127.0.0.1:3001. Для обычного запуска: npm run example. Остановка: Ctrl+C.


### practical/app.js

```javascript
const express = require('express');

// Практический пример методички: только базовые маршруты.
function createApp() {
  const app = express();
  const cities = [
    { id: 1, name: 'Москва', population: 13000000, country: 'Россия', area: 2561 },
    { id: 2, name: 'Санкт-Петербург', population: 5600000, country: 'Россия', area: 1439 },
    { id: 3, name: 'Новосибирск', population: 1600000, country: 'Россия', area: 505 },
    { id: 4, name: 'Екатеринбург', population: 1500000, country: 'Россия', area: 1112 },
    { id: 5, name: 'Казань', population: 1250000, country: 'Россия', area: 425 }
  ];
  function findCity(req, res, next) {
    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(Number(req.params.id))) {
      return res.status(400).json({ error: 'ID должен быть положительным целым числом' });
    }
    req.city = cities.find(city => city.id === Number(req.params.id));
    if (!req.city) return res.status(404).json({ error: 'Город не найден' });
    next();
  }
  app.get('/cities', (req, res) => res.json({ count: cities.length, cities }));
  app.get('/cities/:id/area', findCity, (req, res) => {
    res.json({ city: req.city.name, area: req.city.area, unit: 'км²' });
  });
  app.get('/cities/:id', findCity, (req, res) => res.json(req.city));
  app.get('/countries/:country/cities', (req, res) => {
    const country = req.params.country;
    const items = cities.filter(city => city.country.toLowerCase() === country.toLowerCase());
    res.json({ country, count: items.length, cities: items });
  });
  app.use((req, res) => res.status(404).json({ error: 'Маршрут не найден' }));
  app.use((err, req, res, next) => {
    if (err instanceof URIError) return res.status(400).json({ error: 'Некорректное кодирование URL' });
    console.error(err);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  });
  return app;
}
if (require.main === module) {
  const port = process.env.PORT || 3001;
  createApp().listen(port, '127.0.0.1', () => console.log(`Города: http://127.0.0.1:${port}/cities`));
}
module.exports = { createApp };
```

### Проверка практического примера

Ниже настоящие скриншоты браузерного HTTP-клиента. В каждом кадре отображаются GET-адрес, HTTP-статус, тип содержимого и тело ответа. Скрипт отправляет запрос к работающему локальному Express-серверу через локальный прокси. Порт на скриншоте выбирается автоматически, чтобы не конфликтовать с другими серверами.

### Все города

GET `/cities` - ожидаемый и полученный статус **200**.

![Все города](screenshots/cities-all.png)

### Город по ID

GET `/cities/1` - ожидаемый и полученный статус **200**.

![Город по ID](screenshots/city-by-id.png)

### Площадь города

GET `/cities/1/area` - ожидаемый и полученный статус **200**.

![Площадь города](screenshots/city-area.png)

### Города страны

GET `/countries/%D0%A0%D0%BE%D1%81%D1%81%D0%B8%D1%8F/cities` - ожидаемый и полученный статус **200**.

![Города страны](screenshots/country-cities.png)

### Страна без городов

GET `/countries/%D0%9A%D0%B0%D0%BD%D0%B0%D0%B4%D0%B0/cities` - ожидаемый и полученный статус **200**.

![Страна без городов](screenshots/country-empty.png)

### Нечисловой ID города

GET `/cities/abc` - ожидаемый и полученный статус **400**.

![Нечисловой ID города](screenshots/city-400.png)

### Отсутствующий город

GET `/cities/999` - ожидаемый и полученный статус **404**.

![Отсутствующий город](screenshots/city-404.png)

### Нечисловой ID площади

GET `/cities/abc/area` - ожидаемый и полученный статус **400**.

![Нечисловой ID площади](screenshots/area-400.png)

### Площадь отсутствующего города

GET `/cities/999/area` - ожидаемый и полученный статус **404**.

![Площадь отсутствующего города](screenshots/area-404.png)

### Неизвестный маршрут примера

GET `/anything-else` - ожидаемый и полученный статус **404**.

![Неизвестный маршрут примера](screenshots/practical-404.png)

## Выполнение индивидуального задания

Использованы сотрудники из лабораторной №2: id, name, position, salary, department. Вариант 8 требует вложенный ресурс tasks и категорию departments. Реализованы четыре типа маршрутов и их общие псевдонимы /items. Названия отделов сравниваются без учёта регистра. Данные read-only, дополнительных CRUD-операций в этой работе нет.

| Требование | Реализация |
| --- | --- |
| Все элементы | GET /employees, GET /items |
| Один элемент | GET /employees/:id, GET /items/:id |
| Вложенный ресурс | GET /employees/:id/tasks, GET /items/:id/tasks |
| Элементы категории | GET /departments/:dept/employees, GET /departments/:dept/items |
| Невалидный ID | 400 и JSON с пояснением |
| Отсутствующий элемент | 404 и JSON с пояснением |
| Автоперезапуск | npm run dev, nodemon наблюдает app.js и data.js |

```powershell
npm ci
npm run dev
```

Сервер запускается на 127.0.0.1:3000. Для обычного запуска: npm start. Для проверки открыть http://127.0.0.1:3000/employees. Остановка: Ctrl+C.


### data.js

```javascript
// Сотрудники и поля сохранены из лабораторной №2, вариант 8.
const employees = [
  { id: 1, name: 'Анна Иванова', position: 'Разработчик', salary: 90000, department: 'Разработка' },
  { id: 2, name: 'Иван Петров', position: 'Тестировщик', salary: 70000, department: 'Качество' },
  { id: 3, name: 'Мария Соколова', position: 'Аналитик', salary: 80000, department: 'Аналитика' }
];

const tasks = [
  { id: 1, employeeId: 1, title: 'Реализовать маршруты API', done: true },
  { id: 2, employeeId: 1, title: 'Подготовить документацию', done: false },
  { id: 3, employeeId: 2, title: 'Проверить ответы 400 и 404', done: false }
];

module.exports = { employees, tasks };
```


### app.js

```javascript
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
```

### Настройка запуска

```json
{
  "name": "lab3-routing-params",
  "version": "1.0.0",
  "private": true,
  "description": "Лабораторная работа 3: вариант 8, базовый уровень",
  "engines": { "node": ">=20" },
  "scripts": {
    "start": "node app.js",
    "dev": "nodemon --watch app.js --watch data.js app.js",
    "example": "node practical/app.js",
    "example:dev": "nodemon --watch practical/app.js practical/app.js",
    "test": "node --test test/api.test.js",
    "test:restart": "node scripts/check-restart.js",
    "evidence": "node scripts/evidence.js",
    "report": "node scripts/build-report.js"
  },
  "dependencies": { "express": "5.1.0" },
  "devDependencies": { "nodemon": "3.1.10", "playwright": "1.51.1" }
}
```

### Проверка индивидуального задания

### Все сотрудники

GET `/employees` - ожидаемый и полученный статус **200**.

![Все сотрудники](screenshots/employees-all.png)

### Сотрудник по ID

GET `/employees/1` - ожидаемый и полученный статус **200**.

![Сотрудник по ID](screenshots/employee-by-id.png)

### Задачи сотрудника

GET `/employees/1/tasks` - ожидаемый и полученный статус **200**.

![Задачи сотрудника](screenshots/employee-tasks.png)

### Сотрудник без задач

GET `/employees/3/tasks` - ожидаемый и полученный статус **200**.

![Сотрудник без задач](screenshots/employee-empty-tasks.png)

### Сотрудники отдела

GET `/departments/%D0%A0%D0%B0%D0%B7%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D0%BA%D0%B0/employees` - ожидаемый и полученный статус **200**.

![Сотрудники отдела](screenshots/department-employees.png)

### Регистр названия отдела

GET `/departments/%D1%80%D0%90%D0%B7%D0%A0%D0%B0%D0%91%D0%BE%D0%A2%D0%BA%D0%90/employees` - ожидаемый и полученный статус **200**.

![Регистр названия отдела](screenshots/department-case.png)

### Отдел без сотрудников

GET `/departments/%D0%9F%D1%80%D0%BE%D0%B4%D0%B0%D0%B6%D0%B8/employees` - ожидаемый и полученный статус **200**.

![Отдел без сотрудников](screenshots/department-empty.png)

### Нечисловой ID

GET `/employees/abc` - ожидаемый и полученный статус **400**.

![Нечисловой ID](screenshots/employee-400.png)

### Частично числовой ID

GET `/employees/1abc` - ожидаемый и полученный статус **400**.

![Частично числовой ID](screenshots/employee-partial-id.png)

### Нулевой ID

GET `/employees/0` - ожидаемый и полученный статус **400**.

![Нулевой ID](screenshots/employee-zero-id.png)

### Отрицательный ID

GET `/employees/-1` - ожидаемый и полученный статус **400**.

![Отрицательный ID](screenshots/employee-negative-id.png)

### Дробный ID

GET `/employees/1.5` - ожидаемый и полученный статус **400**.

![Дробный ID](screenshots/employee-fractional-id.png)

### Небезопасное целое

GET `/employees/9007199254740992` - ожидаемый и полученный статус **400**.

![Небезопасное целое](screenshots/employee-large-id.png)

### Отсутствующий сотрудник

GET `/employees/999` - ожидаемый и полученный статус **404**.

![Отсутствующий сотрудник](screenshots/employee-404.png)

### Нечисловой ID у задач

GET `/employees/abc/tasks` - ожидаемый и полученный статус **400**.

![Нечисловой ID у задач](screenshots/tasks-400.png)

### Задачи отсутствующего сотрудника

GET `/employees/999/tasks` - ожидаемый и полученный статус **404**.

![Задачи отсутствующего сотрудника](screenshots/tasks-404.png)

### Общий путь списка

GET `/items` - ожидаемый и полученный статус **200**.

![Общий путь списка](screenshots/items-all.png)

### Общий путь элемента

GET `/items/2` - ожидаемый и полученный статус **200**.

![Общий путь элемента](screenshots/item-by-id.png)

### Общий путь задач

GET `/items/2/tasks` - ожидаемый и полученный статус **200**.

![Общий путь задач](screenshots/item-tasks.png)

### Общий путь отдела

GET `/departments/%D0%9A%D0%B0%D1%87%D0%B5%D1%81%D1%82%D0%B2%D0%BE/items` - ожидаемый и полученный статус **200**.

![Общий путь отдела](screenshots/department-items.png)

### Пустое название отдела

GET `/departments/%20/employees` - ожидаемый и полученный статус **400**.

![Пустое название отдела](screenshots/department-400.png)

### Некорректное кодирование URL

GET `/employees/%E0%A4%A` - ожидаемый и полученный статус **400**.

![Некорректное кодирование URL](screenshots/invalid-url.png)

### Неизвестный маршрут

GET `/anything-else` - ожидаемый и полученный статус **404**.

![Неизвестный маршрут](screenshots/unknown-route.png)

### Отсутствующий параметр отдела

GET `/departments//employees` - ожидаемый и полученный статус **404**.

![Отсутствующий параметр отдела](screenshots/missing-department.png)

## Результаты автоматической проверки

Команда npm test выполняет 34 HTTP-сценария для двух серверов. Проверяются JSON-ответы, статусы, содержание списков, принадлежность задач сотруднику, фильтрация по отделу, пустые коллекции, ошибочные ID и неизвестные маршруты. Скрипт npm run evidence независимо отправляет те же запросы из Chromium и сохраняет снимки после проверки ответов.

Браузерная проверка: **34 запросов, 0 ошибок**. Время запуска UTC: 2026-12-04T07:40:12.746Z. Полные ответы: [browser-results.json](evidence/browser-results.json). Лог тестов: [tests.txt](evidence/tests.txt). Проверка перезапуска: [autorestart.txt](evidence/autorestart.txt).

Для Postman приложена [коллекция](Lab3_Routing.postman_collection.json) с 34 запросами и проверками. Скриншоты в отчёте получены в браузере.

## Ответы на контрольные вопросы базового уровня

1. **Что такое маршрутизация?** Сопоставление метода и URL с обработчиком. В Express используется app.get, app.post и другие методы; во Flask - декоратор app.route.
2. **Чем отличаются req.params, req.query и req.body?** params берётся из сегментов пути, query - из строки после ?, body - из тела запроса после его разбора middleware.
3. **Как получить параметр пути?** В Express: req.params.id для /employees/:id. Во Flask: аргумент функции для пути /employees/<int:employee_id>.
4. **Что будет без преобразования ID?** В Express ID является строкой. Строгое сравнение строки "1" с числом 1 вернёт false. Поэтому сначала проверяется формат, затем используется Number.
5. **Как обработать отсутствие параметра?** Объявить отдельный маршрут списка. /employees возвращает список, /employees/:id - элемент. Если обязательного сегмента нет и другого подходящего маршрута нет, возвращается 404.
6. **Что такое вложенный маршрут?** Путь к ресурсу, связанному с родителем. Например, /employees/1/tasks - задачи сотрудника 1. Сначала проверяется существование родителя.
7. **Код при отсутствии ресурса?** 404 Not Found. Пустой список существующей коллекции возвращает 200.
8. **Код при невалидном параметре?** 400 Bad Request с описанием ошибки в JSON.
9. **Как объявить необязательный параметр?** В Express 5 необязательная часть заключается в фигурные скобки, например /employees{/:id}; в Express 4 использовали /employees/:id?. В работе применены отдельные маршруты, поэтому этот синтаксис не требуется.
10. **Почему важен порядок маршрутов?** Обработчики проверяются последовательно. Конкретный /items/stats при его наличии нужно объявлять перед /items/:id, иначе stats будет принят за ID. Общая обработка 404 должна идти после маршрутов.

## Вывод

Выполнен базовый уровень варианта 8: разработано API сотрудников с параметрами пути, задачами и отбором по отделу. Выполнена базовая часть практического примера с городами. Освоены req.params, преобразование ID, вложенные ресурсы и ответы 400/404. Настроен nodemon. Основная особенность проверки - не допускать частичного преобразования строк вроде 1abc в число 1, поэтому вместо одного parseInt используется проверка всей строки. Результаты подтверждены HTTP-тестами и браузерными снимками.

## Использованные источники

- [Express: Routing](https://expressjs.com/en/guide/routing.html).
- [Express 5: API Reference](https://expressjs.com/en/5x/api.html).
- [nodemon: документация](https://github.com/remy/nodemon).
- [Node.js: Test runner](https://nodejs.org/api/test.html).
