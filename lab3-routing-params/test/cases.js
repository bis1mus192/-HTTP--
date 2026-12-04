const cases = [
  ['employees-all', 'Все сотрудники', '/employees', 200, b => b.count === 3 && b.items[0].name === 'Анна Иванова'],
  ['employee-by-id', 'Сотрудник по ID', '/employees/1', 200, b => b.id === 1 && b.position === 'Разработчик'],
  ['employee-tasks', 'Задачи сотрудника', '/employees/1/tasks', 200, b => b.count === 2 && b.tasks.every(t => t.employeeId === 1)],
  ['employee-empty-tasks', 'Сотрудник без задач', '/employees/3/tasks', 200, b => b.count === 0 && b.tasks.length === 0],
  ['department-employees', 'Сотрудники отдела', '/departments/Разработка/employees', 200, b => b.count === 1 && b.items[0].id === 1],
  ['department-case', 'Регистр названия отдела', '/departments/рАзРаБоТкА/employees', 200, b => b.count === 1],
  ['department-empty', 'Отдел без сотрудников', '/departments/Продажи/employees', 200, b => b.count === 0 && b.items.length === 0],
  ['employee-400', 'Нечисловой ID', '/employees/abc', 400],
  ['employee-partial-id', 'Частично числовой ID', '/employees/1abc', 400],
  ['employee-zero-id', 'Нулевой ID', '/employees/0', 400],
  ['employee-negative-id', 'Отрицательный ID', '/employees/-1', 400],
  ['employee-fractional-id', 'Дробный ID', '/employees/1.5', 400],
  ['employee-large-id', 'Небезопасное целое', '/employees/9007199254740992', 400],
  ['employee-404', 'Отсутствующий сотрудник', '/employees/999', 404],
  ['tasks-400', 'Нечисловой ID у задач', '/employees/abc/tasks', 400],
  ['tasks-404', 'Задачи отсутствующего сотрудника', '/employees/999/tasks', 404],
  ['items-all', 'Общий путь списка', '/items', 200, b => b.count === 3],
  ['item-by-id', 'Общий путь элемента', '/items/2', 200, b => b.id === 2],
  ['item-tasks', 'Общий путь задач', '/items/2/tasks', 200, b => b.count === 1 && b.tasks[0].employeeId === 2],
  ['department-items', 'Общий путь отдела', '/departments/Качество/items', 200, b => b.count === 1 && b.items[0].id === 2],
  ['department-400', 'Пустое название отдела', '/departments/%20/employees', 400],
  ['invalid-url', 'Некорректное кодирование URL', '/employees/%E0%A4%A', 400],
  ['unknown-route', 'Неизвестный маршрут', '/anything-else', 404],
  ['missing-department', 'Отсутствующий параметр отдела', '/departments//employees', 404]
].map(([key, name, url, status, check]) => ({ key, name, url, status, check, app: 'individual' }));

const practical = [
  ['cities-all', 'Все города', '/cities', 200, b => b.count === 5 && b.cities.length === 5],
  ['city-by-id', 'Город по ID', '/cities/1', 200, b => b.name === 'Москва'],
  ['city-area', 'Площадь города', '/cities/1/area', 200, b => b.area === 2561 && b.unit === 'км²'],
  ['country-cities', 'Города страны', '/countries/Россия/cities', 200, b => b.count === 5],
  ['country-empty', 'Страна без городов', '/countries/Канада/cities', 200, b => b.count === 0],
  ['city-400', 'Нечисловой ID города', '/cities/abc', 400],
  ['city-404', 'Отсутствующий город', '/cities/999', 404],
  ['area-400', 'Нечисловой ID площади', '/cities/abc/area', 400],
  ['area-404', 'Площадь отсутствующего города', '/cities/999/area', 404],
  ['practical-404', 'Неизвестный маршрут примера', '/anything-else', 404]
].map(([key, name, url, status, check]) => ({ key, name, url, status, check, app: 'practical' }));

module.exports = [...cases, ...practical];
