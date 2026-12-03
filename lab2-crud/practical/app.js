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
