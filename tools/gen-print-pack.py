#!/usr/bin/env python3
"""
HITUNG CERIA — Generator Paket Cetak 300 DPI  (hemat memori / streaming)
Output di print/:
  flashcard/ : alfabet ID, angka 0-20, buah, hewan, bentuk  (kartu A6 + PDF A4)
  mewarnai/  : 12 halaman garis A4
  menulis/   : A-Z lembar jejak huruf A4
Jalankan: python3 tools/gen-print-pack.py [alfabet|angka|buah|hewan|bentuk|mewarnai|menulis]
"""
import os, math, sys, glob
from PIL import Image, ImageDraw, ImageFont

DPI  = 300
MM   = DPI / 25.4
CARD = (int(105*MM), int(148*MM))     # A6  1240 x 1748
A4   = (int(210*MM), int(297*MM))     # A4  2480 x 3508
INK  = (22, 50, 79)
GREY = (205, 214, 222)
OUT  = "/home/user/hitung-ceria/app/print"
TMP  = "/tmp/hc-print"
os.makedirs(TMP, exist_ok=True)

C = dict(sky=(143,211,244), mint=(47,189,143), coral=(255,123,107), grape=(139,108,240),
         sun=(247,181,56), blue=(47,159,214), red=(214,48,58), green=(83,168,79),
         brown=(150,100,58), pink=(240,120,160), leaf=(120,190,120))

_FD = ["/usr/share/fonts/truetype/dejavu", "/usr/share/fonts/truetype/liberation",
       "/usr/share/fonts/truetype/freefont"]
_CACHE = {}
def font(size, bold=True):
    k = (size, bold)
    if k in _CACHE: return _CACHE[k]
    names = (["DejaVuSans-Bold.ttf","LiberationSans-Bold.ttf","FreeSansBold.ttf"] if bold
             else ["DejaVuSans.ttf","LiberationSans-Regular.ttf","FreeSans.ttf"])
    for d in _FD:
        for n in names:
            p = os.path.join(d, n)
            if os.path.exists(p):
                _CACHE[k] = ImageFont.truetype(p, size); return _CACHE[k]
    _CACHE[k] = ImageFont.load_default(); return _CACHE[k]

def center(d, xy, text, f, fill, max_w=None):
    if max_w:
        size = getattr(f, "size", 40)
        while size > 10:
            l,t,r,b = d.textbbox((0,0), text, font=f)
            if (r-l) <= max_w: break
            size = int(size*0.92)
            f = ImageFont.truetype(f.path, size)
    l,t,r,b = d.textbbox((0,0), text, font=f)
    d.text((xy[0]-(r-l)/2-l, xy[1]-(b-t)/2-t), text, font=f, fill=fill)

# ---------------- ilustrasi vektor datar (tajam 300 DPI) ----------------
def _pen(line):
    return ((255,255,255), (30,30,30), 7) if line else (None, None, 0)

def a_apple(d,cx,cy,s,line=False):
    _,o,w = _pen(line); col=(255,255,255) if line else C['red']
    d.ellipse([cx-.95*s,cy-.85*s,cx+.95*s,cy+1.0*s], fill=col, outline=o, width=w)
    if not line: d.ellipse([cx-.70*s,cy-.60*s,cx-.15*s,cy+.05*s], fill=(238,110,110))
    d.rectangle([cx-.06*s,cy-1.25*s,cx+.06*s,cy-.75*s], fill=(255,255,255) if line else C['brown'], outline=o, width=w)
    d.ellipse([cx+.02*s,cy-1.32*s,cx+.55*s,cy-1.00*s], fill=(255,255,255) if line else C['green'], outline=o, width=w)

