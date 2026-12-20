"""
Offline Studio Product Image Generator — NOVORA 3D Champagne Edition
Replaces all legacy random picsum.photos landscape placeholders with cohesive,
category-accurate, original high-resolution studio demonstration visuals (800x800 PNG)
rendered on warm limestone/ivory studio cycloramas (#F4F0E8 -> #E8DFD1).
"""
import math
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

REPO = Path("/Users/nikhiltanwar/.gemini/antigravity/scratch/amazon-clone-3d-upgrade")
OUT_DIR = REPO / "client/public/studio-assets"
POSTER_DIR = REPO / "client/public/models/posters"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Locked Obsidian Gold Dark Studio Palette
OBSIDIAN = (14, 15, 18)
ARCHITECTURAL = (24, 25, 29)
STONE = (41, 39, 36)
IVORY = (232, 225, 214)
SAND = (180, 170, 155)
LIMESTONE = (46, 43, 39)
CHAMPAGNE = (197, 165, 114)
BRONZE = (128, 103, 71)
CHARCOAL = (30, 29, 27)
SLATE = (66, 62, 57)
BORDER = (62, 56, 48)


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def load_font(size: int):
    for p in [
        "/System/Library/Fonts/SFNS.ttf",
        "/System/Library/Fonts/HelveticaNeue.ttc",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def make_studio_backdrop(size=800):
    img = Image.new("RGB", (size, size), OBSIDIAN)
    d = ImageDraw.Draw(img)
    # Dark obsidian architectural gradient + warm studio key-light halo behind product
    for y in range(size):
        t = y / size
        r = int(OBSIDIAN[0] * (1 - t * 0.45) + ARCHITECTURAL[0] * (t * 0.45))
        g = int(OBSIDIAN[1] * (1 - t * 0.45) + ARCHITECTURAL[1] * (t * 0.45))
        b = int(OBSIDIAN[2] * (1 - t * 0.45) + ARCHITECTURAL[2] * (t * 0.45))
        d.line([(0, y), (size, y)], fill=(r, g, b))
    # Subtle warm spotlight halo behind subject so dark hardware pops cleanly
    halo = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    hd.ellipse([120, 90, 680, 610], fill=(197, 165, 114, 34))
    hd.ellipse([210, 170, 590, 530], fill=(232, 225, 214, 24))
    halo = halo.filter(ImageFilter.GaussianBlur(64))
    img = Image.alpha_composite(img.convert("RGBA"), halo).convert("RGB")
    d = ImageDraw.Draw(img)
    # Dark honed stone horizon shelf
    d.rectangle([0, int(size * 0.72), size, size], fill=STONE)
    d.line([(0, int(size * 0.72)), (size, int(size * 0.72))], fill=BRONZE, width=2)
    return img


def add_contact_shadow(img, cx, cy, rx, ry, alpha=145):
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(6, 7, 9, alpha))
    sh = sh.filter(ImageFilter.GaussianBlur(20))
    return Image.alpha_composite(img.convert("RGBA"), sh).convert("RGB")


