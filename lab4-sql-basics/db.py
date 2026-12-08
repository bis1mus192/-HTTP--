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
