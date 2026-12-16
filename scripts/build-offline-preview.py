#!/usr/bin/env python3
"""Build explicit small offline review deliverables, never the public app."""
from pathlib import Path
import re
import zipfile
root = Path(__file__).resolve().parent.parent
source = root / 'internal/platform'
out = root / 'preview-offline'
out.mkdir(exist_ok=True)
for page, dest in [('explorers.html', 'Tujuh-Modul-Eksplorasi.html'), ('education.html', 'Kurikulum-dan-Laporan.html'), ('enterprise-preview.html', 'Form-Enterprise.html'), ('enrichment.html', 'Kegiatan-Tambahan.html'), ('bank.html', 'Bank-Lengkap.html'), ('numerasi.html', 'Tangga-Angka.html')]:
    html = (source / page).read_text()
    html = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', html)
    html = re.sub(r'<link rel="stylesheet" href="([\w-]+\.css)">', lambda m: '<style>' + (source / m[1]).read_text() + '</style>', html)
    html = re.sub(r'<script src="([\w-]+\.js)"></script>', lambda m: '<script>' + (source / m[1]).read_text().replace('</script', '<\\/script') + '</script>', html)
    html = html.replace('href="education.html"', 'href="Kurikulum-dan-Laporan.html"').replace('href="explorers.html"', 'href="Tujuh-Modul-Eksplorasi.html"')
    html = html.replace('enterprise-preview.html', 'Form-Enterprise.html')
    for original, standalone in [('enrichment.html', 'Kegiatan-Tambahan.html'), ('bank.html', 'Bank-Lengkap.html'), ('numerasi.html', 'Tangga-Angka.html'), ('explorers.html', 'Tujuh-Modul-Eksplorasi.html'), ('education.html', 'Kurikulum-dan-Laporan.html')]:
        html = html.replace(original, standalone)
    (out / dest).write_text(html)
with zipfile.ZipFile(out / 'Hitung-Ceria-Preview-Offline.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(source.iterdir()):
        if f.suffix in ('.html', '.js', '.css'):
            z.write(f, f.name)
    z.writestr('MULAI-DI-SINI.txt', 'Ekstrak seluruh ZIP. Buka bank.html (35 entri), enrichment.html (11 tambahan), index.html (dashboard), explorers.html (7 kegiatan), atau education.html (kurikulum, observasi, laporan dan checklist agent). Demo lokal, gunakan data fiktif saja. Tidak ada AI eksternal, pengiriman laporan, validasi kurikulum resmi, atau otorisasi peran produksi. Simulasi 3D belum tersedia. Portal connected.html terkunci tanpa konfigurasi.\n')
print('Offline review package rebuilt:', out)