def draw_product_silhouette(d, kind, cx=400, cy=385):
    """Crisp, accurate architectural industrial-design product illustrations."""
    if kind == "mouse":
        # Ergonomic sculpted wireless mouse (Logitech MX / Razer)
        d.rounded_rectangle([cx - 95, cy - 155, cx + 95, cy + 165], radius=92, fill=CHARCOAL, outline=BRONZE, width=5)
        d.line([(cx, cy - 152), (cx, cy - 18)], fill=CHAMPAGNE, width=4)
        d.arc([cx - 88, cy - 42, cx + 88, cy + 32], start=195, end=345, fill=BRONZE, width=4)
        # Machined champagne scroll wheel
        d.rounded_rectangle([cx - 14, cy - 115, cx + 14, cy - 45], radius=12, fill=CHAMPAGNE, outline=IVORY, width=2)
        # Thumb wheel accent
        d.rounded_rectangle([cx - 102, cy - 28, cx - 86, cy + 32], radius=8, fill=CHAMPAGNE)

    elif kind == "tv":
        # Ultrathin 55-inch QLED Smart TV on brushed champagne pedestal
        d.rounded_rectangle([cx - 260, cy - 165, cx + 260, cy + 125], radius=10, fill=CHARCOAL, outline=CHAMPAGNE, width=6)
        d.rectangle([cx - 246, cy - 151, cx + 246, cy + 111], fill=(56, 52, 47))
        # Subtle warm architectural reflection diagonal on screen
        d.polygon([(cx - 246, cy - 151), (cx - 40, cy - 151), (cx - 160, cy + 111), (cx - 246, cy + 111)], fill=(68, 62, 55))
        d.rectangle([cx - 16, cy + 125, cx + 16, cy + 178], fill=BRONZE)
        d.rounded_rectangle([cx - 110, cy + 174, cx + 110, cy + 190], radius=6, fill=CHAMPAGNE, outline=BRONZE, width=3)

    elif kind == "camera":
        # Mirrorless Pro Camera with stepped telephoto lens
        d.rounded_rectangle([cx - 190, cy - 115, cx + 190, cy + 130], radius=22, fill=CHARCOAL, outline=BRONZE, width=5)
        # EVF pentaprism hump
        d.rounded_rectangle([cx - 72, cy - 160, cx + 72, cy - 105], radius=14, fill=CHARCOAL, outline=CHAMPAGNE, width=4)
        # Shutter dial & mode dial
        d.rounded_rectangle([cx + 100, cy - 140, cx + 155, cy - 115], radius=6, fill=CHAMPAGNE)
        d.rounded_rectangle([cx - 155, cy - 134, cx - 105, cy - 115], radius=5, fill=BRONZE)
        # Multi-element optical lens
        d.ellipse([cx - 112, cy - 92, cx + 112, cy + 132], fill=SLATE, outline=CHAMPAGNE, width=8)
        d.ellipse([cx - 82, cy - 62, cx + 82, cy + 102], fill=CHARCOAL, outline=BRONZE, width=5)
        d.ellipse([cx - 52, cy - 32, cx + 52, cy + 72], fill=(28, 26, 24), outline=CHAMPAGNE, width=3)
        d.ellipse([cx - 24, cy - 10, cx - 4, cy + 10], fill=(140, 126, 108))

    elif kind == "controller":
        # Ergonomic DualSense wireless controller
        d.rounded_rectangle([cx - 195, cy - 88, cx + 195, cy + 56], radius=65, fill=IVORY, outline=BRONZE, width=6)
        d.rounded_rectangle([cx - 210, cy - 35, cx - 105, cy + 148], radius=48, fill=IVORY, outline=BRONZE, width=6)
        d.rounded_rectangle([cx + 105, cy - 35, cx + 210, cy + 148], radius=48, fill=IVORY, outline=BRONZE, width=6)
        # Center touchpad + analog sticks
        d.rounded_rectangle([cx - 64, cy - 72, cx + 64, cy + 2], radius=10, fill=CHARCOAL, outline=CHAMPAGNE, width=3)
        d.ellipse([cx - 95, cy + 12, cx - 35, cy + 72], fill=CHARCOAL, outline=CHAMPAGNE, width=4)
        d.ellipse([cx + 35, cy + 12, cx + 95, cy + 72], fill=CHARCOAL, outline=CHAMPAGNE, width=4)
        # D-pad & action buttons
        d.rectangle([cx - 160, cy - 32, cx - 112, cy - 16], fill=CHARCOAL)
        d.rectangle([cx - 144, cy - 48, cx - 128, cy + 0], fill=CHARCOAL)
        for dx, dy in [(136, -42), (160, -24), (136, -6), (112, -24)]:
            d.ellipse([cx + dx - 10, cy + dy - 10, cx + dx + 10, cy + dy + 10], fill=CHAMPAGNE, outline=CHARCOAL, width=2)

    elif kind == "console":
        # Sculpted next-gen vertical console tower
        d.polygon([(cx - 98, cy - 190), (cx + 98, cy - 170), (cx + 88, cy + 185), (cx - 88, cy + 185)], fill=CHARCOAL)
        d.polygon([(cx - 115, cy - 198), (cx - 62, cy - 182), (cx - 66, cy + 185), (cx - 102, cy + 185)], fill=IVORY, outline=BORDER, width=4)
        d.polygon([(cx + 115, cy - 198), (cx + 62, cy - 182), (cx + 66, cy + 185), (cx + 102, cy + 185)], fill=IVORY, outline=BORDER, width=4)
        d.line([(cx - 62, cy - 175), (cx - 65, cy + 160)], fill=CHAMPAGNE, width=4)
        d.line([(cx + 62, cy - 175), (cx + 65, cy + 160)], fill=CHAMPAGNE, width=4)
        d.rounded_rectangle([cx - 125, cy + 178, cx + 125, cy + 196], radius=8, fill=CHARCOAL)

    elif kind == "espresso":
        # Brushed steel & champagne espresso machine
        d.rounded_rectangle([cx - 145, cy - 170, cx + 145, cy + 180], radius=16, fill=LIMESTONE, outline=BRONZE, width=5)
        d.rectangle([cx - 135, cy - 155, cx + 135, cy - 48], fill=CHAMPAGNE, outline=BRONZE, width=3)
        d.ellipse([cx - 34, cy - 132, cx + 34, cy - 64], fill=IVORY, outline=CHARCOAL, width=4)
        d.line([(cx, cy - 98), (cx + 18, cy - 114)], fill=BRONZE, width=4)
        # Group head & portafilter
        d.rectangle([cx - 48, cy - 48, cx + 48, cy + 4], fill=CHARCOAL)
        d.rounded_rectangle([cx + 42, cy - 28, cx + 175, cy - 10], radius=8, fill=BRONZE)
        # Espresso cup on drip tray
        d.rounded_rectangle([cx - 34, cy + 72, cx + 34, cy + 142], radius=12, fill=IVORY, outline=CHARCOAL, width=4)
        d.rectangle([cx - 138, cy + 144, cx + 138, cy + 174], fill=CHARCOAL)

    elif kind == "mixer":
        # Stand mixer with brushed bowl
        d.rounded_rectangle([cx - 145, cy + 138, cx + 145, cy + 182], radius=18, fill=BRONZE, outline=CHARCOAL, width=4)
        d.rounded_rectangle([cx + 42, cy - 138, cx + 135, cy + 150], radius=28, fill=CHAMPAGNE, outline=BRONZE, width=4)
        d.rounded_rectangle([cx - 145, cy - 155, cx + 138, cy - 42], radius=48, fill=CHAMPAGNE, outline=BRONZE, width=4)
        # Stainless mixing bowl
        d.chord([cx - 135, cy - 25, cx + 52, cy + 152], start=0, end=180, fill=IVORY, outline=CHARCOAL, width=5)
        d.rectangle([cx - 135, cy + 28, cx + 52, cy + 70], fill=IVORY, outline=CHARCOAL, width=5)
        d.line([(cx - 42, cy - 42), (cx - 42, cy + 52)], fill=CHARCOAL, width=6)

    elif kind == "airfryer":
        # Architectural matte air fryer
        d.rounded_rectangle([cx - 135, cy - 165, cx + 135, cy + 178], radius=42, fill=CHARCOAL, outline=BRONZE, width=5)
        d.rounded_rectangle([cx - 95, cy - 125, cx + 95, cy - 45], radius=14, fill=SLATE, outline=CHAMPAGNE, width=3)
        d.line([(cx - 130, cy + 20), (cx + 130, cy + 20)], fill=CHAMPAGNE, width=4)
        d.rounded_rectangle([cx - 22, cy + 48, cx + 22, cy + 145], radius=12, fill=CHAMPAGNE, outline=BRONZE, width=3)

    elif kind == "blender":
        # Compact studio portable blender
        d.rounded_rectangle([cx - 86, cy + 60, cx + 86, cy + 180], radius=24, fill=CHARCOAL, outline=CHAMPAGNE, width=4)
        d.ellipse([cx - 24, cy + 96, cx + 24, cy + 144], fill=CHAMPAGNE)
        d.polygon([(cx - 72, cy + 60), (cx - 88, cy - 145), (cx + 88, cy - 145), (cx + 72, cy + 60)], fill=(236, 232, 224), outline=BRONZE, width=5)
        d.rounded_rectangle([cx - 94, cy - 178, cx + 94, cy - 140], radius=14, fill=BRONZE)

    elif kind == "hoodie":
        # Minimalist architectural hoodie garment
        d.polygon([(cx - 115, cy - 135), (cx + 115, cy - 135), (cx + 215, cy + 45), (cx + 148, cy + 85), (cx + 110, cy - 18), (cx + 115, cy + 178), (cx - 115, cy + 178), (cx - 110, cy - 18), (cx - 148, cy + 85), (cx - 215, cy + 45)], fill=SLATE, outline=CHARCOAL, width=5)
        d.chord([cx - 76, cy - 195, cx + 76, cy - 82], start=180, end=360, fill=CHARCOAL, outline=BRONZE, width=4)
        d.rounded_rectangle([cx - 72, cy + 68, cx + 72, cy + 146], radius=14, fill=CHARCOAL, outline=CHAMPAGNE, width=3)

    elif kind == "sneaker":
        # Sculpted minimalist low-top sneaker
        d.rounded_rectangle([cx - 215, cy + 68, cx + 218, cy + 132], radius=26, fill=IVORY, outline=CHARCOAL, width=5)
        d.polygon([(cx - 200, cy + 68), (cx - 172, cy - 72), (cx - 58, cy - 72), (cx + 25, cy - 18), (cx + 195, cy + 14), (cx + 205, cy + 68)], fill=LIMESTONE, outline=CHARCOAL, width=5)
        # Signature champagne accent band
        d.polygon([(cx - 110, cy + 32), (cx + 85, cy + 8), (cx + 95, cy + 36), (cx - 105, cy + 56)], fill=CHAMPAGNE)
        for lx in [-35, -5, 25]:
            d.line([(cx + lx, cy - 36), (cx + lx + 18, cy - 6)], fill=BRONZE, width=5)

    elif kind == "shirt":
        # Tailored slim-fit dress shirt
        d.polygon([(cx - 95, cy - 160), (cx + 95, cy - 160), (cx + 205, cy + 35), (cx + 142, cy + 65), (cx + 102, cy - 28), (cx + 104, cy + 180), (cx - 104, cy + 180), (cx - 102, cy - 28), (cx - 142, cy + 65), (cx - 205, cy + 35)], fill=IVORY, outline=BRONZE, width=5)
        d.polygon([(cx - 64, cy - 160), (cx, cy - 95), (cx + 64, cy - 160)], fill=SAND, outline=BRONZE, width=4)
        d.line([(cx, cy - 95), (cx, cy + 178)], fill=BORDER, width=4)
        for by in [-50, 0, 50, 100]:
            d.ellipse([cx - 5, cy + by - 5, cx + 5, cy + by + 5], fill=BRONZE)

    elif kind == "handbag":
        # Luxury structured leather tote handbag
        d.arc([cx - 82, cy - 195, cx + 82, cy - 20], start=180, end=360, fill=BRONZE, width=16)
        d.polygon([(cx - 168, cy - 82), (cx + 168, cy - 82), (cx + 190, cy + 172), (cx - 190, cy + 172)], fill=BRONZE, outline=CHARCOAL, width=5)
        d.rectangle([cx - 170, cy - 20, cx + 170, cy - 8], fill=CHAMPAGNE)
        d.rounded_rectangle([cx - 28, cy - 36, cx + 28, cy + 12], radius=8, fill=CHAMPAGNE, outline=CHARCOAL, width=3)

    elif kind == "ereader":
        # Matte e-reader / tablet
        d.rounded_rectangle([cx - 125, cy - 175, cx + 125, cy + 175], radius=18, fill=CHARCOAL, outline=CHAMPAGNE, width=5)
        d.rectangle([cx - 102, cy - 145, cx + 102, cy + 122], fill=IVORY)
        for ly in range(-110, 95, 24):
            w = 155 if ly % 48 != 0 else 118
            d.line([(cx - 78, cy + ly), (cx - 78 + w, cy + ly)], fill=SLATE, width=5)

    elif kind == "book":
        # Hardcover collector novel
        d.rounded_rectangle([cx - 128, cy - 178, cx + 128, cy + 178], radius=12, fill=BRONZE, outline=CHARCOAL, width=5)
        d.rectangle([cx - 128, cy - 178, cx - 92, cy + 178], fill=CHARCOAL)
        d.rectangle([cx - 64, cy - 125, cx + 98, cy + 125], fill=IVORY, outline=CHAMPAGNE, width=4)
        d.line([(cx - 38, cy - 68), (cx + 72, cy - 68)], fill=CHARCOAL, width=7)
        d.line([(cx - 38, cy - 38), (cx + 50, cy - 38)], fill=BRONZE, width=5)
        d.ellipse([cx - 6, cy + 18, cx + 44, cy + 68], outline=CHAMPAGNE, width=4)

    elif kind == "earbuds":
        # Wireless charging case + sculptural earbuds
        d.rounded_rectangle([cx - 130, cy - 70, cx + 130, cy + 145], radius=58, fill=IVORY, outline=BRONZE, width=6)
        d.line([(cx - 126, cy + 8), (cx + 126, cy + 8)], fill=CHAMPAGNE, width=5)
        d.ellipse([cx - 8, cy + 36, cx + 8, cy + 52], fill=CHAMPAGNE)
        # Two sculpted earbuds hovering cleanly above open case
        for sx in [-58, 58]:
            d.ellipse([cx + sx - 32, cy - 150, cx + sx + 32, cy - 92], fill=CHARCOAL, outline=CHAMPAGNE, width=4)
            d.rounded_rectangle([cx + sx - 10, cy - 105, cx + sx + 10, cy - 38], radius=8, fill=CHAMPAGNE)

    elif kind == "charger":
        # Minimalist circular Qi wireless charging pad
        d.ellipse([cx - 165, cy - 55, cx + 165, cy + 125], fill=CHARCOAL, outline=CHAMPAGNE, width=8)
        d.ellipse([cx - 145, cy - 42, cx + 145, cy + 98], fill=SLATE, outline=BRONZE, width=3)
        d.ellipse([cx - 48, cy - 2, cx + 48, cy + 56], outline=CHAMPAGNE, width=5)

    elif kind == "projector":
        # Architectural mini cinema projector
        d.rounded_rectangle([cx - 165, cy - 82, cx + 165, cy + 115], radius=24, fill=LIMESTONE, outline=BRONZE, width=5)
        d.ellipse([cx - 125, cy - 52, cx - 5, cy + 68], fill=CHARCOAL, outline=CHAMPAGNE, width=8)
        d.ellipse([cx - 95, cy - 22, cx - 35, cy + 38], fill=(32, 30, 28), outline=CHAMPAGNE, width=3)
        for gy in range(-45, 70, 18):
            d.line([(cx + 35, cy + gy), (cx + 135, cy + gy)], fill=BRONZE, width=5)

    elif kind == "lamp":
        # Sculpted champagne architectural desk lamp
        d.ellipse([cx - 110, cy + 132, cx + 110, cy + 182], fill=BRONZE, outline=CHARCOAL, width=4)
        d.line([(cx - 25, cy + 148), (cx - 70, cy - 105)], fill=CHARCOAL, width=14)
        d.line([(cx - 70, cy - 105), (cx + 68, cy - 142)], fill=CHARCOAL, width=12)
        d.polygon([(cx + 10, cy - 158), (cx + 150, cy - 105), (cx + 120, cy - 42), (cx - 5, cy - 85)], fill=CHAMPAGNE, outline=BRONZE, width=4)
        # Soft warm light cone
        d.polygon([(cx + 12, cy - 75), (cx + 116, cy - 44), (cx + 165, cy + 110), (cx - 45, cy + 110)], fill=SAND)

    elif kind == "saltlamp":
        # Sculpted warm mineral glow crystal lamp on wood base
        d.rounded_rectangle([cx - 92, cy + 130, cx + 92, cy + 178], radius=14, fill=CHARCOAL)
        d.polygon([(cx - 76, cy + 130), (cx - 98, cy - 20), (cx - 42, cy - 148), (cx + 35, cy - 165), (cx + 95, cy - 35), (cx + 76, cy + 130)], fill=CHAMPAGNE, outline=BRONZE, width=5)
        d.polygon([(cx - 35, cy + 95), (cx - 52, cy - 22), (cx - 8, cy - 105), (cx + 42, cy - 18), (cx + 32, cy + 95)], fill=(214, 186, 148))

    elif kind == "pillow":
        # Plush sculpted ergonomic memory-foam pillow
        d.rounded_rectangle([cx - 210, cy - 95, cx + 210, cy + 115], radius=78, fill=IVORY, outline=BORDER, width=6)
        d.arc([cx - 180, cy - 68, cx + 180, cy + 88], start=195, end=345, fill=LIMESTONE, width=6)
        d.arc([cx - 165, cy - 40, cx + 165, cy + 80], start=15, end=165, fill=SAND, width=5)

    elif kind == "helmet":
        # Aerodynamic road cycling helmet
        d.chord([cx - 195, cy - 125, cx + 205, cy + 165], start=180, end=360, fill=CHARCOAL, outline=CHAMPAGNE, width=6)
        d.rectangle([cx - 195, cy + 12, cx + 205, cy + 44], fill=CHAMPAGNE)
        for vx in [-115, -30, 55]:
            d.rounded_rectangle([cx + vx, cy - 62, cx + vx + 52, cy - 16], radius=14, fill=IVORY)
        d.line([(cx - 75, cy + 44), (cx - 20, cy + 145), (cx + 35, cy + 44)], fill=BRONZE, width=6)

    elif kind == "yogamat":
        # Rolled architectural studio yoga mat with strap
        d.rounded_rectangle([cx - 190, cy - 68, cx + 190, cy + 95], radius=68, fill=CHAMPAGNE, outline=BRONZE, width=5)
        d.ellipse([cx - 192, cy - 68, cx - 86, cy + 95], fill=SAND, outline=BRONZE, width=5)
        d.ellipse([cx - 162, cy - 36, cx - 116, cy + 62], outline=BRONZE, width=4)
        d.rectangle([cx - 12, cy - 68, cx + 28, cy + 95], fill=CHARCOAL)

    elif kind == "socks":
        # Pair of minimalist performance athletic socks
        for off_x, col in [(-68, IVORY), (52, SAND)]:
            d.rounded_rectangle([cx + off_x - 42, cy - 155, cx + off_x + 42, cy + 68], radius=24, fill=col, outline=CHARCOAL, width=5)
            d.rounded_rectangle([cx + off_x - 42, cy + 28, cx + off_x + 115, cy + 120], radius=42, fill=col, outline=CHARCOAL, width=5)
            d.line([(cx + off_x - 38, cy - 118), (cx + off_x + 38, cy - 118)], fill=CHAMPAGNE, width=8)
            d.line([(cx + off_x - 38, cy - 96), (cx + off_x + 38, cy - 96)], fill=BRONZE, width=5)


