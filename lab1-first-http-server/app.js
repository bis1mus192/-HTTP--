const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

const categories = [
  { id: 1, name: 'Электроника' },
  { id: 2, name: 'Книги' }
];
const products = [
  { id: 1, name: 'Клавиатура', price: 2500, categoryId: 1 },
  { id: 2, name: 'Мышь', price: 1200, categoryId: 1 },
  { id: 3, name: 'Основы JavaScript', price: 900, categoryId: 2 }
];

app.get('/', (req, res) => {
  res.type('text').send('Добро пожаловать в API товаров!');
});

app.get('/api/products', (req, res) => {
  res.json(products);
});

app.get('/api/categories', (req, res) => {
  res.json(categories);
});

// Последний обработчик вызывается, когда ни один маршрут не подошёл.
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

app.listen(port, () => {
  console.log(`Сервер запущен на http://localhost:${port}`);
});
