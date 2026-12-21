"""
NOVORA — Curved 3D Product Archive Editorial Artwork Generator
1. Generates 9 bespoke Category Collector Case front covers (474x900) and narrow spines (142x840)
   for EVERY real MongoDB category in warm paper (#ECE8E0 / #F3F0EA), cobalt ink (#1F3FB0),
   charcoal (#141414), halftone dot grids, authentic product artwork, and tactile paperboard wear.
2. Regenerates all 36 warm-paper editorial studio product images (800x800) in client/public/studio-assets/
   matching the Leon Vasari paper archive instead of dark obsidian backgrounds.
3. Composes docs/screenshots/archive-v3/before_after_models.png comparing the previous Sculta concept
   models against the new blueprint-rebuilt Khronos 3DC priority models.
"""
import json
import math
import random
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

REPO = Path("/Users/nikhiltanwar/.gemini/antigravity/scratch/amazon-clone-3d-upgrade")
INV_PATH = REPO / "assets/product-research/catalog_inventory.json"
CASES_DIR = REPO / "client/public/archive-cases"
STUDIO_DIR = REPO / "client/public/studio-assets"
POSTERS_DIR = REPO / "client/public/models/posters"
BEFORE_DIR = REPO / "docs/screenshots/archive-v3/before_models"
COMPARE_OUT = REPO / "docs/screenshots/archive-v3/before_after_models.png"

CASES_DIR.mkdir(parents=True, exist_ok=True)
STUDIO_DIR.mkdir(parents=True, exist_ok=True)

# Locked Leon Vasari Paper & Cobalt Palette
PAPER = (236, 232, 224)
SHEET = (243, 240, 234)
CREAM = (227, 221, 210)
INK = (20, 20, 20)
MUTED = (109, 106, 99)
COBALT = (31, 63, 176)
COBALT_DEEP = (20, 42, 126)
COBALT_MID = (56, 86, 188)
COBALT_PALE = (212, 219, 237)
WARM_DARK = (46, 43, 39)
SLATE = (92, 95, 104)