def classify_product(title: str):
    t = title.lower()
    if any(k in t for k in ["headphone", "wh-1000"]): return ("poster", "headphones")
    if any(k in t for k in ["iphone", "galaxy", "oneplus", "phone"]): return ("poster", "smartphone")
    if any(k in t for k in ["macbook", "laptop", "xps", "pavilion"]): return ("poster", "laptop")
    if any(k in t for k in ["watch", "smartwatch"]): return ("poster", "smartwatch")
    if any(k in t for k in ["echo", "speaker", "jbl"]): return ("poster", "speaker")
    if "mouse" in t or "deathadder" in t: return ("draw", "mouse")
    if "tv" in t or "qled" in t: return ("draw", "tv")
    if "camera" in t or "eos" in t: return ("draw", "camera")
    if "controller" in t or "dualsense" in t: return ("draw", "controller")
    if "playstation" in t or "console" in t: return ("draw", "console")
    if "espresso" in t: return ("draw", "espresso")
    if "mixer" in t: return ("draw", "mixer")
    if "air fryer" in t: return ("draw", "airfryer")
    if "blender" in t: return ("draw", "blender")
    if "hoodie" in t: return ("draw", "hoodie")
    if "nike" in t or "air force" in t: return ("draw", "sneaker")
    if "shirt" in t: return ("draw", "shirt")
    if "handbag" in t: return ("draw", "handbag")
    if "kindle" in t: return ("draw", "ereader")
    if "novel" in t or "book" in t: return ("draw", "book")
    if "earbud" in t: return ("draw", "earbuds")
    if "charging" in t: return ("draw", "charger")
    if "projector" in t: return ("draw", "projector")
    if "salt lamp" in t: return ("draw", "saltlamp")
    if "lamp" in t: return ("draw", "lamp")
    if "pillow" in t: return ("draw", "pillow")
    if "helmet" in t: return ("draw", "helmet")
    if "yoga" in t: return ("draw", "yogamat")
    if "sock" in t: return ("draw", "socks")
    return ("draw", "charger")


