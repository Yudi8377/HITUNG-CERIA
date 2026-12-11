#!/usr/bin/env python3
"""
Generator Flashcard Edukatif Hitung Ceria — 300 DPI siap cetak
Output: PDF A4 (4 kartu/lembar, garis potong) + PNG per kartu (A6, 300 DPI)
Jalankan:  python3 tools/gen-flashcard.py
"""
import os, math
from PIL import Image, ImageDraw, ImageFont

DPI = 300
MM = DPI / 25.4                       # piksel per milimeter
W, H = int(105*MM), int(148*MM)       # A6 portrait 105x148 mm -> 1240x1748 px

CELL = int(210*MM/2), int(297*MM/2)   # A4 dibagi 2x2
PALETTE = [
    ("sky",   (143,211,244)), ("mint", (47,189,143)), ("coral",(255,123,107)),
    ("grape", (139,108,240)), ("sun",  (255,196,64)),  ("blue", (47,159,214)),
]
INK = (22, 50, 79)

FONT_DIRS = ["/usr/share/fonts/truetype/dejavu", "/usr/share/fonts/truetype/liberation",
             "/usr/share/fonts/truetype/freefont"]
_FCACHE = {}
def font(size, bold=True, arabic=False):
    key = (size, bold, arabic)
    if key in _FCACHE: return _FCACHE[key]
    if arabic:
        cands = [("/usr/share/fonts/truetype/dejavu", "DejaVuSans.ttf"),
                 ("/usr/share/fonts/truetype/freefont", "FreeSerif.ttf")]
    else:
        names = (["DejaVuSans-Bold.ttf","LiberationSans-Bold.ttf","FreeSansBold.ttf"] if bold
                 else ["DejaVuSans.ttf","LiberationSans-Regular.ttf","FreeSans.ttf"])
        cands = [(d, n) for d in FONT_DIRS for n in names]
    for d, n in cands:
        p = os.path.join(d, n)
        if os.path.exists(p):
            _FCACHE[key] = ImageFont.truetype(p, size)
            return _FCACHE[key]
    _FCACHE[key] = ImageFont.load_default()
    return _FCACHE[key]

def center(draw, xy, text, f, fill, max_w=None):
    """Tulis teks di tengah; bila lebih lebar dari max_w, perkecil huruf otomatis."""
    if max_w:
        size = getattr(f, "size", 40)
        while size > 8:
            l, t, r, b = draw.textbbox((0, 0), text, font=f)
            if (r - l) <= max_w: break
            size = int(size * 0.92)
            f = ImageFont.truetype(f.path, size) if hasattr(f, "path") else f
    l, t, r, b = draw.textbbox((0, 0), text, font=f)
    draw.text((xy[0]-(r-l)/2 - l, xy[1]-(b-t)/2 - t), text, font=f, fill=fill)

def round_rect(draw, box, r, fill, outline=None, width=0):
    draw.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)

# ---------- ilustrasi sederhana (vektor-ish, tajam di 300 DPI) ----------
def art_apple(d, cx, cy, s, col=(214,48,58)):
    d.ellipse([cx-s*0.95, cy-s*0.85, cx+s*0.95, cy+s*1.0], fill=col)
    d.ellipse([cx-s*0.98, cy-s*0.2, cx-s*0.05, cy+s*0.55], fill=tuple(min(255,c+22) for c in col))
    d.rectangle([cx-s*0.06, cy-s*1.25, cx+s*0.06, cy-s*0.75], fill=(120,78,38))
    d.ellipse([cx+s*0.02, cy-s*1.30, cx+s*0.52, cy-s*1.02], fill=(83,168,79))

def art_grapes(d, cx, cy, s, col=(126,62,168)):
    for i, (dx, dy) in enumerate([(-0.42,0.10),(0.0,0.10),(0.42,0.10),
                                  (-0.21,0.48),(0.21,0.48),(0.0,0.86)]):
        r = s*0.30
        d.ellipse([cx+dx*s-r, cy+dy*s-r, cx+dx*s+r, cy+dy*s+r], fill=col)
        d.ellipse([cx+dx*s-r*0.45, cy+dy*s-r*0.60, cx+dx*s-r*0.05, cy+dy*s-r*0.15],
                  fill=tuple(min(255,c+40) for c in col))
    d.rectangle([cx-s*0.05, cy-s*0.75, cx+s*0.05, cy-s*0.10], fill=(120,78,38))
    d.ellipse([cx+s*0.0, cy-s*0.85, cx+s*0.55, cy-s*0.50], fill=(83,168,79))

