"""
NOVORA — 3D-Rendered Category Collector Case Cover & Spine Generator
Replaces ALL simplified icons on the 9 Category Collector Cases with genuine
Blender 5.2 EEVEE 3D renders of actual products inside each category!
"""
import json
import random
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

REPO = Path(__file__).resolve().parent.parent
ASSETS_ROOT = REPO / "assets/products"
CASES_DIR = REPO / "client/public/archive-cases"
CASES_DIR.mkdir(parents=True, exist_ok=True)

PAPER = (236, 232, 224)
SHEET = (243, 240, 234)
INK = (20, 20, 20)
MUTED = (109, 106, 99)
COBALT = (31, 63, 176)
COBALT_DEEP = (20, 42, 126)
COBALT_PALE = (214, 222, 240)

# Strictly real MongoDB product IDs belonging to each category!
CATEGORY_COVERS = [
    ("Electronics", "01", "ACOUSTICS & PRECISION DEVICES", "6b28200b19f46361d0db3b18", "6b28200b19f46361d0db3b1e", "COBALT_BAND"),
    ("Laptops", "02", "ULTRA-THIN COMPUTING", "6b28200b19f46361d0db3b15", "6b28200b19f46361d0db3b16", "HALFTONE_GRID"),
    ("Mobiles", "03", "GRADE-5 TITANIUM TELEPHONY", "6b28200b19f46361d0db3b12", "6b28200b19f46361d0db3b13", "ARCHITECTURAL_SPLIT"),
    ("Gaming", "04", "INTERACTIVE HARDWARE", "6b28200b19f46361d0db3b1a", "6b28200b19f46361d0db3b28", "DIAGONAL_PRINT"),
    ("Fashion", "05", "ESSENTIAL APPAREL & TEXTILES", "6b28200b19f46361d0db3b1f", "6b28200b19f46361d0db3b20", "EDITORIAL_FRAME"),
    ("Kitchen", "06", "CULINARY INSTRUMENTS", "6b28200b19f46361d0db3b24", "6b28200b19f46361d0db3b23", "MONOLITH_PAPER"),
    ("Home", "07", "DOMESTIC LIGHTING & OBJECTS", "6b28200b19f46361d0db3b30", "6b28200b19f46361d0db3b31", "TECHNICAL_GRID"),
    ("Sports", "08", "ATHLETIC & OUTDOOR GEAR", "6b28200b19f46361d0db3b2c", "6b28200b19f46361d0db3b2d", "STRIPE_ARCHIVE"),
    ("Books", "09", "MONOGRAPHS & TECHNICAL PRESS", "6b28200b19f46361d0db3b22", "6b28200b19f46361d0db3b21", "FOLIO_EDITION"),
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


def add_paper_grain(img: Image.Image, seed=42, strength=8):
    rng = random.Random(seed)
    w, h = img.size
    noise = Image.new("RGB", (w // 2, h // 2), (128, 128, 128))
    px = noise.load()
    for y in range(h // 2):
        for x in range(w // 2):
            v = 128 + rng.randint(-strength, strength)
            px[x, y] = (v, v - 1, v - 2)
    noise = noise.resize((w, h), Image.BILINEAR)
    out = Image.blend(img, noise, 0.06)
    d = ImageDraw.Draw(out, "RGBA")
    d.rectangle([0, 0, w - 1, h - 1], outline=(20, 20, 20, 62), width=2)
    d.rectangle([4, 4, w - 5, h - 5], outline=(255, 252, 245, 95), width=1)
    return out


def draw_halftone(d, x0, y0, x1, y1, color=COBALT, step=10, r=1.6):
    for y in range(int(y0), int(y1), step):
        for x in range(int(x0), int(x1), step):
            d.ellipse([x - r, y - r, x + r, y + r], fill=color)


def crop_fit_rgba(png_path: Path, max_w: int, max_h: int) -> Image.Image:
    im = Image.open(png_path).convert("RGBA")
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    im.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)
    return im


def paste_with_shadow(base: Image.Image, fg: Image.Image, cx: int, cy: int, shadow_alpha=44):
    w, h = fg.size
    x = int(cx - w / 2)
    y = int(cy - h / 2)
    # Soft studio contact shadow below the 3D object
    sh = Image.new("RGBA", base.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sw = int(w * 0.72)
    sh_h = max(16, int(sw * 0.16))
    sy = min(base.height - 30, y + h - int(sh_h * 0.3))
    sd.ellipse([cx - sw // 2, sy - sh_h // 2, cx + sw // 2, sy + sh_h // 2], fill=(22, 20, 18, shadow_alpha))
    sh = sh.filter(ImageFilter.GaussianBlur(radius=14))
    comp = Image.alpha_composite(base.convert("RGBA"), sh)
    comp.alpha_composite(fg, (x, y))
    return comp


def build_cover(cat, col_no, subtitle, hero_id, sec_id, layout, count, manifest_map):
    W, H = 474, 900
    im = Image.new("RGBA", (W, H), SHEET + (255,))
    d = ImageDraw.Draw(im, "RGBA")

    # Subtle architectural cobalt layout variation per collection
    if layout == "COBALT_BAND":
        d.rectangle([0, 0, W, 118], fill=COBALT)
        draw_halftone(d, 22, 134, W - 22, 210, COBALT_PALE, step=9, r=1.5)
    elif layout == "HALFTONE_GRID":
        draw_halftone(d, 20, 128, W - 20, 290, COBALT_PALE, step=10, r=1.8)
        d.line([(24, 118), (W - 24, 118)], fill=COBALT, width=2)
    elif layout == "ARCHITECTURAL_SPLIT":
        d.rectangle([0, 118, W, 598], fill=PAPER)
        for gx in range(36, W, 48):
            d.line([(gx, 118), (gx, 598)], fill=(31, 63, 176, 26), width=1)
        for gy in range(138, 598, 48):
            d.line([(0, gy), (W, gy)], fill=(31, 63, 176, 26), width=1)
    elif layout == "DIAGONAL_PRINT":
        d.polygon([(0, 118), (W, 118), (W, 250), (0, 340)], fill=(31, 63, 176, 22))
        d.line([(24, 118), (W - 24, 118)], fill=COBALT, width=2)
    elif layout == "EDITORIAL_FRAME":
        d.rectangle([22, 132, W - 22, 608], fill=PAPER, outline=COBALT, width=2)
    elif layout == "MONOLITH_PAPER":
        d.rectangle([0, 118, W, 616], fill=PAPER)
        d.line([(24, 118), (W - 24, 118)], fill=COBALT, width=2)
        d.line([(24, 616), (W - 24, 616)], fill=COBALT, width=1)
    elif layout == "TECHNICAL_GRID":
        for gx in range(24, W - 12, 36):
            d.line([(gx, 126), (gx, 608)], fill=(31, 63, 176, 30), width=1)
        for gy in range(126, 612, 36):
            d.line([(24, gy), (W - 24, gy)], fill=(31, 63, 176, 30), width=1)
    elif layout == "STRIPE_ARCHIVE":
        for y in range(126, 174, 10):
            d.line([(24, y), (W - 24, y)], fill=COBALT, width=2)
    else:  # FOLIO_EDITION
        d.rectangle([24, 128, W - 24, 610], fill=PAPER, outline=COBALT, width=2)
        d.rectangle([32, 136, W - 32, 602], outline=(31, 63, 176, 90), width=1)

    # Top header branding bar
    is_dark_hdr = layout == "COBALT_BAND"
    hdr_col = SHEET if is_dark_hdr else COBALT
    sub_col = COBALT_PALE if is_dark_hdr else MUTED
    f_kicker = load_font(15, bold=True)
    f_no = load_font(36, bold=True)
    f_title = load_font(48, bold=True)
    f_sub = load_font(14, bold=True)
    f_meta = load_font(13, bold=False)
    f_serif = load_font(16, serif=True)

    d.text((28, 28), "NOVORA ARCHIVE", fill=hdr_col, font=f_kicker)
    d.text((28, 52), f"COLLECTION {col_no}  /  3D EDITION", fill=sub_col, font=f_meta)
    d.text((W - 28, 26), col_no, fill=hdr_col, font=f_no, anchor="ra")
    if not is_dark_hdr:
        d.line([(24, 96), (W - 24, 96)], fill=COBALT, width=2)

    # Composite REAL Blender 3D transparent renders!
    hero_png = ASSETS_ROOT / hero_id / "renders/perspective_transparent.png"
    sec_png = ASSETS_ROOT / sec_id / "renders/perspective_transparent.png"

    # Drafting crosshair behind hero 3D render
    cx, cy = W // 2, 366
    d.line([(cx - 175, cy), (cx + 175, cy)], fill=(31, 63, 176, 52), width=1)
    d.line([(cx, cy - 185), (cx, cy + 185)], fill=(31, 63, 176, 52), width=1)
    d.ellipse([cx - 154, cy - 154, cx + 154, cy + 154], outline=(31, 63, 176, 65), width=1)

    if hero_png.exists():
        hero_im = crop_fit_rgba(hero_png, 345, 365)
        im = paste_with_shadow(im, hero_im, cx - 18, cy - 4, shadow_alpha=48)
    if sec_png.exists():
        # Small crisp framed secondary 3D object specimen inset at bottom-right of artwork zone
        sec_im = crop_fit_rgba(sec_png, 128, 128)
        d = ImageDraw.Draw(im, "RGBA")
        bx0, by0, bx1, by1 = W - 166, 456, W - 26, 598
        d.rectangle([bx0, by0, bx1, by1], fill=SHEET + (242,), outline=COBALT, width=2)
        d.text((bx0 + 8, by0 + 6), "SPECIMEN 02", fill=COBALT, font=load_font(10, bold=True))
        im = paste_with_shadow(im, sec_im, (bx0 + bx1) // 2, (by0 + by1) // 2 + 8, shadow_alpha=24)

    # Editorial lower typography block (exact NOVORA cobalt-on-paper layout)
    d = ImageDraw.Draw(im, "RGBA")
    d.line([(24, 624), (W - 24, 624)], fill=COBALT, width=2)
    d.text((28, 642), f"NVR-{col_no}  ·  {count} VERIFIED 3D OBJECTS", fill=MUTED, font=f_sub)
    d.text((28, 672), cat.upper(), fill=COBALT, font=f_title)
    d.text((28, 732), subtitle, fill=INK, font=f_sub)

    hero_title = manifest_map.get(hero_id, {}).get("title", "")
    sec_title = manifest_map.get(sec_id, {}).get("title", "")
    feat_line = f"Featuring {hero_title}" + (f" & {sec_title}" if sec_title else "")
    if len(feat_line) > 48:
        feat_line = feat_line[:45] + "..."
    d.text((28, 764), feat_line, fill=MUTED, font=f_serif)

    # Bottom technical footer bar
    d.line([(24, 822), (W - 24, 822)], fill=(31, 63, 176, 110), width=1)
    d.text((28, 840), "100% 3D MODELS · BLUEPRINTS · KHRONOS 3DC", fill=COBALT, font=load_font(12, bold=True))
    d.rectangle([W - 92, 836, W - 28, 864], fill=COBALT)
    d.text((W - 60, 850), "OPEN", fill=SHEET, font=load_font(13, bold=True), anchor="mm")

    out = add_paper_grain(im.convert("RGB"), seed=int(col_no) * 19 + 7)
    out.save(CASES_DIR / f"{slugify(cat)}-cover.png", "PNG", optimize=True)


def build_spine(cat, col_no, count):
    W, H = 142, 840
    im = Image.new("RGB", (W, H), COBALT)
    d = ImageDraw.Draw(im)
    d.rectangle([10, 10, W - 10, H - 10], outline=SHEET, width=2)
    d.rectangle([10, 10, W - 10, 116], fill=SHEET)
    d.text((W // 2, 42), "NOVORA", fill=COBALT, font=load_font(18, bold=True), anchor="mm")
    d.text((W // 2, 80), col_no, fill=COBALT, font=load_font(40, bold=True), anchor="mm")

    # Vertical rotated category title
    txt_im = Image.new("RGBA", (540, 96), (0, 0, 0, 0))
    td = ImageDraw.Draw(txt_im)
    td.text((270, 48), cat.upper(), fill=SHEET, font=load_font(42, bold=True), anchor="mm")
    rot = txt_im.rotate(90, expand=True)
    im.paste(rot, ((W - rot.width) // 2, 140), rot)

    d.line([(22, 718), (W - 22, 718)], fill=SHEET, width=1)
    d.text((W // 2, 754), f"{count} OBJECTS", fill=COBALT_PALE, font=load_font(14, bold=True), anchor="mm")
    d.text((W // 2, 788), "3D · BP", fill=SHEET, font=load_font(16, bold=True), anchor="mm")

    out = add_paper_grain(im, seed=int(col_no) * 31 + 3, strength=6)
    out.save(CASES_DIR / f"{slugify(cat)}-spine.png", "PNG", optimize=True)


def main():
    manifest = json.loads((ASSETS_ROOT / "library_manifest.json").read_text())
    manifest_map = {m["productId"]: m for m in manifest}
    cat_counts = {}
    for m in manifest:
        cat_counts[m["category"]] = cat_counts.get(m["category"], 0) + 1

    for cat, col_no, subtitle, hero_id, sec_id, layout in CATEGORY_COVERS:
        cnt = cat_counts.get(cat, 0)
        build_cover(cat, col_no, subtitle, hero_id, sec_id, layout, cnt, manifest_map)
        build_spine(cat, col_no, cnt)
        print(f"Generated 3D-rendered collector case & spine for {col_no} {cat} ({cnt} products)")


if __name__ == "__main__":
    main()
