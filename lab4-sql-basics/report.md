# Отчёт по лабораторной работе №4

**Основы SQL. Работа с SQLite**

| Сведения | Значение |
| --- | --- |
| Студент | Рождествин Даниил Сергеевич |
| Группа | ПИЖ-б-о-25-2 |
| Вариант | 8 - сотрудники (employees) |
| Уровень | Базовый |
| СУБД | SQLite |
| Средства | Python 3, стандартный модуль sqlite3 |
| Дата | 8 декабря 2026 г. |

## Цель работы

Освоить создание таблиц SQLite и основные операции SQL: INSERT, SELECT, WHERE, UPDATE и DELETE. Научиться сохранять данные в файловой БД и сравнить этот подход с массивами в памяти из лабораторных №2 и №3.

## Теоретическое обоснование

SQL - декларативный язык работы с реляционными данными: запрос задаёт требуемый результат. CREATE TABLE описывает структуру таблицы, INSERT добавляет строки, SELECT читает данные, UPDATE изменяет их, DELETE удаляет. WHERE ограничивает набор строк условием. Синтаксис команд приведён в [официальной документации SQLite](https://www.sqlite.org/lang.html).

SQLite - встроенная СУБД: для этой работы база хранится в локальном файле и не требует отдельного серверного процесса. Таблица сотрудников содержит целочисленный первичный ключ id, текстовые name и position и целочисленную зарплату salary в рублях. PRIMARY KEY обеспечивает уникальность идентификатора, NOT NULL запрещает отсутствие обязательных значений, CHECK запрещает отрицательную зарплату.

В массиве из ЛР2-3 изменения терялись после завершения процесса. В SQLite изменения сохраняются после фиксации транзакции и доступны новому соединению. В Python блок with conn фиксирует успешные изменения или откатывает их при исключении; закрытие соединения выполняется отдельно в finally. Значения передаются через ?, а не подставляются в SQL строковой конкатенацией. Подключение и связывание параметров описаны в [документации sqlite3](https://docs.python.org/3/library/sqlite3.html).

## Выполнение практического примера

Выбран предусмотренный методичкой вариант Python + sqlite3. Скрипт practical.py создаёт cities, вставляет шесть городов, выполняет выборку всех строк, фильтр населения, сортировку, LIMIT, UPDATE, DELETE, агрегатные функции и поиск LIKE. Общая функция execute из db.py выводит запросы и записывает фактические результаты.

Запуск из папки lab4-sql-basics:

```powershell
python practical.py --evidence evidence/practical.json
```

Порядок первой тройки явно определён ORDER BY id. После изменения населения Москвы до 13500000 и удаления Алматы остаются 5 городов. Суммарное население равно 23450000, среднее - 4690000. Поиск %бург% возвращает Санкт-Петербург и Екатеринбург. Эти результаты вычислены SQLite; приведённые в методичке сумма 22850000 и один найденный город не соответствуют её исходным данным.

### practical.py

```python
"""Практический пример методички: города, Python + sqlite3."""
import argparse
import sqlite3
from pathlib import Path
from db import BASE, execute, save_evidence


def run(database=BASE / 'cities.db', evidence=None):
    events = []
    conn = sqlite3.connect(database)
    conn.row_factory = sqlite3.Row
    try:
        with conn:
            execute(conn, events, 'create-table', 'Создание таблицы городов',
                    '''CREATE TABLE IF NOT EXISTS cities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    population INTEGER,
    country TEXT DEFAULT 'Россия',
    area REAL
)''')
            execute(conn, events, 'reset', 'Очистка учебной таблицы',
                    'DELETE FROM cities')
            cities = [
                (1, 'Москва', 13000000, 'Россия', 2561),
                (2, 'Санкт-Петербург', 5600000, 'Россия', 1439),
                (3, 'Новосибирск', 1600000, 'Россия', 505),
                (4, 'Екатеринбург', 1500000, 'Россия', 1112),
                (5, 'Казань', 1250000, 'Россия', 425),
                (6, 'Алматы', 2000000, 'Казахстан', 682),
            ]
            execute(conn, events, 'insert', 'Вставка 6 городов',
                    'INSERT INTO cities '
                    '(id, name, population, country, area) '
                    'VALUES (?, ?, ?, ?, ?)', cities, many=True)
            execute(conn, events, 'select-all', 'Все города',
                    'SELECT * FROM cities')
            execute(conn, events, 'select-where', 'Население выше 1.5 млн',
                    'SELECT * FROM cities WHERE population > ?', (1500000,))
            execute(conn, events, 'order-by', 'По населению по убыванию',
                    'SELECT * FROM cities ORDER BY population DESC')
            execute(conn, events, 'limit', 'Первые 3 города по ID',
                    'SELECT * FROM cities ORDER BY id LIMIT 3')
            execute(conn, events, 'update', 'Обновление Москвы',
                    'UPDATE cities SET population = ? WHERE id = ?',
                    (13500000, 1))
            execute(conn, events, 'delete', 'Удаление Алматы',
                    'DELETE FROM cities WHERE id = ?', (6,))
            execute(conn, events, 'aggregate', 'Статистика после изменений',
                    '''SELECT COUNT(*) AS total,
       SUM(population) AS totalPopulation,
       AVG(population) AS avgPopulation,
       MAX(population) AS maxPopulation,
       MIN(population) AS minPopulation
FROM cities''')
            execute(conn, events, 'search', 'Поиск по подстроке бург',
                    'SELECT * FROM cities WHERE name LIKE ?', ('%бург%',))
    finally:
        conn.close()
    if evidence:
        save_evidence(events, Path(evidence))
    return events


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--database', type=Path, default=BASE / 'cities.db')
    parser.add_argument('--evidence', type=Path)
    args = parser.parse_args()
    run(args.database, args.evidence)
```

Снимки браузерного просмотра фактического журнала Python/sqlite3. На каждом приведены выполненный SQL, связанные параметры и результат.

### Создание таблицы городов

![Создание таблицы городов](screenshots/practical-create-table.png)

### Очистка учебной таблицы

![Очистка учебной таблицы](screenshots/practical-reset.png)

### Вставка 6 городов

![Вставка 6 городов](screenshots/practical-insert.png)

### Все города

![Все города](screenshots/practical-select-all.png)

### Население выше 1.5 млн

![Население выше 1.5 млн](screenshots/practical-select-where.png)

### По населению по убыванию

![По населению по убыванию](screenshots/practical-order-by.png)

### Первые 3 города по ID

![Первые 3 города по ID](screenshots/practical-limit.png)

### Обновление Москвы

![Обновление Москвы](screenshots/practical-update.png)

### Удаление Алматы

![Удаление Алматы](screenshots/practical-delete.png)

### Статистика после изменений

![Статистика после изменений](screenshots/practical-aggregate.png)

### Поиск по подстроке бург

![Поиск по подстроке бург](screenshots/practical-search.png)

## Выполнение индивидуального задания

Вариант 8, базовый уровень: одна таблица employees с полями id, name, position, salary. Создано 6 записей; первые три сотрудника перенесены из предыдущих работ, ещё три добавлены для выполнения требования «не менее 5». Данные демонстрационные. Зарплата хранится целым числом рублей.

```powershell
python db.py --evidence evidence/individual.json
```

Каждый запуск сбрасывает только соответствующую учебную таблицу. ID начальных записей заданы явно, поэтому повторный запуск обновляет того же сотрудника №1 и удаляет того же сотрудника №6 независимо от AUTOINCREMENT. Таблица создаётся из отдельного init_db.sql. Выполнение не требует сторонних Python-пакетов.

| Операция | Фактический результат |
| --- | --- |
| CREATE TABLE | Создана employees с первичным ключом и ограничениями |
| INSERT | Добавлено 6 сотрудников |
| SELECT * | Выведено 6 записей до изменений |
| WHERE salary > 75000 | Анна Иванова, Мария Соколова, Алексей Смирнов |
| UPDATE WHERE id = 1 | Зарплата Анны изменена с 90000 до 95000; изменена 1 строка |
| DELETE WHERE id = 6 | Удалён Дмитрий Волков; изменена 1 строка |
| Повторное открытие | Сохранилось 5 сотрудников, зарплата Анны 95000 |

### init_db.sql

```sql
CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    position TEXT NOT NULL,
    salary INTEGER NOT NULL CHECK (salary >= 0)
);
```

### db.py

```python
"""ЛР4, вариант 8, базовый уровень. Учебная БД сбрасывается при запуске."""
import argparse
import json
import sqlite3
from pathlib import Path

BASE = Path(__file__).resolve().parent
EMPLOYEES = [
    (1, 'Анна Иванова', 'Разработчик', 90000),
    (2, 'Иван Петров', 'Тестировщик', 70000),
    (3, 'Мария Соколова', 'Аналитик', 80000),
    (4, 'Алексей Смирнов', 'Разработчик', 100000),
    (5, 'Елена Кузнецова', 'Дизайнер', 75000),
    (6, 'Дмитрий Волков', 'Стажёр', 45000),
]


def execute(conn, events, key, title, sql, params=(), many=False):
    """Выполняет реальный SQL и сохраняет запрос и результат для отчёта."""
    cur = conn.executemany(sql, params) if many else conn.execute(sql, params)
    rows = [dict(row) for row in cur.fetchall()] if cur.description else []
    event = dict(key=key, title=title, sql=sql, params=params,
                 rows=rows, changes=max(cur.rowcount, 0))
    events.append(event)
    print(f'\n--- {title} ---\n{sql}')
    if params:
        print('Параметры:', json.dumps(params, ensure_ascii=False))
    print(json.dumps(rows, ensure_ascii=False, indent=2)
          if cur.description else f'Изменено строк: {event["changes"]}')
    return event


def save_evidence(events, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(dict(sqlite=sqlite3.sqlite_version,
                                   events=events),
                               ensure_ascii=False, indent=2), encoding='utf-8')


def run(database=BASE / 'lab4.db', evidence=None):
    events = []
    conn = sqlite3.connect(database)
    conn.row_factory = sqlite3.Row
    try:
        with conn:
            execute(conn, events, 'create-table', 'Создание таблицы',
                    (BASE / 'init_db.sql').read_text(encoding='utf-8'))
            execute(conn, events, 'reset', 'Очистка учебной таблицы',
                    'DELETE FROM employees')
            execute(conn, events, 'insert', 'Вставка 6 сотрудников',
                    'INSERT INTO employees (id, name, position, salary) '
                    'VALUES (?, ?, ?, ?)', EMPLOYEES, many=True)
            execute(conn, events, 'select-all', 'Все сотрудники',
                    'SELECT * FROM employees')
            execute(conn, events, 'select-where', 'Зарплата выше 75000 руб.',
                    'SELECT * FROM employees WHERE salary > ?', (75000,))
            execute(conn, events, 'update', 'Обновление сотрудника id=1',
                    'UPDATE employees SET salary = ? WHERE id = ?',
                    (95000, 1))
            execute(conn, events, 'update-check', 'Проверка обновления',
                    'SELECT * FROM employees WHERE id = ?', (1,))
            execute(conn, events, 'delete', 'Удаление сотрудника id=6',
                    'DELETE FROM employees WHERE id = ?', (6,))
            execute(conn, events, 'delete-check', 'Проверка удаления',
                    'SELECT * FROM employees WHERE id = ?', (6,))
    finally:
        conn.close()
    # Новое соединение доказывает, что изменения сохранены в файле.
    conn = sqlite3.connect(database)
    conn.row_factory = sqlite3.Row
    try:
        execute(conn, events, 'persisted', 'После повторного открытия БД',
                'SELECT * FROM employees')
    finally:
        conn.close()
    if evidence:
        save_evidence(events, Path(evidence))
    return events


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--database', type=Path, default=BASE / 'lab4.db')
    parser.add_argument('--evidence', type=Path)
    args = parser.parse_args()
    run(args.database, args.evidence)
```

Снимки браузерного просмотра фактического журнала Python/sqlite3. На каждом приведены выполненный SQL, связанные параметры и результат.

### Создание таблицы

![Создание таблицы](screenshots/individual-create-table.png)

### Очистка учебной таблицы

![Очистка учебной таблицы](screenshots/individual-reset.png)

### Вставка 6 сотрудников

![Вставка 6 сотрудников](screenshots/individual-insert.png)

### Все сотрудники

![Все сотрудники](screenshots/individual-select-all.png)

### Зарплата выше 75000 руб.

![Зарплата выше 75000 руб.](screenshots/individual-select-where.png)

### Обновление сотрудника id=1

![Обновление сотрудника id=1](screenshots/individual-update.png)

### Проверка обновления

![Проверка обновления](screenshots/individual-update-check.png)

### Удаление сотрудника id=6

![Удаление сотрудника id=6](screenshots/individual-delete.png)

### Проверка удаления

![Проверка удаления](screenshots/individual-delete-check.png)

### После повторного открытия БД

![После повторного открытия БД](screenshots/individual-persisted.png)

## Проверка работы

```powershell
python -m unittest -v
```

Выполнены 4 автоматические проверки на временных файловых БД: CRUD с повторным открытием, воспроизводимость повторного запуска, ограничения схемы и безопасная передача параметров, практический пример. Все проверки прошли. Текст прогона находится в evidence/tests.txt.

Проверка строкового значения, содержащего SQL, подтверждает, что оно сохраняется как обычное имя и не удаляет таблицу. Отдельно проверены запрет NULL в имени и отрицательной зарплаты. Повторный запуск даёт те же результаты предметных запросов; число строк, удаляемых при предварительной очистке, закономерно отличается между первым и следующим запуском.

Файлы *.db, *.db-*, *.sqlite, *.log и .env исключены из Git через .gitignore. На GitHub опубликованы исходники, журнал результатов и изображения; учебная база воспроизводится запуском скрипта.

## Ответы на контрольные вопросы

1. **Что такое SQL и для чего он используется?** Это язык описания структуры реляционной БД, чтения и изменения данных, управления транзакциями и, в поддерживающих это СУБД, правами доступа.

2. **Что такое SQLite и чем отличается от PostgreSQL/MySQL?** SQLite встраивается в программу и работает с локальным файлом. PostgreSQL и MySQL обычно работают как отдельные серверы, к которым приложения подключаются по сети. Для учебной работы SQLite не требует настройки сервера.

3. **Какие основные типы данных есть в SQLite?** Основные классы хранения: NULL, INTEGER, REAL, TEXT, BLOB. Объявление столбца задаёт его типовое сродство. В этой работе используются INTEGER и TEXT, в примере с городами также REAL.

4. **Как создать таблицу и что такое PRIMARY KEY?** Команда CREATE TABLE задаёт столбцы и ограничения. В нашей схеме id INTEGER PRIMARY KEY является уникальным целочисленным идентификатором строки.

5. **Как вставить данные?** INSERT INTO employees (name, position, salary) VALUES (?, ?, ?) добавляет запись; значения передаются отдельно. Для нескольких строк используется executemany.

6. **Как выбрать все записи и отфильтровать их?** SELECT * FROM employees возвращает все столбцы всех строк. SELECT * FROM employees WHERE salary > ? оставляет строки, удовлетворяющие порогу зарплаты.

7. **Что делают UPDATE и DELETE?** UPDATE employees SET salary = ? WHERE id = ? изменяет зарплату выбранного сотрудника; DELETE FROM employees WHERE id = ? удаляет выбранную строку. Без WHERE эти команды затронут всю таблицу.

8. **Что такое AUTOINCREMENT?** В сочетании с INTEGER PRIMARY KEY он не позволяет автоматически назначать ранее использованные и зафиксированные идентификаторы. Просто INTEGER PRIMARY KEY тоже умеет назначать ID, но имеет другие правила повторного использования. В демонстрации начальные ID задаются явно для повторяемости.

9. **Как избежать SQL-инъекции?** Передавать значения через параметры запроса, как в conn.execute(sql, params), а не собирать SQL конкатенацией строк. Имена таблиц и столбцов параметрами значений не заменяются.

10. **Зачем фиксировать изменения и закрывать соединение?** COMMIT сохраняет изменения транзакции, ROLLBACK отменяет их. В работе успешный блок with conn фиксирует изменения, finally закрывает соединение. Новое подключение проверяет сохранённые строки.

## Вывод

Создана файловая база SQLite с таблицей сотрудников, вставлено шесть записей, выполнены выборка, фильтрация, обновление одной записи и удаление одной записи. После повторного открытия осталось пять сотрудников с сохранённой новой зарплатой. Выполнен практический пример с городами и подготовлены скриншоты каждого SQL-запроса.

Работа показывает различие между изменением массива в памяти и сохранением данных в БД. Особое внимание уделено повторному запуску: явные ID позволяют повторять демонстрацию без зависимости от счётчика AUTOINCREMENT. В практическом примере проверены и исправлены расхождения ожидаемых результатов методички с фактическим SQL-вычислением. Индивидуальное задание ограничено базовым уровнем; сортировка и агрегаты показаны в обязательном практическом примере.

## Список использованных источников

1. Методические указания «Лабораторная работа №4. Основы SQL. Работа с SQLite», предоставленный PDF, 27 страниц.
2. [SQLite: синтаксис SQL](https://www.sqlite.org/lang.html).
3. [Python: модуль sqlite3](https://docs.python.org/3/library/sqlite3.html).
4. [SQLite: типы данных](https://www.sqlite.org/datatype3.html).
5. [SQLite: AUTOINCREMENT](https://www.sqlite.org/autoinc.html).

Репозиторий: [лабораторная работа №4 на GitHub](https://github.com/bis1mus192/-HTTP--/tree/main/lab4-sql-basics).
