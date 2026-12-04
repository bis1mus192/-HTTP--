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
