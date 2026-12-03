# Лабораторная работа №2

**HTTP-методы: обработка GET, POST, PUT, DELETE**

**Студент:** Рождествин Даниил Сергеевич  
**Группа:** ПИЖ-б-о-25-2  
**Вариант:** 8  
**Уровень:** средний (комплект 2)  
**Технология:** Node.js + Express  
**Дата выполнения:** 25 ноября 2026 г.

## Цель работы

Освоить обработку GET, POST, PUT и DELETE, реализовать CRUD для коллекции в памяти, проверку входных данных, поиск, сортировку и постраничный вывод. Научиться проверять API коллекцией Postman и возвращать правильные HTTP-статусы.

## Теоретическое обоснование

CRUD объединяет Create (создание), Read (чтение), Update (обновление), Delete (удаление). Здесь этим операциям соответствуют POST, GET, PUT и DELETE. GET не изменяет данные. Повторный PUT с одинаковым телом оставляет одинаковое состояние ресурса; повторный DELETE оставляет ресурс отсутствующим, хотя первый ответ может быть 204, а следующий 404. POST обычно не идемпотентен: одинаковые запросы создают разные записи.

Сервер отвечает 200 при чтении и обновлении, 201 при создании, 204 при удалении без тела, 400 при неверных данных, 404 при отсутствии ресурса или маршрута. JSON передаёт структурированные данные; express.json() разбирает JSON-тело запроса. Middleware выполняются по порядку, поэтому обработчик неизвестного маршрута размещён после маршрутов, а обработчик ошибок - последним.

Массив хранится в памяти процесса. Изменения доступны всем запросам к этому экземпляру сервера, но теряются при перезапуске. Счётчик nextId увеличивается после успешной валидации и не зависит от длины массива, поэтому удаление не приводит к повторному использованию ID в рамках запуска.

## Подготовка и запуск

Команды выполнять в папке lab2-crud. Требуется Node.js 20 или новее и менеджер пакетов.

~~~powershell
npm install
npm run dev
~~~

Индивидуальное API: http://127.0.0.1:3000/items. Во втором терминале:

~~~powershell
npm run example:dev
~~~

Практический пример: http://127.0.0.1:3001/items. Остановка - Ctrl+C. Запуск без nodemon: npm start и npm run example. Если порт занят, задать PORT в отдельном терминале, например `$env:PORT = "3010"`, и исправить адрес в окружении Postman.

В этой среде использован pnpm; точные зависимости закреплены в pnpm-lock.yaml. Воспроизводимая установка: `pnpm install --frozen-lockfile`; команды npm run можно заменить на pnpm run. Проверено: Express 5.3.0, nodemon 3.1.14, Newman 6.2.3.

## Выполнение практического примера

Пример товаров из методички находится в [practical/app.js](practical/app.js). Порт изменён на 3001 для одновременного запуска с индивидуальным API. Сохранены учебные особенности: DELETE возвращает 200 с удалённым товаром; PUT допускает непереданные поля и оставляет старые значения, хотя в теоретической части описывается полная замена. В индивидуальном задании реализована полная замена. Практический пример имеет минимальную валидацию, как в методичке.

### Код практического сервера