# Read titles directly from server/data/products.js
products_js = (REPO / "server/data/products.js").read_text(encoding="utf-8")
titles = re.findall(r"title:\s*['\"]([^'\"]+)['\"]", products_js)
print(f"Found {len(titles)} product titles in server/data/products.js")

f_tag = load_font(18)

for title in titles:
    slug = slugify(title)
    mode, kind = classify_product(title)
    canvas = make_studio_backdrop(800)
    canvas = add_contact_shadow(canvas, 400, 588, 185, 28, alpha=68)

    if mode == "poster" and (POSTER_DIR / f"{kind}.png").exists():
        poster = Image.open(POSTER_DIR / f"{kind}.png").convert("RGBA")
        # Fit crisply into 540x540 studio hero zone
        poster.thumbnail((540, 540), Image.Resampling.LANCZOS)
        px = (800 - poster.width) // 2
        py = (660 - poster.height) // 2
        rgba = canvas.convert("RGBA")
        rgba.alpha_composite(poster, (px, py))
        canvas = rgba.convert("RGB")
    else:
        draw = ImageDraw.Draw(canvas)
        draw_product_silhouette(draw, kind, 400, 380)

    # Subtle bottom-right studio mark ("NOVORA STUDIO ASSET")
    d = ImageDraw.Draw(canvas)
    d.text((34, 748), "NOVORA STUDIO · ORIGINAL DEMO ASSET", fill=CHAMPAGNE, font=f_tag)

    canvas.save(OUT_DIR / f"{slug}.png", optimize=True)

print(f"Generated {len(titles)} studio catalog images in {OUT_DIR}")
