"""
Master Blender 5.2.4 LTS 36-Product Factory Runner
Run via:
  /opt/homebrew/bin/blender --background --python scripts/build_all_36_products.py
Optional filter:
  BUILD_CATEGORY=Fashion /opt/homebrew/bin/blender --background --python scripts/build_all_36_products.py
"""
import json
import os
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
REPO = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

from product_catalog_specs import PRODUCTS_36
from blender_builders import BUILDERS
from blender_builders.common import export_product_assets, reset_scene

ASSETS_ROOT = REPO / "assets/products"
MANIFEST_PATH = ASSETS_ROOT / "library_manifest.json"


def main():
    cat_filter = os.environ.get("BUILD_CATEGORY", "").strip().lower()
    slug_env = os.environ.get("BUILD_SLUGS", os.environ.get("BUILD_SLUG", "")).strip().lower()
    only_slugs = {s.strip() for s in slug_env.split(",") if s.strip()} if slug_env else set()

    existing_manifest = {}
    if MANIFEST_PATH.exists():
        try:
            for item in json.loads(MANIFEST_PATH.read_text()):
                existing_manifest[item["productId"]] = item
        except Exception:
            pass

    targets = [
        p for p in PRODUCTS_36
        if (not cat_filter or p["category"].lower() == cat_filter)
        and (not only_slugs or p["slug"].lower() in only_slugs)
    ]
    print(f"\n=== NOVORA BLENDER 5.2 FACTORY: BUILDING {len(targets)} / {len(PRODUCTS_36)} UNIQUE 3D PRODUCTS ===", flush=True)

    for idx, prod in enumerate(targets, 1):
        builder_name = prod["builder"]
        if builder_name not in BUILDERS:
            raise KeyError(f"Missing builder {builder_name} for {prod['title']}")
        reset_scene()
        BUILDERS[builder_name](prod)
        pdir = ASSETS_ROOT / prod["id"]
        meta = export_product_assets(prod, pdir)
        existing_manifest[prod["id"]] = meta
        print(
            f"[{idx:02d}/{len(targets):02d}] OK {prod['category']:<11} | {prod['title']:<38} | "
            f"high={meta['trianglesHigh']:>5} tris ({meta['bytesHigh']/1024:>5.1f}KB) | "
            f"opt={meta['bytesOptimized']/1024:>5.1f}KB | mob={meta['bytesMobile']/1024:>5.1f}KB | "
            f"bbox={meta['compiledBboxMm']}",
            flush=True,
        )

    ordered = [existing_manifest[p["id"]] for p in PRODUCTS_36 if p["id"] in existing_manifest]
    MANIFEST_PATH.write_text(json.dumps(ordered, indent=2) + "\n")
    print(f"\nDONE! Saved library manifest with {len(ordered)}/36 products to {MANIFEST_PATH}", flush=True)


if __name__ == "__main__":
    main()
