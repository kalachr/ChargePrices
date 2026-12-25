import sqlite3

con = sqlite3.connect('tmp/supercharger_locations.sqlite')
cur = con.cursor()
tables = cur.execute("SELECT name FROM sqlite_master WHERE type='table';").fetchall()
print('Tables:', tables)
for t in tables:
    name = t[0]
    schema = cur.execute(f"PRAGMA table_info({name});").fetchall()
    count = cur.execute(f"SELECT count(*) FROM {name};").fetchone()[0]
    print(f"\nTable {name} ({count} rows):")
    for c in schema:
        print(f"   {c[1]} ({c[2]})")
    sample = cur.execute(f"SELECT * FROM {name} LIMIT 3;").fetchall()
    print("   Sample:")
    for s in sample:
        print("     ", s)