def art_ball(d, cx, cy, s, col=(47,159,214)):
    d.ellipse([cx-s, cy-s, cx+s, cy+s], fill=col)
    d.ellipse([cx-s*0.55, cy-s*0.75, cx-s*0.10, cy-s*0.30], fill=tuple(min(255,c+50) for c in col))

ART = {"apple": art_apple, "grapes": art_grapes, "ball": art_ball}

def make_card(letter, word, caption, art, bg, fg, card_no, total):
    img = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(img)
    # header pita
    round_rect(d, [int(W*0.06), int(H*0.045), int(W*0.94), int(H*0.145)], int(14*MM/4), bg)
    center(d, (W//2, int(H*0.095)), caption, font(int(8*MM)), (255, 255, 255), max_w=int(W*0.82))
    # huruf besar
    center(d, (W//2, int(H*0.30)), letter, font(int(44*MM)), INK)
    # ilustrasi
    ART[art](d, W//2, int(H*0.60), int(22*MM), bg if art != "apple" else (214,48,58))
    # kata
    center(d, (W//2, int(H*0.83)), word, font(int(16*MM), arabic=(caption=="ARABIC")), fg, max_w=int(W*0.80))
    # footer
    d.line([int(W*0.15), int(H*0.90), int(W*0.85), int(H*0.90)], fill=(210,220,228), width=max(2, int(0.5*MM/3)))
    center(d, (W//2, int(H*0.945)), f"Hitung Ceria  ·  {card_no}/{total}", font(int(5.5*MM), False), (140,155,168))
    return img

def main():
    out = "/home/user/hitung-ceria/print/flashcard"
    os.makedirs(out, exist_ok=True)
    cards = [
        ("Aa", "Apel",     "BAHASA INDONESIA", "apple",  PALETTE[2][1], PALETTE[2][1]),
        ("Aa", "Apple",    "ENGLISH",          "apple",  PALETTE[5][1], PALETTE[5][1]),
        ("Aa", "Anggur",   "BAHASA INDONESIA", "grapes", PALETTE[3][1], PALETTE[3][1]),
        ("\u0623", "\u0623\u064e\u0646\u064e\u0627\u0646\u064e\u0627\u0633", "ARABIC", "apple", PALETTE[1][1], PALETTE[1][1]),
    ]
    imgs = [make_card(*c, i+1, len(cards)) for i, c in enumerate(cards)]
    for i, im in enumerate(imgs, 1):
        im.save(f"{out}/kartu-{i:02d}.png", dpi=(DPI, DPI))
    # gabung A4 (4 kartu per lembar + garis potong)
    sheet = Image.new("RGB", (CELL[0]*2, CELL[1]*2), (255, 255, 255))
    for i, im in enumerate(imgs):
        sheet.paste(im.resize(CELL, Image.LANCZOS), ((i % 2)*CELL[0], (i//2)*CELL[1]))
    d = ImageDraw.Draw(sheet)
    d.line([CELL[0], 0, CELL[0], CELL[1]*2], fill=(150,150,150), width=2)
    d.line([0, CELL[1], CELL[0]*2, CELL[1]], fill=(150,150,150), width=2)
    pdf_path = f"{out}/flashcard-huruf-A.pdf"
    sheet.save(pdf_path, "PDF", resolution=DPI)
    print("kartu :", len(imgs), "PNG", f"{W}x{H}px @ {DPI} DPI")
    print("lembar:", os.path.basename(pdf_path), f"{CELL[0]*2}x{CELL[1]*2}px (A4 300 DPI)")
    for f in sorted(os.listdir(out)): print("  -", f, f"{os.path.getsize(out+'/'+f)//1024} KB")

if __name__ == "__main__":
    main()
