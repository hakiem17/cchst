#!/usr/bin/env python3
"""
Membangun public/data/hst-kecamatan.geojson dan public/data/hst-desa.geojson
dari berkas GeoJSON Bidang Data dan Statistik Diskominfo SP HST.

Pemakaian:
  python3 scripts/build-hst-boundaries.py <folder-sumber> public/data src/data/kecamatan.ts

<folder-sumber> harus berisi:
  - "desa_hst (1).geojson"  (169 desa/kelurahan; properti NAMOBJ, WADMKC, KDCPUM, KDEPUM, TIPADM)
  - "map.json"              (11 kecamatan; properti nama, kode BPS yang berbeda dari kode app)

Kecamatan dicocokkan lewat NAMA ke daftar di src/data/kecamatan.ts. Koordinat dibulatkan
5 desimal (~1 m) dan atribut dipangkas agar berkas kecil. Jika batas wilayah berubah,
perbarui juga HST_BOUNDS di src/data/hst-boundaries.ts.
"""
import json, re, sys
SRC = sys.argv[1]; OUT = sys.argv[2]; APP_KEC = sys.argv[3]
desa = json.load(open(f"{SRC}/desa_hst (1).geojson"))["features"]
kec = json.load(open(f"{SRC}/map.json"))["features"]
app = {n.upper(): (k, n) for k, n in re.findall(r'kode: "(\d+)", nama: "([^"]+)"', open(APP_KEC).read())}
assert len(app) == 11, app

def rnd_ring(r):
    out = []
    for x, y in ((p[0], p[1]) for p in r):
        q = [round(x, 5), round(y, 5)]
        if not out or out[-1] != q: out.append(q)
    if out[0] != out[-1]: out.append(out[0])
    return out
def rnd_geom(g):
    if g["type"] == "Polygon":
        return {"type": "Polygon", "coordinates": [rnd_ring(r) for r in g["coordinates"]]}
    return {"type": "MultiPolygon", "coordinates": [[rnd_ring(r) for r in p] for p in g["coordinates"]]}

kf = []
for f in kec:
    kode, nama = app[f["properties"]["nama"].upper()]
    kf.append({"type": "Feature", "properties": {"kode": kode, "nama": nama}, "geometry": rnd_geom(f["geometry"])})
df = []
for f in desa:
    p = f["properties"]
    kode_kec = p["KDCPUM"].replace(".", "")
    assert kode_kec in {k for k, _ in app.values()}, kode_kec
    df.append({"type": "Feature", "properties": {
        "kode": p["KDEPUM"].replace(".", ""), "nama": p["NAMOBJ"], "kecamatan": p["WADMKC"],
        "kecamatanKode": kode_kec, "tipe": "Kelurahan" if p["TIPADM"] == 2 else "Desa"},
        "geometry": rnd_geom(f["geometry"])})
for name, feats in (("hst-kecamatan.geojson", kf), ("hst-desa.geojson", df)):
    with open(f"{OUT}/{name}", "w") as fh:
        json.dump({"type": "FeatureCollection", "features": feats}, fh, separators=(",", ":"), ensure_ascii=False)
print(len(kf), len(df))
