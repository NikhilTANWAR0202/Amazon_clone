"""
Composite Blender RGBA studio renders onto NOVORA warm paper (#ECE8E0) with subtle
soft studio contact shadows and save crisp WebP views (front, rear, side, perspective).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

REPO = Path(__file__).resolve().parent.parent
ASSETS_ROOT = REPO / "assets/products"
PAPER_RGB = (236, 232, 224)


def composite_on_paper(src_png: Path, dst_webp: Path):
    rgba = Image.open(src_png).convert("RGBA")
    w, h = rgba.size
    bg = Image.new("RGBA", (w, h), PAPER_RGB + (255,))

    # Subtle radial warm studio vignette + soft contact shadow beneath non-transparent bbox
    bbox = rgba.getbbox()
    if bbox:
        x0, y0, x1, y1 = bbox
        cx = (x0 + x1) * 0.5
        bw = max(60, (x1 - x0) * 0.72)
        bh = max(18, bw * 0.17)
        cy = min(h - 24, y1 - bh * 0.15)
        shad = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shad)
        sd.ellipse([cx - bw * 0.5, cy - bh * 0.5, cx + bw * 0.5, cy + bh * 0.5], fill=(28, 26, 22, 34))
        shad = shad.filter(ImageFilter.GaussianBlur(radius=18))
        bg = Image.alpha_composite(bg, shad)

    comp = Image.alpha_composite(bg, rgba).convert("RGB")
    comp.save(dst_webp, "WEBP", quality=92, method=5)


def main():
    count = 0
    for pdir in sorted(ASSETS_ROOT.iterdir()):
        rdir = pdir / "renders"
        if not rdir.is_dir():
            continue
        mapping = [
            ("front_raw.png", "front.webp", True),
            ("rear_raw.png", "rear.webp", True),
            ("side_raw.png", "side.webp", True),
            ("perspective_transparent.png", "perspective.webp", False),
        ]
        for src_name, dst_name, cleanup in mapping:
            src = rdir / src_name
            if src.exists():
                composite_on_paper(src, rdir / dst_name)
                count += 1
                if cleanup:
                    src.unlink(missing_ok=True)
    print(f"Composited {count} warm-paper WebP studio renders across assets/products/.")


if __name__ == "__main__":
    main()
