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
