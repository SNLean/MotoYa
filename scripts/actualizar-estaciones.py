"""Usar el CSV de https://datos.energia.gob.ar/dataset/precios-en-surtidor (CC BY)."""
import csv
import json
import sys
from pathlib import Path

puntos = set()
with open(sys.argv[1], encoding="utf-8-sig", newline="") as archivo:
    for fila in csv.DictReader(archivo):
        if not fila["latitud"] or not fila["longitud"]:
            continue
        lon, lat = float(fila["longitud"]), float(fila["latitud"])
        if -74 <= lon <= -53 and -56 <= lat <= -21:
            puntos.add((round(lon, 5), round(lat, 5)))
if len(puntos) < 3000:
    raise ValueError("Listado de estaciones incompleto")
destino = Path(__file__).resolve().parents[1] / "src/lib/estaciones.json"
destino.write_text(json.dumps(sorted(puntos), separators=(",", ":")) + "\n", encoding="utf-8")
print(len(puntos), "ubicaciones")
