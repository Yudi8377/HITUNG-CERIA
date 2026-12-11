"""Cetak daftar gambar halaman yang perlu dibuat, satu cerita per putaran."""
import json, os, subprocess, sys

APP = "/home/user/hitung-ceria/app"
def cerita():
    js = open(os.path.join(APP, "js", "cerita.js")).read()
    skrip = js + "\nconsole.log(JSON.stringify(HC_CERITA));"
    r = subprocess.run(["node", "-e", skrip], capture_output=True, text=True)
    return json.loads(r.stdout)

if __name__ == "__main__":
    hanya = sys.argv[1] if len(sys.argv) > 1 else None
    for c in cerita():
        if hanya and c["id"] != hanya: continue
        ada = sum(1 for i in range(1, len(c["halaman"])+1)
                  if os.path.exists(f"{APP}/cerita/halaman/{c['id']}-{i:02d}.jpg"))
        print(f"{c['id']:<12} {c['judul']:<28} {len(c['halaman'])} halaman, {ada} gambar sudah ada")
