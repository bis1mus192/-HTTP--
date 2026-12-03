const fs = require('node:fs');
const path = require('node:path');
const employee = { name: 'Даниил Рождествин', position: 'Разработчик', salary: 85000, department: 'Разработка' };
const updated = { name: 'Даниил Рождествин', position: 'Старший разработчик', salary: 100000, department: 'Разработка' };
function request(name, method, url, status, body, checks = []) {
  const script = [`pm.test('HTTP ${status}', () => pm.response.to.have.status(${status}));`];
  if (status === 204) script.push("pm.test('Пустое тело 204', () => pm.expect(pm.response.text()).to.eql(''));");
  else {
    script.push("pm.test('JSON Content-Type', () => pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json'));", 'var data = pm.response.json();');
    if (status >= 400) script.push("pm.test('Описание ошибки', () => pm.expect(data.error).to.be.a('string').and.not.empty);");
  }
  script.push(...checks);
  return { name, request: { method, header: body === undefined ? [] : [{ key: 'Content-Type', value: 'application/json' }], url, ...(body === undefined ? {} : { body: { mode: 'raw', raw: typeof body === 'string' ? body : JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } } }) }, event: [{ listen: 'test', script: { type: 'text/javascript', exec: script } }] };
}
const eq = (expr, expected, label) => `pm.test('${label}', () => pm.expect(${expr}).to.eql(${JSON.stringify(expected)}));`;
const individual = [
  request('GET All Employees', 'GET', '{{base_url}}/items', 200, undefined, [eq('data.total', 3, 'Три начальные записи'), eq('data.count', 3, 'Три записи на странице')]),
  request('GET Employee by ID', 'GET', '{{base_url}}/items/1', 200, undefined, [eq('data.name', 'Анна Иванова', 'Найдена Анна')]),
  request('GET Search', 'GET', '{{base_url}}/items?search=АННА', 200, undefined, [eq('data.total', 1, 'Поиск без учёта регистра'), eq('data.items[0].id', 1, 'Совпадение по имени')]),
  request('GET Sort descending', 'GET', '{{base_url}}/items?sort=salary&order=desc', 200, undefined, [eq('data.items.map(x => x.salary)', [90000, 80000, 70000], 'Зарплаты по убыванию')]),
  request('GET Sort ascending', 'GET', '{{base_url}}/items?sort=salary&order=asc', 200, undefined, [eq('data.items.map(x => x.salary)', [70000, 80000, 90000], 'Зарплаты по возрастанию')]),
  request('GET Page 2', 'GET', '{{base_url}}/items?page=2&limit=2', 200, undefined, [eq('data.items.map(x => x.id)', [3], 'Вторая страница'), eq('data.total', 3, 'Общее число до пагинации')]),
  request('GET Combined query', 'GET', '{{base_url}}/items?search=а&sort=salary&order=asc&page=1&limit=1', 200, undefined, [eq('data.items[0].id', 2, 'Фильтр затем сортировка затем страница')]),
  request('GET Empty search', 'GET', '{{base_url}}/items?search=нетсовпадений', 200, undefined, [eq('data.items', [], 'Пустой результат')]),
  request('GET Beyond last page', 'GET', '{{base_url}}/items?page=99', 200, undefined, [eq('data.items', [], 'Пустая страница')]),
  request('POST Create Employee', 'POST', '{{base_url}}/items', 201, employee, ["pm.collectionVariables.set('employee_id', data.id);", eq('data.name', employee.name, 'Данные сохранены'), "pm.test('Location созданного ресурса', () => pm.expect(pm.response.headers.get('Location')).to.eql('/items/' + data.id));"]),
  request('GET Created Employee', 'GET', '{{base_url}}/items/{{employee_id}}', 200, undefined, [eq('data.salary', 85000, 'Создание подтверждено GET')]),
  request('PUT Replace Employee', 'PUT', '{{base_url}}/items/{{employee_id}}', 200, updated, [eq('data.position', updated.position, 'Должность обновлена'), eq('data.salary', 100000, 'Зарплата обновлена')]),
  request('PUT Repeat replacement', 'PUT', '{{base_url}}/items/{{employee_id}}', 200, updated, [eq('data.salary', 100000, 'Идемпотентность PUT')]),
  request('GET Updated Employee', 'GET', '{{base_url}}/items/{{employee_id}}', 200, undefined, [eq('data.salary', 100000, 'Обновление подтверждено GET')]),
  request('PUT Missing fields', 'PUT', '{{base_url}}/items/{{employee_id}}', 400, { salary: 1 }),
  request('GET Unchanged after invalid PUT', 'GET', '{{base_url}}/items/{{employee_id}}', 200, undefined, [eq('data.salary', 100000, 'Невалидный PUT не изменил запись')]),
  request('DELETE Employee', 'DELETE', '{{base_url}}/items/{{employee_id}}', 204),
  request('GET Deleted Employee 404', 'GET', '{{base_url}}/items/{{employee_id}}', 404),
  request('DELETE Again 404', 'DELETE', '{{base_url}}/items/{{employee_id}}', 404),
  request('PUT Nonexistent 404', 'PUT', '{{base_url}}/items/999999', 404, updated),
  request('GET Nonexistent 404', 'GET', '{{base_url}}/items/999999', 404),
  request('GET Unknown route 404', 'GET', '{{base_url}}/unknown', 404),
  request('POST Missing fields 400', 'POST', '{{base_url}}/items', 400, {}),
  request('POST Invalid type 400', 'POST', '{{base_url}}/items', 400, { ...employee, salary: '85000' }),
  request('POST Negative salary 400', 'POST', '{{base_url}}/items', 400, { ...employee, salary: -1 }),
  request('POST Blank name 400', 'POST', '{{base_url}}/items', 400, { ...employee, name: '   ' }),
  request('POST Null 400', 'POST', '{{base_url}}/items', 400, 'null'),
  request('POST Array 400', 'POST', '{{base_url}}/items', 400, []),
  request('POST Client ID 400', 'POST', '{{base_url}}/items', 400, { ...employee, id: 1 }),
  request('POST Malformed JSON 400', 'POST', '{{base_url}}/items', 400, '{"name":'),
  ...['page=0', 'limit=-1', 'limit=101', 'sort=password', 'order=wrong', 'page=1.5', 'search=a&search=b'].map(query => request(`GET Invalid ${query}`, 'GET', `{{base_url}}/items?${query}`, 400)),
  request('GET Invalid ID 400', 'GET', '{{base_url}}/items/1abc', 400),
  request('POST Zero salary', 'POST', '{{base_url}}/items', 201, { ...employee, salary: 0 }, ["pm.collectionVariables.set('zero_id', data.id);", eq('data.salary', 0, 'Нулевая зарплата допустима'), "pm.test('ID не переиспользуется', () => pm.expect(data.id).to.be.above(Number(pm.collectionVariables.get('employee_id'))));"]),
  request('GET Employees alias', 'GET', '{{base_url}}/employees/{{zero_id}}', 200, undefined, [eq('data.salary', 0, 'Псевдоним использует общее хранилище')]),
  request('DELETE Zero salary cleanup', 'DELETE', '{{base_url}}/items/{{zero_id}}', 204),
  request('GET Final list', 'GET', '{{base_url}}/items', 200, undefined, [eq('data.total', 3, 'Исходное количество восстановлено')])
];
const practical = [
  request('Example GET All Items', 'GET', '{{example_url}}/items', 200, undefined, [eq('data.count', 3, 'Три товара')]),
  request('Example GET Item 2', 'GET', '{{example_url}}/items/2', 200, undefined, [eq('data.price', 200, 'Цена товара 2')]),
  request('Example POST Create', 'POST', '{{example_url}}/items', 201, { name: 'Новый товар', price: 500, quantity: 7 }, ["pm.collectionVariables.set('item_id', data.id);", eq('data.quantity', 7, 'Товар создан')]),
  request('Example GET Created', 'GET', '{{example_url}}/items/{{item_id}}', 200),
  request('Example PUT Update', 'PUT', '{{example_url}}/items/1', 200, { name: 'Обновлённый товар', price: 150, quantity: 20 }, [eq('data.price', 150, 'Цена обновлена')]),
  request('Example DELETE Item 3', 'DELETE', '{{example_url}}/items/3', 200, undefined, [eq('data.deleted.id', 3, 'Удалён товар 3')]),
  request('Example GET Deleted 404', 'GET', '{{example_url}}/items/3', 404),
  request('Example GET Nonexistent 404', 'GET', '{{example_url}}/items/999', 404),
  request('Example PUT Nonexistent 404', 'PUT', '{{example_url}}/items/999', 404, { price: 1 }),
  request('Example DELETE Nonexistent 404', 'DELETE', '{{example_url}}/items/999', 404),
  request('Example POST Invalid 400', 'POST', '{{example_url}}/items', 400, {}),
  request('Example Unknown route 404', 'GET', '{{example_url}}/unknown', 404)
];
const collection = { info: { name: 'Lab2 CRUD API - вариант 8', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json', description: 'Запускать сверху вниз на свежезапущенных серверах. Сотрудники: средний уровень; товары: практический пример.' }, variable: [{ key: 'base_url', value: 'http://127.0.0.1:3000' }, { key: 'example_url', value: 'http://127.0.0.1:3001' }], item: [{ name: 'Employees - вариант 8', item: individual }, { name: 'Items - практический пример', item: practical }] };
fs.mkdirSync(path.join(__dirname, '../postman'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../postman/Lab2_CRUD_API.postman_collection.json'), JSON.stringify(collection, null, 2));
fs.writeFileSync(path.join(__dirname, '../postman/Local_Development.postman_environment.json'), JSON.stringify({ name: 'Local Development', values: collection.variable.map(x => ({ ...x, enabled: true, type: 'default' })), _postman_variable_scope: 'environment' }, null, 2));
console.log(`${individual.length + practical.length} запросов`);
