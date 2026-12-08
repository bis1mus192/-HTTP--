"""Проверки реальной файловой БД; запуск: python -m unittest -v."""
import contextlib
import io
import sqlite3
import tempfile
import unittest
from pathlib import Path
import db
import practical


class DatabaseTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / 'test.db'

    def run_quiet(self, module):
        with contextlib.redirect_stdout(io.StringIO()):
            return {e['key']: e for e in module.run(self.path)}

    def test_employee_crud_and_persistence(self):
        events = self.run_quiet(db)
        self.assertEqual(events['insert']['changes'], 6)
        self.assertEqual(len(events['select-all']['rows']), 6)
        self.assertEqual([r['id'] for r in events['select-where']['rows']],
                         [1, 3, 4])
        self.assertEqual(events['update']['changes'], 1)
        self.assertEqual(events['update-check']['rows'][0]['salary'], 95000)
        self.assertEqual(events['delete']['changes'], 1)
        self.assertEqual(events['delete-check']['rows'], [])
        with contextlib.closing(sqlite3.connect(self.path)) as conn:
            self.assertEqual(conn.execute('SELECT COUNT(*) FROM employees')
                             .fetchone()[0], 5)
            self.assertEqual(conn.execute('SELECT salary FROM employees '
                                          'WHERE id=1').fetchone()[0], 95000)

    def test_repeated_run_is_reproducible(self):
        first, second = self.run_quiet(db), self.run_quiet(db)
        first.pop('reset')
        second.pop('reset')
        self.assertEqual(first, second)

    def test_schema_constraints_and_parameter_binding(self):
        self.run_quiet(db)
        with contextlib.closing(sqlite3.connect(self.path)) as conn:
            for name, salary in [(None, 1), ('Тест', -1)]:
                with self.assertRaises(sqlite3.IntegrityError):
                    conn.execute('INSERT INTO employees '
                                 '(name, position, salary) VALUES (?, ?, ?)',
                                 (name, 'Тест', salary))
            malicious = "x'); DROP TABLE employees; --"
            conn.execute('INSERT INTO employees (name, position, salary) '
                         'VALUES (?, ?, ?)', (malicious, 'Тест', 1))
            self.assertEqual(conn.execute('SELECT name FROM employees '
                                          'WHERE name=?', (malicious,))
                             .fetchone()[0], malicious)
            self.assertEqual(conn.execute('SELECT COUNT(*) FROM employees')
                             .fetchone()[0], 6)

    def test_practical_example(self):
        events = self.run_quiet(practical)
        self.assertEqual(len(events['select-all']['rows']), 6)
        self.assertEqual(len(events['select-where']['rows']), 4)
        self.assertEqual([r['id'] for r in events['limit']['rows']], [1, 2, 3])
        self.assertEqual([r['population'] for r in events['order-by']['rows']],
                         [13000000, 5600000, 2000000, 1600000, 1500000, 1250000])
        self.assertEqual(events['aggregate']['rows'][0], dict(
            total=5, totalPopulation=23450000, avgPopulation=4690000.0,
            maxPopulation=13500000, minPopulation=1250000))
        self.assertEqual([r['id'] for r in events['search']['rows']], [2, 4])
        repeated = self.run_quiet(practical)
        events.pop('reset')
        repeated.pop('reset')
        self.assertEqual(events, repeated)


if __name__ == '__main__':
    unittest.main()
