# Лабораторная работа №2

Вариант 8, средний уровень. Рождествин Даниил Сергеевич, ПИЖ-б-о-25-2.

[Отчёт с кодом, скриншотами и ответами на вопросы](report.md).

## Запуск

Нужен Node.js 20+. В папке lab2-crud:

```powershell
npm install
npm run dev
```

API сотрудников: http://127.0.0.1:3000/items. Практический пример в отдельном терминале:

```powershell
npm run example:dev
```

API товаров: http://127.0.0.1:3001/items. Остановка: Ctrl+C. Для точной установки закреплённых версий использовать `pnpm install --frozen-lockfile`; npm install тоже поддерживается. Запуск без nodemon: `npm start` и `npm run example`.

## Проверка

```powershell
npm run postman:test
npm test
```

Первый скрипт запускает коллекцию Newman на независимых временных серверах, второй проверяет потерю данных после перезапуска и дополнительные свойства хранилища. Серверы закрываются автоматически. Итог: 54 запроса и 165 проверок коллекции без ошибок.

## Postman

Импортировать файлы из [postman](postman), выбрать Local Development и запустить всю коллекцию на свежезапущенных серверах. Запросы должны идти сверху вниз, одна итерация. Скрипты тестов находятся в Scripts → Post-response / Tests. Перед повторным полным запуском перезапустить оба сервера.

Приложены реальные браузерные скриншоты и результаты Newman. Скриншотов настольного Postman, Test Results и Collection Runner нет; дополнительные требования инструкции к этим снимкам пока не выполнены.

## Файлы

- [app.js](app.js) - индивидуальное API сотрудников: CRUD, валидация, поиск, сортировка, пагинация.
- [practical/app.js](practical/app.js) - учебный CRUD товаров из методички.
- [Коллекция](postman/Lab2_CRUD_API.postman_collection.json) и [окружение](postman/Local_Development.postman_environment.json).
- [Результаты Newman](evidence/summary.json), [HTML-сводка](evidence/newman-report.html), [ответы браузерных запросов](evidence/browser-results.json).
- [screenshots](screenshots) - 54 снимка запросов и сводка Newman.
- scripts/build-collection.js - пересоздание коллекции.
- scripts/screenshots.js - повторная браузерная проверка и снимки (дополнительно нужен пакет playwright и Chrome; путь к пакету можно задать через PLAYWRIGHT_MODULE, к браузеру через CHROME_PATH).
- scripts/build-report.js - пересборка отчёта после получения результатов и снимков.

Данные хранятся в памяти и сбрасываются при перезапуске. Все поля обязательны для POST/PUT: name, position, salary, department. Псевдоним /employees обращается к тому же хранилищу, что /items. Подробности контракта и примеры находятся в отчёте.