def a_ball(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else C['blue']
    d.ellipse([cx-s,cy-s,cx+s,cy+s], fill=col, outline=o, width=w)
    if not line: d.ellipse([cx-.55*s,cy-.72*s,cx-.10*s,cy-.27*s], fill=(120,200,240))

def a_cherry(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else (200,40,70)
    for dx in (-.35,.35):
        d.ellipse([cx+dx*s-.45*s,cy+.10*s,cx+dx*s+.45*s,cy+1.0*s], fill=col, outline=o, width=w)
    stem=(30,30,30) if line else C['green']
    d.line([cx-.35*s,cy+.15*s,cx,cy-.85*s], fill=stem, width=max(3,w))
    d.line([cx+.35*s,cy+.15*s,cx,cy-.85*s], fill=stem, width=max(3,w))

def a_grapes(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else (126,62,168)
    for dx,dy in [(-.42,.10),(0,.10),(.42,.10),(-.21,.48),(.21,.48),(0,.86)]:
        r=.30*s
        d.ellipse([cx+dx*s-r,cy+dy*s-r,cx+dx*s+r,cy+dy*s+r], fill=col, outline=o, width=w)
    d.ellipse([cx,cy-.85*s,cx+.55*s,cy-.50*s], fill=(255,255,255) if line else C['green'], outline=o, width=w)

def a_banana(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(30,30,30) if line else (247,205,60)
    d.arc([cx-1.0*s,cy-.9*s,cx+1.0*s,cy+1.1*s], 200, 340, fill=col, width=int(.55*s))

def a_orange(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else (247,150,40)
    d.ellipse([cx-s,cy-s,cx+s,cy+s], fill=col, outline=o, width=w)
    if not line:
        d.ellipse([cx-.60*s,cy-.70*s,cx-.15*s,cy-.25*s], fill=(252,190,110))
        d.ellipse([cx+.10*s,cy-.95*s,cx+.60*s,cy-.60*s], fill=C['green'])

def a_star(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else C['sun']; pts=[]
    for i in range(10):
        r = s if i%2==0 else s*.45
        ang = -math.pi/2 + i*math.pi/5
        pts.append((cx+r*math.cos(ang), cy+r*math.sin(ang)))
    d.polygon(pts, fill=col, outline=o, width=w)

def a_fish(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else (70,170,220)
    d.ellipse([cx-s,cy-.62*s,cx+.55*s,cy+.62*s], fill=col, outline=o, width=w)
    d.polygon([(cx+.45*s,cy),(cx+1.0*s,cy-.55*s),(cx+1.0*s,cy+.55*s)], fill=col, outline=o, width=w)
    if not line:
        d.ellipse([cx-.65*s,cy-.18*s,cx-.42*s,cy+.06*s], fill=(255,255,255))
        d.ellipse([cx-.60*s,cy-.12*s,cx-.48*s,cy], fill=(30,30,30))

def a_bird(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else (120,190,240)
    d.ellipse([cx-.70*s,cy-.55*s,cx+.70*s,cy+.65*s], fill=col, outline=o, width=w)
    d.ellipse([cx+.35*s,cy-.75*s,cx+.95*s,cy-.15*s], fill=col, outline=o, width=w)
    d.polygon([(cx+.90*s,cy-.50*s),(cx+1.25*s,cy-.38*s),(cx+.90*s,cy-.28*s)],
              fill=(255,255,255) if line else (250,170,60), outline=o, width=w)
    if not line: d.ellipse([cx+.60*s,cy-.60*s,cx+.72*s,cy-.48*s], fill=(30,30,30))

def a_cat(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else (245,175,90)
    d.ellipse([cx-.85*s,cy-.70*s,cx+.85*s,cy+.90*s], fill=col, outline=o, width=w)
    d.polygon([(cx-.80*s,cy-.50*s),(cx-.60*s,cy-1.15*s),(cx-.15*s,cy-.65*s)], fill=col, outline=o, width=w)
    d.polygon([(cx+.80*s,cy-.50*s),(cx+.60*s,cy-1.15*s),(cx+.15*s,cy-.65*s)], fill=col, outline=o, width=w)
    if not line:
        for dx in (-.32,.32):
            d.ellipse([cx+dx*s-.15*s,cy-.15*s,cx+dx*s+.15*s,cy+.15*s], fill=(30,30,30))
        d.polygon([(cx-.12*s,cy+.28*s),(cx+.12*s,cy+.28*s),(cx,cy+.42*s)], fill=(220,90,110))
        for k in (-1,0,1):
            d.line([cx+k*.35*s,cy+.32*s,cx+k*.62*s,cy+.22*s], fill=(120,90,60), width=3)

def a_flower(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else C['pink']
    for i in range(7):
        ang=i*2*math.pi/7; px=cx+.55*s*math.cos(ang); py=cy-.2*s+.55*s*math.sin(ang)
        d.ellipse([px-.34*s,py-.34*s,px+.34*s,py+.34*s], fill=col, outline=o, width=w)
    d.ellipse([cx-.28*s,cy-.48*s,cx+.28*s,cy+.08*s], fill=(255,255,255) if line else C['sun'], outline=o, width=w)
    d.line([cx,cy+.10*s,cx,cy+1.0*s], fill=(30,30,30) if line else C['green'], width=max(4,w))
    d.ellipse([cx+.05*s,cy+.55*s,cx+.55*s,cy+.85*s], fill=(255,255,255) if line else C['leaf'], outline=o, width=w)

def a_tree(d,cx,cy,s,line=False):
    _,o,w=_pen(line)
    d.rectangle([cx-.13*s,cy+.05*s,cx+.13*s,cy+1.0*s], fill=(255,255,255) if line else C['brown'], outline=o, width=w)
    d.ellipse([cx-.90*s,cy-1.00*s,cx+.90*s,cy+.35*s], fill=(255,255,255) if line else C['green'], outline=o, width=w)

def a_house(d,cx,cy,s,line=False):
    _,o,w=_pen(line)
    d.rectangle([cx-.80*s,cy-.05*s,cx+.80*s,cy+1.00*s], fill=(255,255,255) if line else (250,225,170), outline=o, width=w)
    d.polygon([(cx-.95*s,cy-.05*s),(cx,cy-1.00*s),(cx+.95*s,cy-.05*s)],
              fill=(255,255,255) if line else C['coral'], outline=o, width=w)
    d.rectangle([cx-.18*s,cy+.42*s,cx+.18*s,cy+1.00*s], fill=(255,255,255) if line else C['brown'], outline=o, width=w)

def a_car(d,cx,cy,s,line=False):
    _,o,w=_pen(line)
    d.rounded_rectangle([cx-s,cy-.25*s,cx+s,cy+.55*s], radius=int(.22*s),
                        fill=(255,255,255) if line else C['blue'], outline=o, width=w)
    d.rounded_rectangle([cx-.55*s,cy-.80*s,cx+.50*s,cy-.20*s], radius=int(.18*s),
                        fill=(255,255,255) if line else (150,215,245), outline=o, width=w)
    for dx in (-.55,.55):
        d.ellipse([cx+dx*s-.28*s,cy+.35*s,cx+dx*s+.28*s,cy+.90*s],
                  fill=(255,255,255) if line else (60,60,60), outline=o, width=w)

def a_sun(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else C['sun']
    d.ellipse([cx-.55*s,cy-.55*s,cx+.55*s,cy+.55*s], fill=col, outline=o, width=w)
    for i in range(12):
        ang=i*math.pi/6
        d.line([cx+.72*s*math.cos(ang),cy+.72*s*math.sin(ang),
                cx+1.05*s*math.cos(ang),cy+1.05*s*math.sin(ang)],
               fill=(30,30,30) if line else C['sun'], width=max(5,w))

def a_moon(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else (250,225,130)
    d.ellipse([cx-1.0*s,cy-1.0*s,cx+1.0*s,cy+1.0*s], fill=col, outline=o, width=w)
    if not line:
        d.ellipse([cx-.35*s,cy-1.05*s,cx+1.30*s,cy+.75*s], fill=(255,255,255))

def a_heart(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else (230,70,100)
    d.ellipse([cx-.95*s,cy-.85*s,cx-.02*s,cy+.08*s], fill=col, outline=o, width=w)
    d.ellipse([cx+.02*s,cy-.85*s,cx+.95*s,cy+.08*s], fill=col, outline=o, width=w)
    d.polygon([(cx-.95*s,cy-.15*s),(cx+.95*s,cy-.15*s),(cx,cy+1.0*s)], fill=col, outline=o, width=w)

def a_umbrella(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else C['grape']
    d.pieslice([cx-s,cy-.9*s,cx+s,cy+.5*s], 180, 360, fill=col, outline=o, width=w)
    d.line([cx,cy-.2*s,cx,cy+.9*s], fill=(30,30,30) if line else C['brown'], width=max(4,w))
    d.arc([cx-.3*s,cy+.6*s,cx,cy+1.05*s], 0, 180, fill=(30,30,30) if line else C['brown'], width=max(4,w))

def a_icecream(d,cx,cy,s,line=False):
    _,o,w=_pen(line)
    d.polygon([(cx-.55*s,cy+.55*s),(cx+.55*s,cy+.55*s),(cx,cy+1.15*s)],
              fill=(255,255,255) if line else (226,170,110), outline=o, width=w)
    d.ellipse([cx-.60*s,cy-.15*s,cx+.60*s,cy+.65*s], fill=(255,255,255) if line else C['pink'], outline=o, width=w)
    d.ellipse([cx-.45*s,cy-.80*s,cx+.45*s,cy+.05*s], fill=(255,255,255) if line else (250,240,180), outline=o, width=w)

def a_kite(d,cx,cy,s,line=False):
    _,o,w=_pen(line); col=(255,255,255) if line else C['mint']
    d.polygon([(cx,cy-s),(cx+s*.75,cy),(cx,cy+s),(cx-s*.75,cy)], fill=col, outline=o, width=w)
    d.line([cx,cy+s,cx-.35*s,cy+1.2*s], fill=(30,30,30) if line else C['brown'], width=max(3,w))

def a_shapes(d,cx,cy,s,line=False):
    _,o,w=_pen(line)
    d.ellipse([cx-s,cy-.9*s,cx-.1*s,cy], fill=(255,255,255) if line else C['coral'], outline=o, width=w)
    d.rectangle([cx+.1*s,cy-.9*s,cx+s,cy], fill=(255,255,255) if line else C['blue'], outline=o, width=w)
    d.polygon([(cx,cy+.15*s),(cx+.55*s,cy+.95*s),(cx-.55*s,cy+.95*s)],
              fill=(255,255,255) if line else C['mint'], outline=o, width=w)

# ---------- gambar realistis 3D (dipakai bila tersedia) ----------
REAL_DIR = "/home/user/hitung-ceria/app/assets3d"
_REAL_CACHE = {}
def real_img(kind):
    if kind in _REAL_CACHE: return _REAL_CACHE[kind]
    p = os.path.join(REAL_DIR, f"{kind}-rgba.png")
    im = Image.open(p).convert("RGBA") if os.path.exists(p) else None
    _REAL_CACHE[kind] = im
    return im

def paste_real(img, kind, cx, cy, box):
    """Tempel gambar realistis di (cx,cy) dengan kotak maksimal `box` px."""
    r = real_img(kind)
    if r is None: return False
    w, h = r.size
    sc = min(box / w, box / h)
    nw, nh = max(1, int(w * sc)), max(1, int(h * sc))
    r2 = r.resize((nw, nh), Image.LANCZOS)
    img.paste(r2, (int(cx - nw / 2), int(cy - nh / 2)), r2)
    return True

ARTS = dict(apple=a_apple, ball=a_ball, cherry=a_cherry, grapes=a_grapes, banana=a_banana,
            orange=a_orange, star=a_star, fish=a_fish, bird=a_bird, cat=a_cat, flower=a_flower,
            tree=a_tree, house=a_house, car=a_car, sun=a_sun, moon=a_moon, heart=a_heart,
            umbrella=a_umbrella, icecream=a_icecream, kite=a_kite, shapes=a_shapes)

# ---------------- kartu A6 ----------------
def make_card(big=None, word=None, caption="", art=None, accent=None, idx=1, total=1):
    W,H = CARD
    img = Image.new("RGB", CARD, (255,255,255)); d = ImageDraw.Draw(img)
    accent = accent or C['coral']
    d.rounded_rectangle([int(W*.06),int(H*.045),int(W*.94),int(H*.145)],
                        radius=int(9*MM/3), fill=accent)
    center(d,(W//2,int(H*.095)), caption, font(int(7.5*MM)), (255,255,255), max_w=int(W*.80))
    if big:
        center(d,(W//2,int(H*.29)), big, font(int(40*MM)), INK, max_w=int(W*.80))
    if art:
        # gambar realistis 3D bila tersedia; jika tidak, ilustrasi vektor
        if not paste_real(img, art, W//2, int(H*.62), int(52*MM)):
            ARTS[art](d, W//2, int(H*.62), int(21*MM))
    if word:
        center(d,(W//2,int(H*.855)), word, font(int(15*MM)), accent, max_w=int(W*.82))
    d.line([int(W*.15),int(H*.895),int(W*.85),int(H*.895)], fill=GREY, width=3)
    center(d,(W//2,int(H*.945)), f"Hitung Ceria  ·  {idx}/{total}", font(int(5.2*MM), False), (140,155,168))
    return img

def number_card(n, idx, total):
    W,H = CARD
    img = Image.new("RGB", CARD, (255,255,255)); d = ImageDraw.Draw(img)
    d.rounded_rectangle([int(W*.06),int(H*.045),int(W*.94),int(H*.145)], radius=int(9*MM/3), fill=C['blue'])
    center(d,(W//2,int(H*.095)), "ANGKA · NUMBER", font(int(7*MM)), (255,255,255), max_w=int(W*.82))
    center(d,(W//2,int(H*.30)), str(n), font(int(46*MM)), INK)
    if n > 0:
        cols = min(n,5); rows = math.ceil(n/5)
        r = int(2.0*MM); gapx = int(W*0.135); gapy = int(3.0*MM)+2*r
        y0 = int(H*0.56); x0 = W//2 - (cols-1)*gapx//2
        for k in range(n):
            cx = x0 + (k % 5)*gapx; cy = y0 + (k//5)*gapy
            d.ellipse([cx-r,cy-r,cx+r,cy+r], fill=C['blue'])
    label = "nol" if n==0 else ("satu" if n==1 else f"{n} titik")
    center(d,(W//2,int(H*.855)), label, font(int(11*MM)), C['blue'])
    d.line([int(W*.15),int(H*.895),int(W*.85),int(H*.895)], fill=GREY, width=3)
    center(d,(W//2,int(H*.945)), f"Hitung Ceria  ·  {idx}/{total}", font(int(5.2*MM), False), (140,155,168))
    return img

def a4_sheet(card_paths):
    """Gabungkan maksimal 4 kartu jadi 1 lembar A4 + garis potong."""
    sheet = Image.new("RGB", A4, (255,255,255))
    cw, ch = A4[0]//2, A4[1]//2
    for i, p in enumerate(card_paths[:4]):
        im = Image.open(p); im = im.resize((cw,ch), Image.LANCZOS)
        sheet.paste(im, ((i%2)*cw, (i//2)*ch)); im.close()
    d = ImageDraw.Draw(sheet)
    d.line([cw,0,cw,A4[1]], fill=(165,165,165), width=2)
    d.line([0,ch,A4[0],ch], fill=(165,165,165), width=2)
    return sheet

def emit_card_set(name, cards, folder):
    """cards: list of PIL image. Simpan PNG + PDF (streaming, hemat memori)."""
    os.makedirs(folder, exist_ok=True)
    paths = []
    for i, im in enumerate(cards, 1):
        p = f"{folder}/{name}-{i:02d}.png"
        im.save(p, dpi=(DPI,DPI)); paths.append(p)
    pages = []
    for k in range(0, len(paths), 4):
        sheet = a4_sheet(paths[k:k+4])
        sp = f"{TMP}/{name}-p{k//4:02d}.png"
        sheet.save(sp, dpi=(DPI,DPI)); pages.append(sp); del sheet
    pdf = f"{folder}/{name}-SEMUA.pdf"
    first = Image.open(pages[0])
    def rest():
        for q in pages[1:]:
            im = Image.open(q); yield im
    first.save(pdf, "PDF", resolution=DPI, save_all=True, append_images=rest())
    first.close()
    return pdf, len(paths), len(pages)

# ---------------- kumpulan konten ----------------
ALFABET = [("Aa","Apel","apple"),("Bb","Bola","ball"),("Cc","Ceri","cherry"),("Dd","Daun","tree"),
           ("Ee","Es Krim","icecream"),("Ff","Ikan","fish"),("Gg","Anggur","grapes"),("Hh","Hati","heart"),
           ("Ii","Bulan","moon"),("Jj","Jeruk","orange"),("Kk","Layangan","kite"),("Ll","Bunga","flower"),
           ("Mm","Matahari","sun"),("Nn","Mobil","car"),("Oo","Bintang","star"),("Pp","Pohon","tree"),
           ("Qq","Rumah","house"),("Rr","Kucing","cat"),("Ss","Payung","umbrella"),("Tt","Bentuk","shapes"),
           ("Uu","Burung","bird"),("Vv","Apel","apple"),("Ww","Bola","ball"),("Xx","Bintang","star"),
           ("Yy","Ikan","fish"),("Zz","Kucing","cat")]
BUAH    = [("Apel","Apple","apple"),("Pisang","Banana","banana"),("Jeruk","Orange","orange"),
           ("Anggur","Grapes","grapes"),("Ceri","Cherry","cherry"),("Semangka","Watermelon","watermelon"),
           ("Nanas","Pineapple","pineapple"),("Mangga","Mango","mango")]
HEWAN   = [("Ikan","Fish","fish"),("Burung","Bird","bird"),("Kucing","Cat","cat"),
           ("Kelinci","Rabbit","rabbit"),("Bebek","Duck","duck"),("Kupu-kupu","Butterfly","butterfly"),
           ("Ayam","Chicken","chicken"),("Gajah","Elephant","elephant"),("Singa","Lion","lion"),
           ("Kura-kura","Turtle","turtle"),("Sapi","Cow","cow"),("Kupu-kupu","Butterfly","butterfly")]
BENTUK  = [("Bentuk","Shapes","shapes"),("Lingkaran","Circle","ball"),("Bintang","Star","star"),
           ("Bulan","Moon","moon"),("Hati","Heart","heart"),("Layangan","Kite","kite")]
MEWARNAI= [("Apel","apple"),("Ikan","fish"),("Kucing","cat"),("Bunga","flower"),("Rumah","house"),
           ("Mobil","car"),("Bintang","star"),("Payung","umbrella"),("Pohon","tree"),("Burung","bird"),
           ("Es Krim","icecream"),("Hati","heart")]

HIJAIYAH = [
 ("ا","Alif","a","أَسَد","asada","Singa","lion"),("ب","Ba","b","بَطَّة","baththah","Bebek","duck"),
 ("ت","Ta","t","تُفَّاح","tuffah","Apel","apple"),("ث","Tsa","ts","ثَوْر","tsaur","Sapi","cow"),
 ("ج","Jim","j","جَزَر","jazar","Wortel","carrot"),("ح","Ha","h","حُوت","hut","Ikan","fish"),
 ("خ","Kho","kh","خُبْز","khubz","Kue","cookie"),("د","Dal","d","دُبّ","dubb","Beruang","star"),
 ("ذ","Dzal","dz","ذُرَة","dzurah","Jagung","carrot"),("ر","Ra","r","رُمَّان","rumman","Delima","cherry"),
 ("ز","Zai","z","زَهْرَة","zahrah","Bunga","flower"),("س","Sin","s","سَمَكَة","samakah","Ikan","fish"),
 ("ش","Syin","sy","شَمْس","syams","Matahari","sun"),("ص","Shad","sh","صَقْر","shaqr","Burung","bird"),
 ("ض","Dhad","dh","ضِفْدَع","dhifda","Katak","turtle"),("ط","Tha","th","طَائِر","tha-ir","Burung","bird"),
 ("ظ","Zha","zh","ظَرْف","zharf","Amplop","kite"),("ع","'Ain","'a","عِنَب","'inab","Anggur","grapes"),
 ("غ","Ghain","gh","غَيْم","ghaim","Awan","balloon"),("ف","Fa","f","فِيل","fil","Gajah","elephant"),
 ("ق","Qaf","q","قَمَر","qamar","Bulan","moon"),("ك","Kaf","k","كِتَاب","kitab","Buku","cookie"),
 ("ل","Lam","l","لَيْمُون","laimun","Jeruk","orange"),("م","Mim","m","مَوْز","mauz","Pisang","banana"),
 ("ن","Nun","n","نَمِر","namir","Macan","lion"),("و","Wau","w","وَرْدَة","wardah","Mawar","flower"),
 ("ه","Ha","h","هِلَال","hilal","Bulan sabit","moon"),("ي","Ya","y","يَد","yad","Tangan","heart"),
]
AR_FONT = None
def arfont(size):
    global AR_FONT
    for cand in ("/tmp/naskh-bold.ttf","/home/user/hitung-ceria/app/fonts/naskh-bold.ttf"):
        if os.path.exists(cand):
            return ImageFont.truetype(cand, size)
    return font(size)

def set_hijaiyah():
    """Kartu hijaiyah: huruf besar di tengah atas, kata arab bersambung, arti, gambar."""
    cs = []
    for i,(hr, nm, bunyi, ar, latin, arti, kind) in enumerate(HIJAIYAH, 1):
        W, H = CARD
        im = Image.new("RGB", CARD, (255,255,255)); d = ImageDraw.Draw(im)
        d.rounded_rectangle([int(W*.06),int(H*.045),int(W*.94),int(H*.145)],
                            radius=int(9*MM/3), fill=C['grape'])
        center(d,(W//2,int(H*.095)), "HIJAIYAH · ARAB", font(int(7.5*MM)), (255,255,255), max_w=int(W*.80))
        # huruf besar
        f = arfont(int(W*0.46))
        try:
            bb = d.textbbox((0,0), hr, font=f, direction="rtl", features=["liga","calt"])
        except Exception:
            bb = d.textbbox((0,0), hr, font=f)
        d.text(((W-(bb[2]-bb[0]))/2 - bb[0], H*0.135 - bb[1]), hr, font=f, fill=INK,
               direction="rtl", features=["liga","calt"])
        # kata arab
        fk = arfont(int(W*0.155))
        try:
            bb2 = d.textbbox((0,0), ar, font=fk, direction="rtl", features=["liga","calt"])
        except Exception:
            bb2 = d.textbbox((0,0), ar, font=fk)
        d.text(((W-(bb2[2]-bb2[0]))/2 - bb2[0], H*0.40 - bb2[1]), ar, font=fk, fill=C['grape'],
               direction="rtl", features=["liga","calt"])
        # nama latin + bunyi
        center(d, (W//2, int(H*0.545)), f"{nm} · {latin} · bunyi {bunyi}",
               font(int(W*0.050)), INK, max_w=int(W*0.90))
        # gambar aset 3D
        if not paste_real(im, kind, W//2, int(H*0.695), int(46*MM)):
            ARTS.get(kind, a_star)(d, W//2, int(H*0.695), int(18*MM))
        center(d, (W//2, int(H*0.885)), arti.upper(), font(int(W*0.068)), C['grape'], max_w=int(W*0.86))
        d.line([int(W*.15),int(H*.905),int(W*.85),int(H*.905)], fill=GREY, width=3)
        center(d,(W//2,int(H*.952)), f"Hitung Ceria  ·  {i}/{len(HIJAIYAH)}", font(int(5.2*MM), False), (140,155,168))
        cs.append(im)
    return emit_card_set("08-hijaiyah-arab", cs, f"{OUT}/flashcard")

def set_alfabet():
    cs = [make_card(big=b, word=w, caption="BAHASA INDONESIA", art=a,
                    accent=C['coral'], idx=i, total=len(ALFABET))
          for i,(b,w,a) in enumerate(ALFABET,1)]
    return emit_card_set("01-alfabet-indonesia", cs, f"{OUT}/flashcard")

def set_angka():
    cs = [number_card(n, n+1, 21) for n in range(21)]
    return emit_card_set("02-angka-0-20", cs, f"{OUT}/flashcard")

def set_kata(name, data, caption, accent):
    cs = [make_card(word=f"{a} · {b}", caption=caption, art=c, accent=accent, idx=i, total=len(data))
          for i,(a,b,c) in enumerate(data,1)]
    return emit_card_set(name, cs, f"{OUT}/flashcard")

def gen_mewarnai():
    folder = f"{OUT}/mewarnai"; os.makedirs(folder, exist_ok=True)
    paths = []
    for i,(nm,art) in enumerate(MEWARNAI, 1):
        img = Image.new("RGB", A4, (255,255,255)); d = ImageDraw.Draw(img)
        d.rectangle([40,40,A4[0]-40,A4[1]-40], outline=(215,222,230), width=4)
        center(d,(A4[0]//2,int(58*MM)), f"Mewarnai: {nm}  ({i}/{len(MEWARNAI)})", font(int(13*MM)), INK,
               max_w=A4[0]-300)
        ARTS[art](d, A4[0]//2, int(150*MM), int(50*MM), line=True)
        center(d,(A4[0]//2,int(268*MM)), "Hitung Ceria — lembar mewarnai", font(int(6*MM), False), (150,165,180))
        p = f"{folder}/mewarnai-{i:02d}-{nm.lower().replace(' ','')}.png"
        img.save(p, dpi=(DPI,DPI)); paths.append(p); del img, d
    pdf = f"{folder}/MEWARNAI-SEMUA.pdf"
    first = Image.open(paths[0])
    def rest():
        for q in paths[1:]:
            im = Image.open(q); yield im
    first.save(pdf,"PDF",resolution=DPI,save_all=True,append_images=rest()); first.close()
    return pdf, len(paths), len(paths)

def gen_menulis():
    folder = f"{OUT}/menulis"; os.makedirs(folder, exist_ok=True)
    paths = []
    for idx,(U,L) in enumerate(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"), 1):
        img = Image.new("RGB", A4, (255,255,255)); d = ImageDraw.Draw(img)
        center(d,(A4[0]//2,int(28*MM)), f"Latihan Menulis:  {U}{L}", font(int(13*MM)), INK)
        top,bot = int(66*MM), int(114*MM)
        for y in (top,(top+bot)//2,bot):
            d.line([int(30*MM),y,A4[0]-int(30*MM),y], fill=(198,214,228), width=4)
        f = font(int(38*MM))
        for k in range(4):
            x = int(44*MM) + k*int(38*MM)
            d.text((x, top-int(9*MM)), U if k%2==0 else L, font=f,
                   fill=(148,168,184) if k==0 else (228,236,242))
        center(d,(A4[0]//2,int(132*MM)), "Tebalkan huruf berwarna gelap, lalu tulis sendiri",
               font(int(7*MM), False), (150,165,180))
        for r in range(3):
            y = int(150*MM) + r*int(38*MM)
            for yy in (y, y+int(15*MM), y+int(30*MM)):
                d.line([int(30*MM),yy,A4[0]-int(30*MM),yy], fill=(224,233,241), width=3)
        center(d,(A4[0]//2,int(283*MM)), "Hitung Ceria — lembar latihan menulis",
               font(int(6*MM), False), (150,165,180))
        p = f"{folder}/menulis-{idx:02d}-{U}{L}.png"
        img.save(p, dpi=(DPI,DPI)); paths.append(p); del img, d
    pdf = f"{folder}/MENULIS-A-Z-SEMUA.pdf"
    first = Image.open(paths[0])
    def rest():
        for q in paths[1:]:
            im = Image.open(q); yield im
    first.save(pdf,"PDF",resolution=DPI,save_all=True,append_images=rest()); first.close()
    return pdf, len(paths), len(paths)

def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    jobs = []
    if only in (None,"alfabet"): jobs.append(("alfabet", set_alfabet))
    if only in (None,"angka"):   jobs.append(("angka", set_angka))
    if only in (None,"buah"):    jobs.append(("buah", lambda: set_kata("03-buah", BUAH, "BUAH · FRUIT", C['red'])))
    if only in (None,"hewan"):   jobs.append(("hewan", lambda: set_kata("04-hewan", HEWAN, "HEWAN · ANIMAL", C['mint'])))
    if only in (None,"bentuk"):  jobs.append(("bentuk", lambda: set_kata("05-bentuk", BENTUK, "BENTUK · SHAPE", C['grape'])))
    if only in (None,"hijaiyah"): jobs.append(("hijaiyah", set_hijaiyah))
    if only in (None,"mewarnai"):jobs.append(("mewarnai", gen_mewarnai))
    if only in (None,"menulis"): jobs.append(("menulis", gen_menulis))
    print("=== PAKET CETAK 300 DPI ===")
    total = 0
    for name, fn in jobs:
        pdf, items, pages = fn()
        sz = os.path.getsize(pdf)//1024; total += sz
        print(f"  {os.path.basename(pdf):34} {items:3} item  {pages:2} hlm  {sz:5} KB", flush=True)
    print(f"  {'TOTAL PDF':34} {'':3}       {'':2}       {total:5} KB")

if __name__ == "__main__":
    main()