CATEGORY_META = [
    ("Electronics", "01", "ACOUSTICS & PRECISION DEVICES", "headphones", "COBALT_BAND"),
    ("Laptops", "02", "ULTRA-THIN COMPUTING", "laptop", "HALFTONE_GRID"),
    ("Mobiles", "03", "GRADE-5 TITANIUM TELEPHONY", "smartphone", "ARCHITECTURAL_SPLIT"),
    ("Gaming", "04", "INTERACTIVE HARDWARE", "controller", "DIAGONAL_PRINT"),
    ("Fashion", "05", "ESSENTIAL APPAREL & TEXTILES", "hoodie", "EDITORIAL_FRAME"),
    ("Kitchen", "06", "CULINARY INSTRUMENTS", "espresso", "MONOLITH_PAPER"),
    ("Home", "07", "DOMESTIC LIGHTING & OBJECTS", "lamp", "TECHNICAL_GRID"),
    ("Sports", "08", "ATHLETIC & OUTDOOR GEAR", "dumbbell", "STRIPE_ARCHIVE"),
    ("Books", "09", "MONOGRAPHS & TECHNICAL PRESS", "book", "FOLIO_EDITION"),
]


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def load_font(size: int, bold=False, serif=False):
    candidates = []
    if serif:
        candidates += [
            "/System/Library/Fonts/NewYork.ttf",
            "/System/Library/Fonts/Supplemental/Georgia.ttf",
            "/System/Library/Fonts/Times.ttc",
        ]
    elif bold:
        candidates += [
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
            "/System/Library/Fonts/HelveticaNeue.ttc",
            "/System/Library/Fonts/SFNS.ttf",
        ]
    else:
        candidates += [
            "/System/Library/Fonts/HelveticaNeue.ttc",
            "/System/Library/Fonts/SFNS.ttf",
            "/System/Library/Fonts/Supplemental/Arial.ttf",
        ]
    for p in candidates:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def add_paper_grain(img: Image.Image, seed=42, strength=9):
    """Subtle organic paper fiber grain & edge patina for collector packaging."""
    rng = random.Random(seed)
    w, h = img.size
    noise = Image.new("RGB", (w // 2, h // 2), (128, 128, 128))
    px = noise.load()
    for y in range(h // 2):
        for x in range(w // 2):
            v = 128 + rng.randint(-strength, strength)
            px[x, y] = (v, v - 1, v - 2)
    noise = noise.resize((w, h), Image.BILINEAR)
    # Softly blend paper grain
    out = Image.blend(img, noise, 0.08)
    # Slight warm vignette at packaging edges
    d = ImageDraw.Draw(out, "RGBA")
    d.rectangle([0, 0, w - 1, h - 1], outline=(20, 20, 20, 55), width=2)
    d.rectangle([4, 4, w - 5, h - 5], outline=(255, 252, 245, 95), width=1)
    return out


def draw_halftone_band(d: ImageDraw.ImageDraw, x0, y0, x1, y1, color=COBALT, step=9, radius=1.8):
    for y in range(int(y0), int(y1), step):
        for x in range(int(x0), int(x1), step):
            d.ellipse([x - radius, y - radius, x + radius, y + radius], fill=color)


def draw_editorial_object(d: ImageDraw.ImageDraw, kind: str, cx: int, cy: int, scale=1.0, primary=INK, accent=COBALT):
    """Crisp editorial industrial-design drawings for products & category collector cases."""
    s = scale
    if kind == "headphones":
        d.arc([cx - 105*s, cy - 125*s, cx + 105*s, cy + 70*s], 180, 360, fill=primary, width=max(4, int(14*s)))
        d.arc([cx - 92*s, cy - 112*s, cx + 92*s, cy + 56*s], 180, 360, fill=accent, width=max(2, int(4*s)))
        d.rounded_rectangle([cx - 116*s, cy - 10*s, cx - 72*s, cy + 105*s], radius=int(20*s), fill=primary, outline=accent, width=max(2, int(3*s)))
        d.rounded_rectangle([cx + 72*s, cy - 10*s, cx + 116*s, cy + 105*s], radius=int(20*s), fill=primary, outline=accent, width=max(2, int(3*s)))
        d.rounded_rectangle([cx - 76*s, cy - 2*s, cx - 50*s, cy + 97*s], radius=int(14*s), fill=WARM_DARK)
        d.rounded_rectangle([cx + 50*s, cy - 2*s, cx + 76*s, cy + 97*s], radius=int(14*s), fill=WARM_DARK)
    elif kind == "laptop":
        d.rounded_rectangle([cx - 145*s, cy - 95*s, cx + 145*s, cy + 72*s], radius=int(10*s), fill=primary, outline=accent, width=max(2, int(3*s)))
        d.rectangle([cx - 134*s, cy - 84*s, cx + 134*s, cy + 60*s], fill=COBALT_PALE)
        d.rectangle([cx - 18*s, cy - 84*s, cx + 18*s, cy - 72*s], fill=primary)
        # Architectural grid lines on screen
        for gx in range(-90, 91, 45):
            d.line([(cx + gx*s, cy - 84*s), (cx + gx*s, cy + 60*s)], fill=accent, width=1)
        d.polygon([(cx - 165*s, cy + 72*s), (cx + 165*s, cy + 72*s), (cx + 156*s, cy + 88*s), (cx - 156*s, cy + 88*s)], fill=SLATE, outline=primary, width=2)
    elif kind == "smartphone":
        d.rounded_rectangle([cx - 72*s, cy - 148*s, cx + 72*s, cy + 148*s], radius=int(24*s), fill=primary, outline=accent, width=max(2, int(3*s)))
        d.rounded_rectangle([cx - 62*s, cy - 138*s, cx + 62*s, cy + 138*s], radius=int(18*s), fill=SHEET)
        d.rounded_rectangle([cx - 22*s, cy - 126*s, cx + 22*s, cy - 115*s], radius=int(5*s), fill=primary)
        # Triple camera blueprint echo
        d.rounded_rectangle([cx - 42*s, cy - 60*s, cx + 42*s, cy + 28*s], radius=int(16*s), outline=accent, width=2)
        for lx, ly in [(-18, -36), (-18, 4), (18, -16)]:
            d.ellipse([cx + (lx-13)*s, cy + (ly-13)*s, cx + (lx+13)*s, cy + (ly+13)*s], outline=accent, width=2)
    elif kind == "controller":
        d.rounded_rectangle([cx - 130*s, cy - 58*s, cx + 130*s, cy + 36*s], radius=int(42*s), fill=SHEET, outline=primary, width=max(3, int(4*s)))
        d.rounded_rectangle([cx - 140*s, cy - 22*s, cx - 70*s, cy + 96*s], radius=int(32*s), fill=SHEET, outline=primary, width=max(3, int(4*s)))
        d.rounded_rectangle([cx + 70*s, cy - 22*s, cx + 140*s, cy + 96*s], radius=int(32*s), fill=SHEET, outline=primary, width=max(3, int(4*s)))
        d.rounded_rectangle([cx - 44*s, cy - 48*s, cx + 44*s, cy + 4*s], radius=int(8*s), fill=accent)
        d.ellipse([cx - 64*s, cy + 10*s, cx - 22*s, cy + 52*s], fill=primary)
        d.ellipse([cx + 22*s, cy + 10*s, cx + 64*s, cy + 52*s], fill=primary)
    elif kind == "console":
        d.polygon([(cx - 66*s, cy - 132*s), (cx + 66*s, cy - 118*s), (cx + 58*s, cy + 128*s), (cx - 58*s, cy + 128*s)], fill=primary)
        d.polygon([(cx - 80*s, cy - 138*s), (cx - 42*s, cy - 126*s), (cx - 46*s, cy + 128*s), (cx - 72*s, cy + 128*s)], fill=SHEET, outline=accent, width=3)
        d.polygon([(cx + 80*s, cy - 138*s), (cx + 42*s, cy - 126*s), (cx + 46*s, cy + 128*s), (cx + 72*s, cy + 128*s)], fill=SHEET, outline=accent, width=3)
    elif kind == "mouse":
        d.rounded_rectangle([cx - 66*s, cy - 108*s, cx + 66*s, cy + 114*s], radius=int(62*s), fill=primary, outline=accent, width=3)
        d.line([(cx, cy - 106*s), (cx, cy - 12*s)], fill=SHEET, width=2)
        d.rounded_rectangle([cx - 10*s, cy - 82*s, cx + 10*s, cy - 30*s], radius=int(8*s), fill=accent)
    elif kind == "tv":
        d.rounded_rectangle([cx - 165*s, cy - 104*s, cx + 165*s, cy + 78*s], radius=int(8*s), fill=primary, outline=accent, width=4)
        d.rectangle([cx - 154*s, cy - 93*s, cx + 154*s, cy + 67*s], fill=COBALT_PALE)
        d.rectangle([cx - 12*s, cy + 78*s, cx + 12*s, cy + 114*s], fill=primary)
        d.rounded_rectangle([cx - 76*s, cy + 112*s, cx + 76*s, cy + 124*s], radius=4, fill=accent)
    elif kind == "camera":
        d.rounded_rectangle([cx - 125*s, cy - 76*s, cx + 125*s, cy + 88*s], radius=int(16*s), fill=primary, outline=accent, width=3)
        d.rounded_rectangle([cx - 48*s, cy - 108*s, cx + 48*s, cy - 70*s], radius=int(10*s), fill=primary)
        d.ellipse([cx - 74*s, cy - 60*s, cx + 74*s, cy + 88*s], fill=SHEET, outline=accent, width=6)
        d.ellipse([cx - 46*s, cy - 32*s, cx + 46*s, cy + 60*s], fill=primary, outline=COBALT_PALE, width=3)
    elif kind in ("espresso", "mixer", "airfryer", "blender"):
        d.rounded_rectangle([cx - 95*s, cy - 115*s, cx + 95*s, cy + 120*s], radius=int(14*s), fill=SHEET, outline=primary, width=4)
        d.rectangle([cx - 88*s, cy - 105*s, cx + 88*s, cy - 32*s], fill=accent)
        d.ellipse([cx - 24*s, cy - 90*s, cx + 24*s, cy - 42*s], fill=SHEET, outline=primary, width=3)
        d.rectangle([cx - 34*s, cy - 32*s, cx + 34*s, cy + 4*s], fill=primary)
        d.rounded_rectangle([cx - 26*s, cy + 44*s, cx + 26*s, cy + 96*s], radius=8, fill=CREAM, outline=primary, width=3)
        d.rectangle([cx - 90*s, cy + 96*s, cx + 90*s, cy + 116*s], fill=primary)
    elif kind in ("hoodie", "jacket", "sneaker", "sunglasses"):
        if kind == "sneaker":
            d.rounded_rectangle([cx - 135*s, cy + 28*s, cx + 135*s, cy + 74*s], radius=int(16*s), fill=SHEET, outline=primary, width=4)
            d.polygon([(cx - 120*s, cy + 28*s), (cx - 100*s, cy - 58*s), (cx - 12*s, cy - 58*s), (cx + 125*s, cy + 10*s), (cx + 125*s, cy + 28*s)], fill=accent, outline=primary, width=3)
        elif kind == "sunglasses":
            d.rounded_rectangle([cx - 132*s, cy - 44*s, cx - 18*s, cy + 44*s], radius=int(24*s), fill=primary, outline=accent, width=4)
            d.rounded_rectangle([cx + 18*s, cy - 44*s, cx + 132*s, cy + 44*s], radius=int(24*s), fill=primary, outline=accent, width=4)
            d.line([(cx - 18*s, cy - 10*s), (cx + 18*s, cy - 10*s)], fill=primary, width=6)
        else:
            d.polygon([
                (cx - 76*s, cy - 92*s), (cx + 76*s, cy - 92*s), (cx + 144*s, cy + 28*s),
                (cx + 98*s, cy + 56*s), (cx + 72*s, cy - 12*s), (cx + 76*s, cy + 120*s),
                (cx - 76*s, cy + 120*s), (cx - 72*s, cy - 12*s), (cx - 98*s, cy + 56*s), (cx - 144*s, cy + 28*s)
            ], fill=accent, outline=primary, width=4)
            d.chord([cx - 48*s, cy - 128*s, cx + 48*s, cy - 54*s], 180, 360, fill=primary)
    elif kind in ("lamp", "chair", "purifier"):
        if kind == "chair":
            d.rounded_rectangle([cx - 64*s, cy - 120*s, cx + 64*s, cy + 6*s], radius=int(24*s), fill=accent, outline=primary, width=3)
            d.rounded_rectangle([cx - 78*s, cy + 10*s, cx + 78*s, cy + 40*s], radius=int(12*s), fill=primary)
            d.line([(cx, cy + 40*s), (cx, cy + 112*s)], fill=primary, width=8)
            d.line([(cx - 70*s, cy + 114*s), (cx + 70*s, cy + 114*s)], fill=primary, width=6)
        else:
            d.polygon([(cx - 56*s, cy - 115*s), (cx + 56*s, cy - 115*s), (cx + 96*s, cy - 10*s), (cx - 96*s, cy - 10*s)], fill=accent, outline=primary, width=3)
            d.line([(cx, cy - 10*s), (cx, cy + 108*s)], fill=primary, width=7)
            d.rounded_rectangle([cx - 64*s, cy + 104*s, cx + 64*s, cy + 124*s], radius=8, fill=primary)
    elif kind in ("dumbbell", "tent", "mat"):
        d.rectangle([cx - 78*s, cy - 12*s, cx + 78*s, cy + 12*s], fill=primary)
        d.rounded_rectangle([cx - 116*s, cy - 68*s, cx - 72*s, cy + 68*s], radius=int(12*s), fill=accent, outline=primary, width=3)
        d.rounded_rectangle([cx + 72*s, cy - 68*s, cx + 116*s, cy + 68*s], radius=int(12*s), fill=accent, outline=primary, width=3)
        d.rounded_rectangle([cx - 134*s, cy - 48*s, cx - 116*s, cy + 48*s], radius=int(8*s), fill=primary)
        d.rounded_rectangle([cx + 116*s, cy - 48*s, cx + 134*s, cy + 48*s], radius=int(8*s), fill=primary)
    elif kind == "book":
        d.rounded_rectangle([cx - 88*s, cy - 126*s, cx + 92*s, cy + 126*s], radius=int(8*s), fill=accent, outline=primary, width=4)
        d.rectangle([cx - 88*s, cy - 126*s, cx - 58*s, cy + 126*s], fill=COBALT_DEEP)
        d.rectangle([cx - 38*s, cy - 84*s, cx + 68*s, cy - 26*s], fill=SHEET)
        d.line([(cx - 38*s, cy + 18*s), (cx + 68*s, cy + 18*s)], fill=SHEET, width=4)
        d.line([(cx - 38*s, cy + 40*s), (cx + 42*s, cy + 40*s)], fill=SHEET, width=3)
    else:
        d.ellipse([cx - 78*s, cy - 78*s, cx + 78*s, cy + 78*s], fill=accent, outline=primary, width=4)


def detect_kind(title: str, category: str) -> str:
    t = title.lower()
    if any(k in t for k in ("headphone", "wh-1000", "airpods")): return "headphones"
    if any(k in t for k in ("macbook", "laptop", "xps", "pavilion")): return "laptop"
    if any(k in t for k in ("iphone", "galaxy", "oneplus", "phone")): return "smartphone"
    if any(k in t for k in ("watch", "smartwatch")): return "watch"
    if any(k in t for k in ("speaker", "echo", "jbl")): return "speaker"
    if "mouse" in t: return "mouse"
    if "tv" in t or "qled" in t: return "tv"
    if "camera" in t: return "camera"
    if "controller" in t or "dualsense" in t: return "controller"
    if "playstation" in t or "ps5" in t or "console" in t or "switch" in t: return "console"
    if "espresso" in t or "coffee" in t: return "espresso"
    if "mixer" in t: return "mixer"
    if "fryer" in t: return "airfryer"
    if "blender" in t: return "blender"
    if "sneaker" in t or "shoe" in t or "runner" in t: return "sneaker"
    if "sunglass" in t: return "sunglasses"
    if "hoodie" in t or "jacket" in t or "shirt" in t or "denim" in t: return "hoodie"
    if "chair" in t: return "chair"
    if "lamp" in t or "light" in t or "purifier" in t: return "lamp"
    if "book" in t or "atomic" in t or "pragmatic" in t or category == "Books": return "book"
    if category == "Sports": return "dumbbell"
    return "headphones"


def generate_category_cases(cat_counts: dict):
    """Build 9 physical collector-case cover (474x900) and spine (142x840) assets."""
    f_huge = load_font(56, bold=True)
    f_med = load_font(28, bold=True)
    f_sub = load_font(15, bold=True)
    f_sm = load_font(13, bold=False)
    f_serif = load_font(17, serif=True)

    for idx, (cat, num, subtitle, kind, layout) in enumerate(CATEGORY_META):
        count = cat_counts.get(cat, 0)
        slug = slugify(cat)

        # ---- FRONT COVER (474 x 900) ----
        W, H = 474, 900
        # Vary base paper tone subtly across editions while staying 100% inside paper + cobalt identity
        dark_cover = idx in (0, 2, 5, 7)
        bg = COBALT if dark_cover else SHEET
        fg = SHEET if dark_cover else COBALT
        sub_fg = COBALT_PALE if dark_cover else MUTED
        ink_fg = PAPER if dark_cover else INK

        img = Image.new("RGB", (W, H), bg)
        d = ImageDraw.Draw(img)

        # Architectural frame & editorial print structure
        d.rectangle([20, 20, W - 20, H - 20], outline=fg, width=2)
        d.line([(20, 96), (W - 20, 96)], fill=fg, width=1)
        d.line([(20, H - 140), (W - 20, H - 140)], fill=fg, width=1)

        # Top cataloging header
        d.text((36, 40), f"NOVORA ARCHIVE", fill=fg, font=f_sub)
        d.text((36, 62), f"COLLECTION {num}", fill=sub_fg, font=f_sm)
        d.text((W - 36, 48), f"{count:02d} OBJECTS", fill=fg, font=f_sub, anchor="rm")

        # Editorial art box (middle 122..640)
        art_bg = PAPER if dark_cover else PAPER
        d.rectangle([36, 124, W - 36, 636], fill=art_bg, outline=fg, width=1)
        # Decorative cobalt halftone band
        draw_halftone_band(d, 44, 132, W - 44, 198, color=COBALT_PALE if not dark_cover else COBALT_MID, step=10, radius=1.7)
        draw_halftone_band(d, 44, 574, W - 44, 628, color=COBALT_PALE if not dark_cover else COBALT_MID, step=10, radius=1.5)
        # Fine crosshair registration marks
        d.line([(W // 2, 136), (W // 2, 624)], fill=COBALT_PALE, width=1)
        d.line([(48, 380), (W - 48, 380)], fill=COBALT_PALE, width=1)

        # Use real rebuilt 3D model poster for Electronics, Laptops, Mobiles!
        poster_map = {
            "Electronics": POSTERS_DIR / "headphones.png",
            "Laptops": POSTERS_DIR / "laptop.png",
            "Mobiles": POSTERS_DIR / "smartphone.png",
        }
        if cat in poster_map and poster_map[cat].exists():
            pm = Image.open(poster_map[cat]).convert("RGBA")
            pm.thumbnail((340, 340), Image.Resampling.LANCZOS)
            px = (W - pm.width) // 2
            py = 382 - pm.height // 2
            # Subtle soft paper contact shadow
            sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            sd = ImageDraw.Draw(sh)
            sd.ellipse([W//2 - 120, 514, W//2 + 120, 554], fill=(20, 20, 20, 44))
            sh = sh.filter(ImageFilter.GaussianBlur(14))
            img = Image.alpha_composite(img.convert("RGBA"), sh)
            img.paste(pm, (px, py), pm)
            img = img.convert("RGB")
            d = ImageDraw.Draw(img)
        else:
            draw_editorial_object(d, kind, W // 2, 382, scale=1.08, primary=INK, accent=COBALT)

        # Clean paper badges so serial tag & edition never clash with halftone dots
        d.rectangle([44, 136, 152, 178], fill=PAPER)
        d.text((52, 141), f"NO.{num}", fill=COBALT, font=f_med)
        d.rectangle([W - 156, 598, W - 44, 626], fill=PAPER)
        d.text((W - 52, 606), "EDITION 2026", fill=MUTED, font=f_sm, anchor="rm")

        # Bottom title block (clean clear spacing above divider at y=760)
        d.text((36, 656), cat.upper(), fill=fg, font=f_huge)
        d.text((36, 726), subtitle, fill=sub_fg, font=f_sm)
        d.text((36, 774), f"NOVORA Curated {cat} · Archival Index", fill=ink_fg, font=f_serif)
        # Barcode-like catalog ticks
        bx = 36
        for bi in range(28):
            bw = 2 if bi % 3 else 4
            d.rectangle([bx, 818, bx + bw, 856], fill=fg)
            bx += bw + (4 if bi % 2 else 3)
        d.text((W - 36, 842), f"NVR-{num}-{count:02d}", fill=fg, font=f_sub, anchor="rm")

        img = add_paper_grain(img, seed=100 + idx)
        img.save(CASES_DIR / f"{slug}-cover.png", "PNG", optimize=True)

        # ---- SIDE SPINE (142 x 840) ----
        SW, SH = 142, 840
        sp_bg = COBALT if dark_cover else SHEET
        sp_fg = SHEET if dark_cover else COBALT
        sp_sub = COBALT_PALE if dark_cover else MUTED

        sp = Image.new("RGB", (SW, SH), sp_bg)
        sd = ImageDraw.Draw(sp)
        sd.rectangle([10, 10, SW - 10, SH - 10], outline=sp_fg, width=2)
        sd.line([(10, 98), (SW - 10, 98)], fill=sp_fg, width=1)
        sd.line([(10, SH - 116), (SW - 10, SH - 116)], fill=sp_fg, width=1)

        # Top index number
        sd.text((SW // 2, 40), "NVR", fill=sp_sub, font=f_sm, anchor="mm")
        sd.text((SW // 2, 70), num, fill=sp_fg, font=f_med, anchor="mm")

        # Vertical rotated category title down the spine (like museum catalog bindings!)
        txt_canvas = Image.new("RGBA", (540, 110), (0, 0, 0, 0))
        td = ImageDraw.Draw(txt_canvas)
        td.text((270, 55), cat.upper(), fill=sp_fg + (255,), font=load_font(46, bold=True), anchor="mm")
        rot = txt_canvas.rotate(-90, expand=True)
        sp.paste(rot, ((SW - rot.width) // 2, 136), rot)

        # Bottom count + miniature mark
        sd.rectangle([34, SH - 94, SW - 34, SH - 88], fill=sp_fg)
        sd.text((SW // 2, SH - 62), f"{count:02d} ITEMS", fill=sp_fg, font=f_sm, anchor="mm")
        sd.text((SW // 2, SH - 36), "NOVORA", fill=sp_sub, font=f_sm, anchor="mm")

        sp = add_paper_grain(sp, seed=300 + idx)
        sp.save(CASES_DIR / f"{slug}-spine.png", "PNG", optimize=True)

    print(f"Generated {len(CATEGORY_META)} Category Collector Case covers & spines in client/public/archive-cases/")


def generate_warm_paper_studio_products(inv: list):
    """Regenerate all 36 studio product images on warm paper (#ECE8E0 -> #F3F0EA) with cobalt technical frames."""
    f_lbl = load_font(16, bold=True)
    f_sm = load_font(13)
    poster_lookup = {
        "headphones": POSTERS_DIR / "headphones.png",
        "laptop": POSTERS_DIR / "laptop.png",
        "smartphone": POSTERS_DIR / "smartphone.png",
        "watch": POSTERS_DIR / "smartwatch.png",
        "speaker": POSTERS_DIR / "speaker.png",
    }

    for idx, p in enumerate(inv):
        slug = slugify(p["title"])
        kind = detect_kind(p["title"], p["category"])
        W = 800
        img = Image.new("RGB", (W, W), PAPER)
        d = ImageDraw.Draw(img)
        # Subtle warm paper studio cyclorama gradient
        for y in range(W):
            t = y / W
            c = tuple(int(SHEET[i] * (1 - t * 0.45) + CREAM[i] * (t * 0.45)) for i in range(3))
            d.line([(0, y), (W, y)], fill=c)
        # Fine drafting hairline border
        d.rectangle([28, 28, W - 28, W - 28], outline=COBALT_PALE, width=2)
        d.line([(28, int(W * 0.78)), (W - 28, int(W * 0.78))], fill=COBALT_PALE, width=1)

        # Contact shadow
        sh = Image.new("RGBA", (W, W), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sh)
        sd.ellipse([210, 560, 590, 628], fill=(20, 20, 20, 42))
        sh = sh.filter(ImageFilter.GaussianBlur(22))
        img = Image.alpha_composite(img.convert("RGBA"), sh).convert("RGB")
        d = ImageDraw.Draw(img)

        if kind in poster_lookup and poster_lookup[kind].exists():
            pm = Image.open(poster_lookup[kind]).convert("RGBA")
            pm.thumbnail((520, 520), Image.Resampling.LANCZOS)
            img.paste(pm, ((W - pm.width) // 2, 375 - pm.height // 2), pm)
            d = ImageDraw.Draw(img)
        else:
            draw_editorial_object(d, kind, W // 2, 385, scale=1.45, primary=INK, accent=COBALT)

        # Minimal archival catalog caption at bottom of plate
        d.text((48, 650), p["brand"].upper(), fill=COBALT, font=f_lbl)
        d.text((48, 676), p["title"][:44], fill=INK, font=load_font(22, bold=True))
        d.text((48, 712), f"CAT: {p['category'].upper()}  ·  NOVORA ARCHIVE EDITION", fill=MUTED, font=f_sm)
        d.text((W - 48, 650), f"₹{p['price']}", fill=COBALT, font=load_font(22, bold=True), anchor="rt")

        img = add_paper_grain(img, seed=500 + idx, strength=6)
        img.save(STUDIO_DIR / f"{slug}.png", "PNG", optimize=True)

    print(f"Regenerated {len(inv)} warm-paper studio product plates in client/public/studio-assets/")


def generate_before_after_comparison():
    """Side-by-side Before (Obsidian Gold concept) vs After (Khronos 3DC Blueprint-Rebuilt) comparison board."""
    W, H = 1800, 1220
    img = Image.new("RGB", (W, H), SHEET)
    d = ImageDraw.Draw(img)
    d.rectangle([28, 28, W - 28, H - 28], outline=COBALT, width=3)
    d.line([(28, 118), (W - 28, 118)], fill=COBALT, width=2)

    f_h1 = load_font(32, bold=True)
    f_h2 = load_font(20, bold=True)
    f_sm = load_font(15)
    f_xs = load_font(13)

    d.text((54, 48), "NOVORA — BEFORE & AFTER 3D PRODUCT MODEL ACCURACY COMPARISON", fill=COBALT, font=f_h1)
    d.text((54, 88), "LEFT: PREVIOUS GENERIC CONCEPT MODELS  ·  RIGHT: BLUEPRINT-REBUILT KHRONOS 3DC 1:1 METER MODELS", fill=MUTED, font=f_sm)

    manifest = json.loads((REPO / "client/public/models/manifest.json").read_text())
    before_manifest = json.loads((BEFORE_DIR / "before_manifest.json").read_text())
    m_after = {x["id"]: x for x in manifest}
    m_before = {x["id"]: x for x in before_manifest}

    rows = [
        ("headphones", "SONY WH-1000XM6 WIRELESS HEADPHONES",
         "Circular drum cups, synthetic gold rings, fixed rigid yokes",
         "Contoured oval cups (~96×78mm est.), inward-folding hinge knuckles, 12-mic ports, 3.5mm + USB-C"),
        ("smartphone", "APPLE IPHONE 16 PRO",
         "Oversized 77×160×9.0mm generic frame, gold rings, missing Camera Control & USB-C",
         "Verified 71.5×149.6×8.25mm Grade 5 Titanium, flush sapphire Camera Control, Action btn, USB-C + acoustic holes"),
        ("laptop", "APPLE MACBOOK AIR 13-INCH (M4)",
         "Oversized 326×226×13.5mm base, gold rim, inaccurate side speaker grilles",
         "Verified 304.1×215.0×11.3mm flat CNC aluminum, MagSafe 3 + 2× TB4 + 3.5mm, Touch ID, 12MP camera notch"),
    ]

    for r_i, (slug, title, b_note, a_note) in enumerate(rows):
        y0 = 140 + r_i * 348
        y1 = y0 + 328
        d.rectangle([52, y0, W - 52, y1], fill=PAPER, outline=COBALT_PALE, width=2)
        d.text((74, y0 + 16), f"0{r_i + 1} / {title}", fill=COBALT, font=f_h2)

        # Before box
        bx0, by0, bx1, by1 = 74, y0 + 50, 860, y1 - 18
        d.rectangle([bx0, by0, bx1, by1], fill=(224, 219, 210), outline=MUTED, width=1)
        d.text((bx0 + 14, by0 + 10), f"BEFORE — {m_before[slug]['triangles']} tris · {m_before[slug]['sizeKB']} KB", fill=MUTED, font=f_xs)
        d.text((bx0 + 14, by1 - 26), b_note, fill=INK, font=f_xs)
        bp = BEFORE_DIR / f"{slug}_before.png"
        if bp.exists():
            im = Image.open(bp).convert("RGBA")
            im.thumbnail((200, 200), Image.Resampling.LANCZOS)
            img.paste(im, (bx0 + (bx1 - bx0 - im.width) // 2, by0 + 34), im)

        # After box
        ax0, ay0, ax1, ay1 = 910, y0 + 50, W - 74, y1 - 18
        d.rectangle([ax0, ay0, ax1, ay1], fill=SHEET, outline=COBALT, width=2)
        bbox_str = " × ".join(str(v) for v in m_after[slug]["boundingBoxMmXYZ"])
        d.text((ax0 + 14, ay0 + 10), f"AFTER (KHRONOS 3DC) — {m_after[slug]['triangles']} tris · {m_after[slug]['sizeKB']} KB · bbox {bbox_str} mm", fill=COBALT, font=f_xs)
        d.text((ax0 + 14, ay1 - 26), a_note, fill=INK, font=f_xs)
        ap = POSTERS_DIR / f"{slug}.png"
        if ap.exists():
            im = Image.open(ap).convert("RGBA")
            im.thumbnail((200, 200), Image.Resampling.LANCZOS)
            img.paste(im, (ax0 + (ax1 - ax0 - im.width) // 2, ay0 + 34), im)

        # Cobalt arrow between Before & After
        midy = (by0 + by1) // 2
        d.line([(868, midy), (900, midy)], fill=COBALT, width=3)
        d.polygon([(902, midy), (892, midy - 7), (892, midy + 7)], fill=COBALT)

    img.save(COMPARE_OUT, "PNG", optimize=True)
    print(f"Saved Before-vs-After model comparison board to {COMPARE_OUT}")


def main():
    inv = json.loads(INV_PATH.read_text())
    cat_counts = {}
    for p in inv:
        cat_counts[p["category"]] = cat_counts.get(p["category"], 0) + 1
    generate_category_cases(cat_counts)
    generate_warm_paper_studio_products(inv)
    generate_before_after_comparison()


if __name__ == "__main__":
    main()