```javascript
const express = require('express');

// Практический пример методички: товары, DELETE с 200 и частичный PUT.
function createApp({ logging = true } = {}) {
  const app = express();
  app.use(express.json());
  if (logging) app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });
  const items = [
    { id: 1, name: 'Товар 1', price: 100, quantity: 5 },
    { id: 2, name: 'Товар 2', price: 200, quantity: 3 },
    { id: 3, name: 'Товар 3', price: 300, quantity: 10 }
  ];
  let nextId = 4;
  app.get('/items', (req, res) => res.json({ count: items.length, items }));
  app.get('/items/:id', (req, res) => {
    const item = items.find(i => i.id === parseInt(req.params.id));
    if (!item) return res.status(404).json({ error: 'Элемент не найден' });
    res.json(item);
  });
  app.post('/items', (req, res) => {
    const { name, price, quantity } = req.body || {};
    if (!name || price === undefined) return res.status(400).json({ error: 'Поля name и price обязательны' });
    const item = { id: nextId++, name, price, quantity: quantity || 0 };
    items.push(item);
    res.status(201).json(item);
  });
  app.put('/items/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const index = items.findIndex(i => i.id === id);
    if (index === -1) return res.status(404).json({ error: 'Элемент не найден' });
    const { name, price, quantity } = req.body || {};
    items[index] = { id, name: name || items[index].name, price: price !== undefined ? price : items[index].price, quantity: quantity !== undefined ? quantity : items[index].quantity };
    res.json(items[index]);
  });
  app.delete('/items/:id', (req, res) => {
    const index = items.findIndex(i => i.id === parseInt(req.params.id));
    if (index === -1) return res.status(404).json({ error: 'Элемент не найден' });
    res.json({ message: 'Элемент удалён', deleted: items.splice(index, 1)[0] });
  });
  app.use((req, res) => res.status(404).json({ error: 'Маршрут не найден' }));
  return app;
}
if (require.main === module) {
  const port = process.env.PORT || 3001;
  createApp().listen(port, '127.0.0.1', () => console.log(`Пример: http://127.0.0.1:${port}`));
}
module.exports = { createApp };
```


### Проверка практического сервера

Скриншоты сделаны в браузерном HTTP-клиенте. Клиент отправляет реальные запросы через локальный прокси. На снимках показаны метод, URL, тело запроса, статус, Content-Type и тело ответа. Временные порты выбраны автоматически для изоляции проверки от уже запущенных серверов. Это браузерные скриншоты, а не интерфейс Postman.

### Example GET All Items

Метод: **GET**. Путь: `/items`. Ожидаемый и полученный статус: **200**.

![Example GET All Items](screenshots/43.png)

### Example GET Item 2

Метод: **GET**. Путь: `/items/2`. Ожидаемый и полученный статус: **200**.

![Example GET Item 2](screenshots/44.png)

### Example POST Create

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **201**.

![Example POST Create](screenshots/45.png)

### Example GET Created

Метод: **GET**. Путь: `/items/4`. Ожидаемый и полученный статус: **200**.

![Example GET Created](screenshots/46.png)

### Example PUT Update

Метод: **PUT**. Путь: `/items/1`. Ожидаемый и полученный статус: **200**.

![Example PUT Update](screenshots/47.png)

### Example DELETE Item 3

Метод: **DELETE**. Путь: `/items/3`. Ожидаемый и полученный статус: **200**.

![Example DELETE Item 3](screenshots/48.png)

### Example GET Deleted 404

Метод: **GET**. Путь: `/items/3`. Ожидаемый и полученный статус: **404**.

![Example GET Deleted 404](screenshots/49.png)

### Example GET Nonexistent 404

Метод: **GET**. Путь: `/items/999`. Ожидаемый и полученный статус: **404**.

![Example GET Nonexistent 404](screenshots/50.png)

### Example PUT Nonexistent 404

Метод: **PUT**. Путь: `/items/999`. Ожидаемый и полученный статус: **404**.

![Example PUT Nonexistent 404](screenshots/51.png)

### Example DELETE Nonexistent 404

Метод: **DELETE**. Путь: `/items/999`. Ожидаемый и полученный статус: **404**.

![Example DELETE Nonexistent 404](screenshots/52.png)

### Example POST Invalid 400

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **400**.

![Example POST Invalid 400](screenshots/53.png)

### Example Unknown route 404

Метод: **GET**. Путь: `/unknown`. Ожидаемый и полученный статус: **404**.

![Example Unknown route 404](screenshots/54.png)


## Выполнение индивидуального задания

Комплект 2, вариант 8: **сотрудники**. Основные поля: id, name, position. Дополнительные: salary, department. Поиск по name. Сохранены обязательные пути /items из методички; /employees и /employees/:id доступны как псевдонимы того же хранилища.

| Метод и путь | Назначение | Успех |
| --- | --- | --- |
| GET /items | Список; search, sort, order, page, limit | 200 |
| GET /items/:id | Сотрудник по ID | 200 |
| POST /items | Создание сотрудника | 201 и Location |
| PUT /items/:id | Полная замена полей сотрудника с сохранением ID | 200 |
| DELETE /items/:id | Удаление сотрудника | 204 без тела |

### Правила валидации и обработки параметров

Все четыре пользовательских поля обязательны при POST и PUT. name, position, department - непустые строки после trim, до 100 символов. salary - конечное число от 0 до 1 000 000 000; строка с числом не принимается. Эти ограничения выбраны для учебного API, поскольку методичка не задаёт точные диапазоны зарплаты и длины строк. ID назначает сервер; неизвестные поля в теле отвергаются.

ID - положительное безопасное целое число. Например, /items/1abc возвращает 400; корректный отсутствующий ID - 404. Некорректный JSON возвращает JSON-ошибку 400. Для тела установлен лимит 100 КБ.

Поиск не учитывает регистр и ищет подстроку имени. Сначала выполняются поиск, затем сортировка, затем пагинация. sort принимает id, name, position, salary, department; order - asc или desc. По умолчанию sort=id, order=asc, page=1, limit=10. page и limit - положительные целые числа; limit не больше 100. Строки сравниваются с русской локалью, числа - арифметически. Одинаковые значения упорядочены по id. Параметры не должны повторяться.

Ответ списка содержит count (число записей на текущей странице), total (число совпадений до пагинации), page, limit и items. Пустой поиск и страница за пределами данных дают 200 с пустым массивом. Сортировка работает с копией, не меняя исходный массив.

Пример создания:

~~~json
{"name":"Даниил Рождествин","position":"Разработчик","salary":85000,"department":"Разработка"}
~~~

### Код индивидуального сервера

```javascript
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
```


### Проверка всех эндпоинтов и ошибок

### GET All Employees

Метод: **GET**. Путь: `/items`. Ожидаемый и полученный статус: **200**.

![GET All Employees](screenshots/01.png)

### GET Employee by ID

Метод: **GET**. Путь: `/items/1`. Ожидаемый и полученный статус: **200**.

![GET Employee by ID](screenshots/02.png)

### GET Search

Метод: **GET**. Путь: `/items?search=%D0%90%D0%9D%D0%9D%D0%90`. Ожидаемый и полученный статус: **200**.

![GET Search](screenshots/03.png)

### GET Sort descending

Метод: **GET**. Путь: `/items?sort=salary&order=desc`. Ожидаемый и полученный статус: **200**.

![GET Sort descending](screenshots/04.png)

### GET Sort ascending

Метод: **GET**. Путь: `/items?sort=salary&order=asc`. Ожидаемый и полученный статус: **200**.

![GET Sort ascending](screenshots/05.png)

### GET Page 2

Метод: **GET**. Путь: `/items?page=2&limit=2`. Ожидаемый и полученный статус: **200**.

![GET Page 2](screenshots/06.png)

### GET Combined query

Метод: **GET**. Путь: `/items?search=%D0%B0&sort=salary&order=asc&page=1&limit=1`. Ожидаемый и полученный статус: **200**.

![GET Combined query](screenshots/07.png)

### GET Empty search

Метод: **GET**. Путь: `/items?search=%D0%BD%D0%B5%D1%82%D1%81%D0%BE%D0%B2%D0%BF%D0%B0%D0%B4%D0%B5%D0%BD%D0%B8%D0%B9`. Ожидаемый и полученный статус: **200**.

![GET Empty search](screenshots/08.png)

### GET Beyond last page

Метод: **GET**. Путь: `/items?page=99`. Ожидаемый и полученный статус: **200**.

![GET Beyond last page](screenshots/09.png)

### POST Create Employee

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **201**.

![POST Create Employee](screenshots/10.png)

### GET Created Employee

Метод: **GET**. Путь: `/items/4`. Ожидаемый и полученный статус: **200**.

![GET Created Employee](screenshots/11.png)

### PUT Replace Employee

Метод: **PUT**. Путь: `/items/4`. Ожидаемый и полученный статус: **200**.

![PUT Replace Employee](screenshots/12.png)

### PUT Repeat replacement

Метод: **PUT**. Путь: `/items/4`. Ожидаемый и полученный статус: **200**.

![PUT Repeat replacement](screenshots/13.png)

### GET Updated Employee

Метод: **GET**. Путь: `/items/4`. Ожидаемый и полученный статус: **200**.

![GET Updated Employee](screenshots/14.png)

### PUT Missing fields

Метод: **PUT**. Путь: `/items/4`. Ожидаемый и полученный статус: **400**.

![PUT Missing fields](screenshots/15.png)

### GET Unchanged after invalid PUT

Метод: **GET**. Путь: `/items/4`. Ожидаемый и полученный статус: **200**.

![GET Unchanged after invalid PUT](screenshots/16.png)

### DELETE Employee

Метод: **DELETE**. Путь: `/items/4`. Ожидаемый и полученный статус: **204**.

![DELETE Employee](screenshots/17.png)

### GET Deleted Employee 404

Метод: **GET**. Путь: `/items/4`. Ожидаемый и полученный статус: **404**.

![GET Deleted Employee 404](screenshots/18.png)

### DELETE Again 404

Метод: **DELETE**. Путь: `/items/4`. Ожидаемый и полученный статус: **404**.

![DELETE Again 404](screenshots/19.png)

### PUT Nonexistent 404

Метод: **PUT**. Путь: `/items/999999`. Ожидаемый и полученный статус: **404**.

![PUT Nonexistent 404](screenshots/20.png)

### GET Nonexistent 404

Метод: **GET**. Путь: `/items/999999`. Ожидаемый и полученный статус: **404**.

![GET Nonexistent 404](screenshots/21.png)

### GET Unknown route 404

Метод: **GET**. Путь: `/unknown`. Ожидаемый и полученный статус: **404**.

![GET Unknown route 404](screenshots/22.png)

### POST Missing fields 400

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **400**.

![POST Missing fields 400](screenshots/23.png)

### POST Invalid type 400

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **400**.

![POST Invalid type 400](screenshots/24.png)

### POST Negative salary 400

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **400**.

![POST Negative salary 400](screenshots/25.png)

### POST Blank name 400

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **400**.

![POST Blank name 400](screenshots/26.png)

### POST Null 400

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **400**.

![POST Null 400](screenshots/27.png)

### POST Array 400

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **400**.

![POST Array 400](screenshots/28.png)

### POST Client ID 400

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **400**.

![POST Client ID 400](screenshots/29.png)

### POST Malformed JSON 400

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **400**.

![POST Malformed JSON 400](screenshots/30.png)

### GET Invalid page=0

Метод: **GET**. Путь: `/items?page=0`. Ожидаемый и полученный статус: **400**.

![GET Invalid page=0](screenshots/31.png)

### GET Invalid limit=-1

Метод: **GET**. Путь: `/items?limit=-1`. Ожидаемый и полученный статус: **400**.

![GET Invalid limit=-1](screenshots/32.png)

### GET Invalid limit=101

Метод: **GET**. Путь: `/items?limit=101`. Ожидаемый и полученный статус: **400**.

![GET Invalid limit=101](screenshots/33.png)

### GET Invalid sort=password

Метод: **GET**. Путь: `/items?sort=password`. Ожидаемый и полученный статус: **400**.

![GET Invalid sort=password](screenshots/34.png)

### GET Invalid order=wrong

Метод: **GET**. Путь: `/items?order=wrong`. Ожидаемый и полученный статус: **400**.

![GET Invalid order=wrong](screenshots/35.png)

### GET Invalid page=1.5

Метод: **GET**. Путь: `/items?page=1.5`. Ожидаемый и полученный статус: **400**.

![GET Invalid page=1.5](screenshots/36.png)

### GET Invalid search=a&search=b

Метод: **GET**. Путь: `/items?search=a&search=b`. Ожидаемый и полученный статус: **400**.

![GET Invalid search=a&search=b](screenshots/37.png)

### GET Invalid ID 400

Метод: **GET**. Путь: `/items/1abc`. Ожидаемый и полученный статус: **400**.

![GET Invalid ID 400](screenshots/38.png)

### POST Zero salary

Метод: **POST**. Путь: `/items`. Ожидаемый и полученный статус: **201**.

![POST Zero salary](screenshots/39.png)

### GET Employees alias

Метод: **GET**. Путь: `/employees/5`. Ожидаемый и полученный статус: **200**.

![GET Employees alias](screenshots/40.png)

### DELETE Zero salary cleanup

Метод: **DELETE**. Путь: `/items/5`. Ожидаемый и полученный статус: **204**.

![DELETE Zero salary cleanup](screenshots/41.png)

### GET Final list

Метод: **GET**. Путь: `/items`. Ожидаемый и полученный статус: **200**.

![GET Final list](screenshots/42.png)


## Postman и автоматическая проверка

Готовы [коллекция v2.1](postman/Lab2_CRUD_API.postman_collection.json) и [окружение Local Development](postman/Local_Development.postman_environment.json). Коллекция содержит две папки: Employees и Items. Для каждого запроса сохранены тело, заголовки и тестовый скрипт. Созданный ID запоминается в переменной коллекции; запросы чтения, замены и удаления используют эту переменную.

Для запуска в Postman:

1. Запустить оба сервера на портах 3000 и 3001.
2. Через Import импортировать оба JSON-файла из postman.
3. Выбрать окружение Local Development. base_url указывает на индивидуальный API, example_url - на практический пример.
4. Открыть коллекцию и выполнить Run collection сверху вниз, одна итерация.
5. У отдельных запросов открыть Scripts → Post-response (в старых версиях Tests), отправить запрос и проверить Test Results.
6. Для повторного полного запуска перезапустить оба сервера: практический сценарий обновляет товар 1 и удаляет товар 3.

Коллекция фактически выполнена через Newman, консольный запускатель коллекций Postman. В этой работе нет скриншотов настольного Postman, вкладки Test Results или его Collection Runner. Дополнительная инструкция требует именно эти снимки; при строгой сдаче по ней их нужно добавить после запуска коллекции в Postman. Представленные ниже результаты относятся к реальному запуску Newman и не выданы за интерфейс Postman.

~~~powershell
npm run postman:test
npm test
~~~

postman:test сам создаёт изолированные серверы на свободных портах и закрывает их после проверки. Результат: **54 запросов, 165 проверок, 0 ошибок**. Проверены статусы, тип ответа, поля данных, последовательность CRUD, сохранение результата через GET, ошибки валидации, повторный PUT, повторный DELETE, отсутствие переиспользования ID, допустимая зарплата 0 и восстановление числа сотрудников после удаления тестовых записей.

![Результаты Newman](screenshots/newman-results.png)

Полные результаты: [JSON Newman](evidence/newman-results.json), [краткая сводка](evidence/summary.json), [консольный вывод](evidence/newman-console.txt), [HTML-отчёт](evidence/newman-report.html), [ответы браузерных запросов](evidence/browser-results.json).

Отдельный тест создаёт сотрудника, проверяет 4 записи, завершает сервер, создаёт новый экземпляр и получает 3 исходные записи и 404 для временного ID. Дополнительно он проверяет, что сортировка не меняет порядок хранилища и что строка длиннее 100 символов отвергается. Результат: [restart-results.json](evidence/restart-results.json).

## Ответы на контрольные вопросы среднего уровня

1. **В чём разница между PUT и PATCH?** PUT заменяет представление ресурса целиком, PATCH меняет только указанные части. В индивидуальном API PUT требует все четыре поля; PATCH не входит в средний уровень.
2. **Как реализовать поиск?** Получить req.query.search, привести строку и имя к одному регистру, применить filter и includes. Поиск выполняется до пагинации.
3. **Как реализовать сортировку?** Проверить имя поля и порядок по списку допустимых значений. Для чисел использовать разность, для строк localeCompare. Сортировать копию массива.
4. **Как реализовать пагинацию?** Проверить page и limit, вычислить start=(page-1)*limit и вернуть slice(start,start+limit). total вычислить до slice.
5. **Как валидировать входные данные?** Проверять тип объекта, наличие всех полей, типы значений и их диапазоны. Для зарплаты использовать typeof salary === 'number', Number.isFinite и сравнение с допустимыми границами.
6. **Какие коды используются при ошибках валидации?** 400 Bad Request для неверного тела, типов, значений, параметров и синтаксиса JSON. Отсутствие существующего ресурса обозначается 404.
7. **Как вернуть 204?** Вызвать res.status(204).end(). Тело JSON при этом не отправляется.
8. **Чем отличаются res.json() и res.send()?** res.json() сериализует значение в JSON и задаёт соответствующий Content-Type. res.send() отправляет тело разных типов; для объектов Express также формирует JSON, а для строки обычно HTML.
9. **Как избежать повторяющихся ID?** Использовать отдельный монотонный счётчик nextId; увеличивать после валидации и не уменьшать при удалении. items.length+1 ненадёжен после удаления элементов.
10. **Что делает express.json()?** Разбирает тело подходящего запроса Content-Type: application/json и помещает результат в req.body. Без парсера JSON-тело не будет разобрано. Некорректный JSON вызывает ошибку, которую обрабатывает middleware ошибок.

## Вывод

Реализованы учебный CRUD товаров и индивидуальный CRUD сотрудников варианта 8 среднего уровня. В индивидуальном API работают строгая валидация, поиск по имени, сортировка, пагинация и необходимые статусы. Коллекция Postman проверена Newman: все 165 проверок прошли. Получены браузерные скриншоты 54 запросов и подтверждено восстановление исходных данных после перезапуска. При выполнении устранено различие между примером с DELETE 200 и требованием среднего уровня DELETE 204; для индивидуального API также реализована полная замена PUT. Для выполнения дополнительных требований именно к интерфейсу Postman остаётся добавить снимки Test Results и Collection Runner.

## Использованные источники

1. «Лабораторная работа2 (2).pdf», предоставленная методичка: практический пример, комплект 2, вариант 8, требования к отчёту.
2. «Инструкция по настройке Postman для лаб2.pdf», предоставленная инструкция: коллекции, окружения, тесты и экспорт v2.1.
3. [Express 5 - API Reference](https://expressjs.com/en/5x/api/).
4. [Postman - Newman CLI Overview](https://learning.postman.com/docs/reference/newman-cli/command-line-integration-with-newman/).
5. [MDN - PUT](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PUT).
