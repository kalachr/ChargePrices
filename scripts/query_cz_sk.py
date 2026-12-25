import sqlite3

con = sqlite3.connect('tmp/supercharger_locations.sqlite')
cur = con.cursor()
# Bounding box for Czech Republic & Slovakia: lat 47.5 to 51.5, lng 12.0 to 22.5
rows = cur.execute("SELECT trt_id, lat, lng, name, tesla_only FROM supercharger WHERE lat BETWEEN 47.5 AND 51.5 AND lng BETWEEN 12.0 AND 22.5 ORDER BY name;").fetchall()
print(f"Total Superchargers in CZ/SK region: {len(rows)}")
for r in rows:
    non_tesla = "All EVs (Open)" if r[4] == 0 else "Tesla Only"
    print(f"  ID: {r[0]:<6} | {r[3]:<35} | {r[1]:.4f}, {r[2]:.4f} | {non_tesla}")
