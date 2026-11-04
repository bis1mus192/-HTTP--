const express = require('express');
const app = express();
const port = 3000;

// 1. Текстовый эндпоинт (корневой маршрут)
app.get('/', (req, res) => {
  res.send('Hello from backend');
});

// 2. JSON-эндпоинт 1 (сущность: продукты)
app.get('/api/products', (req, res) => {
  const products = [
    { id: 1, name: 'Ноутбук', price: 75000, category: 'Электроника' },
    { id: 2, name: 'Смартфон', price: 45000, category: 'Электроника' },
    { id: 3, name: 'Кофеварка', price: 12000, category: 'Бытовая техника' }
  ];
  res.json(products);
});

// 3. JSON-эндпоинт 2 (справочник: категории)
app.get('/api/categories', (req, res) => {
  const categories = [
    { id: 1, name: 'Электроника', description: 'Гаджеты и компьютеры' },
    { id: 2, name: 'Бытовая техника', description: 'Техника для дома' },
    { id: 3, name: 'Одежда', description: 'Мужская и женская одежда' }
  ];
  res.json(categories);
});

// 4. Обработка 404 (кастомная ошибка в формате JSON)
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

app.listen(port, () => {
  console.log(`Сервер запущен на http://localhost:${port}`);
});