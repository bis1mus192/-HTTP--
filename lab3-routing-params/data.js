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
