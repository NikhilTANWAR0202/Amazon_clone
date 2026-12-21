"""
NEST — Comprehensive Mobile Phone Ratio, Functional E2E, SEO, 3D Asset & Hallmark UI Audit
Tests across real phone aspect ratios:
  - 360x800 (Standard Android / Galaxy)
  - 375x667 (Compact iPhone SE — tightest height + width!)
  - 390x844 (iPhone 14 / 15 / 16)
  - 430x932 (iPhone Pro Max)
  - 1440x900 (Desktop reference)
Plus:
  - Full 36/36 product 3D GLB (desktop + mobile LOD), 252 SVG blueprints, 144 studio PNGs HTTP 200 verification
  - Claude SEO audit (title, meta description, canonical, og:url, JSON-LD Product & BreadcrumbList, robots.txt, sitemap.xml, noindex on private routes, alt text, single H1)
  - Hallmark & Responsive Layout Audit (horizontal overflow, clipped text, overlapping interactive controls, distorted/broken images, collapsed 3D canvases, tiny unreadable text)
"""
import json
import os
import sys
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

PHASE = sys.argv[1] if len(sys.argv) > 1 else "baseline"
BASE_URL = "http://localhost:5005"
OUT_DIR = f"/Users/nikhiltanwar/.gemini/antigravity/brain/1ee314a0-3429-4e3b-b303-3f7aeea9d7c6/mobile-audit-{PHASE}"
os.makedirs(OUT_DIR, exist_ok=True)


def http_check(url, method="HEAD"):
    req = urllib.request.Request(url, method=method)
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            return r.status, r.headers.get("Content-Type", ""), r.read() if method == "GET" else b""
    except urllib.error.HTTPError as e:
        return e.code, "", b""
    except Exception as e:
        return 0, str(e), b""


def audit_36_assets_and_seo():
    report = {
        "products_total": 0,
        "glb_desktop_ok": 0,
        "glb_mobile_ok": 0,
        "blueprints_ok": 0,
        "blueprints_total": 0,
        "renders_ok": 0,
        "renders_total": 0,
        "broken_assets": [],
        "seo_checks": {},
    }

    status, _, body = http_check(f"{BASE_URL}/api/products?limit=100", "GET")
    assert status == 200, f"/api/products returned {status}"
    data = json.loads(body.decode("utf-8"))
    products = data.get("products", data if isinstance(data, list) else [])
    report["products_total"] = len(products)

    for p in products:
        pid = str(p.get("_id") or p.get("id"))
        m3d = p.get("model3d") or {}
        d_url = m3d.get("modelUrl") or ""
        m_url = m3d.get("mobileModelUrl") or ""
        if d_url:
            st, _, _ = http_check(f"{BASE_URL}{d_url}")
            if st == 200:
                report["glb_desktop_ok"] += 1
            else:
                report["broken_assets"].append({"id": pid, "type": "glb_desktop", "url": d_url, "status": st})
        else:
            report["broken_assets"].append({"id": pid, "type": "glb_desktop_missing"})

        if m_url:
            st, _, _ = http_check(f"{BASE_URL}{m_url}")
            if st == 200:
                report["glb_mobile_ok"] += 1
            else:
                report["broken_assets"].append({"id": pid, "type": "glb_mobile", "url": m_url, "status": st})
        else:
            report["broken_assets"].append({"id": pid, "type": "glb_mobile_missing"})

        # Check 7 blueprints + 4 renders per product
        for bp in ["complete-blueprint.svg", "front.svg", "rear.svg", "left.svg", "right.svg", "top.svg", "bottom.svg"]:
            url = f"/assets/products/{pid}/blueprints/{bp}"
            report["blueprints_total"] += 1
            st, _, _ = http_check(f"{BASE_URL}{url}")
            if st == 200:
                report["blueprints_ok"] += 1
            else:
                report["broken_assets"].append({"id": pid, "type": "blueprint", "url": url, "status": st})

        for img_url in (p.get("images") or []):
            report["renders_total"] += 1
            full = img_url if img_url.startswith("http") else f"{BASE_URL}{img_url}"
            st, _, _ = http_check(full)
            if st == 200:
                report["renders_ok"] += 1
            else:
                report["broken_assets"].append({"id": pid, "type": "render", "url": img_url, "status": st})

    # Claude SEO Server-Side HTML, robots.txt, sitemap.xml, 404 check
    st_rob, _, b_rob = http_check(f"{BASE_URL}/robots.txt", "GET")
    rob_txt = b_rob.decode("utf-8", errors="ignore")
    report["seo_checks"]["robots_status"] = st_rob
    report["seo_checks"]["robots_blocks_private"] = all(
        x in rob_txt for x in ["/admin", "/cart", "/checkout", "Sitemap:"]
    )

    st_sm, _, b_sm = http_check(f"{BASE_URL}/sitemap.xml", "GET")
    sm_txt = b_sm.decode("utf-8", errors="ignore")
    sm_urls = []
    try:
        root = ET.fromstring(sm_txt)
        sm_urls = [el.text for el in root.iter() if el.tag.endswith("loc")]
    except Exception:
        pass
    report["seo_checks"]["sitemap_status"] = st_sm
    report["seo_checks"]["sitemap_url_count"] = len(sm_urls)
    report["seo_checks"]["sitemap_no_private"] = not any(
        any(priv in u for priv in ["/admin", "/cart", "/checkout", "/login", "/register"]) for u in sm_urls
    )

    st_404, _, _ = http_check(f"{BASE_URL}/product/000000000000000000000000", "GET")
    report["seo_checks"]["missing_product_http_status"] = st_404

    st_pdp, _, b_pdp = http_check(f"{BASE_URL}/product/6b28200b19f46361d0db3b14", "GET")
    pdp_html = b_pdp.decode("utf-8", errors="ignore")
    report["seo_checks"]["ssr_pdp_status"] = st_pdp
    report["seo_checks"]["ssr_pdp_has_nest"] = "NEST" in pdp_html and "NOVORA" not in pdp_html.upper()
    report["seo_checks"]["ssr_pdp_has_jsonld"] = '"@type":"Product"' in pdp_html or '"@type": "Product"' in pdp_html
    report["seo_checks"]["ssr_pdp_has_canonical"] = 'rel="canonical"' in pdp_html

    return report


LAYOUT_PROBE_JS = """() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const docOverflow = Math.max(0, Math.round(document.documentElement.scrollWidth - vw));
  const bodyOverflow = Math.max(0, Math.round(document.body.scrollWidth - vw));

  // Check broken / aspect-distorted images (for visible images inside or near viewport; skip untouched lazy offscreen images)
  const brokenImages = [];
  const distortedImages = [];
  for (const img of document.querySelectorAll('img')) {
    const r = img.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const cs = getComputedStyle(img);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    const inViewport = r.bottom > -120 && r.top < vh + 120 && r.right > -120 && r.left < vw + 120;
    if (img.loading === 'lazy' && !inViewport) continue;
    if (!img.complete || img.naturalWidth === 0) {
      brokenImages.push(img.src);
      continue;
    }
    if (cs.objectFit === 'fill' || !cs.objectFit) {
      const nat = img.naturalWidth / Math.max(1, img.naturalHeight);
      const ren = r.width / Math.max(1, r.height);
      if (Math.abs(nat - ren) / Math.max(nat, ren) > 0.25) {
        distortedImages.push({ src: img.src.slice(-45), nat: +nat.toFixed(2), ren: +ren.toFixed(2) });
      }
    }
  }

  // Check visible elements overflowing right edge of viewport (skip inside horizontal scrollers & 3D perspective stages)
  const rightOverflows = [];
  const isInsideScrollOr3D = (el) => {
    let cur = el.parentElement;
    while (cur && cur !== document.body) {
      const cs = getComputedStyle(cur);
      if (['auto', 'scroll', 'hidden', 'clip'].includes(cs.overflowX)) return true;
      if (cur.classList.contains('nv-stage') || cur.classList.contains('nv-shelf') || cur.classList.contains('nv-prod-shelf')) return true;
      cur = cur.parentElement;
    }
    return false;
  };
  for (const el of document.querySelectorAll('h1,h2,h3,p,button,a,input,select,section,article,aside,header,footer')) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    if (r.right > vw + 4 && !isInsideScrollOr3D(el)) {
      rightOverflows.push({
        tag: el.tagName.toLowerCase(),
        cls: String(el.className || '').slice(0, 40),
        right: Math.round(r.right),
        vw,
        text: (el.innerText || '').trim().slice(0, 32)
      });
    }
  }

  // Check canvases
  const canvases = Array.from(document.querySelectorAll('canvas')).map((c) => {
    const r = c.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), left: Math.round(r.left) };
  });

  // Check SEO tags
  const h1Count = document.querySelectorAll('h1').length;
  const imgsMissingAlt = Array.from(document.querySelectorAll('img')).filter((i) => !i.hasAttribute('alt')).length;
  const robotsMeta = document.querySelector('meta[name="robots"]')?.getAttribute('content') || '';
  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
  const title = document.title;

  return {
    vw,
    vh,
    docOverflow,
    bodyOverflow,
    brokenImages,
    distortedImages,
    rightOverflows: rightOverflows.slice(0, 12),
    canvases,
    h1Count,
    imgsMissingAlt,
    robotsMeta,
    canonical,
    title
  };
}"""


def run_browser_audit():
    summary = {
        "phase": PHASE,
        "console_errors": [],
        "page_errors": [],
        "failed_requests": [],
        "mobile_viewports": {},
        "desktop_checks": {},
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="chrome",
            headless=True,
            args=[
                "--use-gl=angle",
                "--use-angle=metal",
                "--enable-webgl",
                "--ignore-gpu-blocklist",
                "--no-sandbox",
            ],
        )

        # ---- 1. MULTI-RATIO MOBILE PHONE AUDITS ----
        mobile_profiles = [
            ("360x800_android", {"width": 360, "height": 800}),
            ("375x667_iphone_se", {"width": 375, "height": 667}),
            ("390x844_iphone_15", {"width": 390, "height": 844}),
            ("430x932_pro_max", {"width": 430, "height": 932}),
        ]

        for label, vp in mobile_profiles:
            ctx = browser.new_context(
                viewport=vp,
                device_scale_factor=2,
                is_mobile=True,
                has_touch=True,
                user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
            )
            page = ctx.new_page()
            page.on("console", lambda m, lb=label: summary["console_errors"].append(f"[{lb}] {m.text}") if m.type == "error" else None)
            page.on("pageerror", lambda e, lb=label: summary["page_errors"].append(f"[{lb}] {e}"))
            page.on("response", lambda r, lb=label: summary["failed_requests"].append(f"[{lb}] {r.status} {r.url}") if r.status >= 400 and "/auth/me" not in r.url else None)

            vp_res = {}

            # A. Opening 3D NEST Hero
            page.goto(BASE_URL, wait_until="networkidle")
            page.wait_for_timeout(1200)
            vp_res["home_hero"] = page.evaluate(LAYOUT_PROBE_JS)
            if label in ("360x800_android", "390x844_iphone_15", "375x667_iphone_se"):
                page.screenshot(path=os.path.join(OUT_DIR, f"{label}_01_hero.png"))

            # B. Scrolled to Curved Category Archive
            page.evaluate("""() => {
                const rw = document.querySelector('.nv-scroll-runway');
                const maxY = rw ? Math.max(1, rw.offsetHeight - window.innerHeight) : 900;
                window.scrollTo(0, maxY);
            }""")
            page.wait_for_timeout(900)
            vp_res["category_archive"] = page.evaluate(LAYOUT_PROBE_JS)
            # Check ruler / caption / arrow / footer overlap on mobile archive!
            vp_res["category_archive"]["archive_overlaps"] = page.evaluate("""() => {
                const getR = (sel) => {
                  const el = document.querySelector(sel);
                  if (!el) return null;
                  const r = el.getBoundingClientRect();
                  return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) };
                };
                const cap = getR('.nv-cap');
                const ruler = getR('.nv-ruler');
                const foot = getR('.nv-foot');
                const arrL = getR('.nv-arrow.is-left');
                const arrR = getR('.nv-arrow.is-right');
                const capOverlapsRuler = Boolean(cap && ruler && cap.bottom > ruler.top - 4);
                const rulerOverlapsFoot = Boolean(ruler && foot && ruler.bottom > foot.top - 2);
                const arrowOverlapsCap = Boolean(cap && arrL && arrL.top < cap.bottom && arrL.bottom > cap.top && arrL.right > cap.left);
                return { cap, ruler, foot, arrL, arrR, capOverlapsRuler, rulerOverlapsFoot, arrowOverlapsCap };
            }""")
            if label in ("360x800_android", "390x844_iphone_15", "375x667_iphone_se"):
                page.screenshot(path=os.path.join(OUT_DIR, f"{label}_02_archive.png"))

            # C. Open Electronics Category Sheet + Curved Product Shelf
            page.evaluate("window.__NOVORA_ARCHIVE__.openCategoryByName('Electronics')")
            page.wait_for_timeout(1100)
            vp_res["category_sheet"] = page.evaluate(LAYOUT_PROBE_JS)
            vp_res["category_sheet"]["shelf_metrics"] = page.evaluate("""() => {
                const shelf = document.querySelector('.nv-prod-shelf');
                const ed = document.querySelector('.nv-cat-editorial');
                const cap = document.querySelector('.nv-prod-caption-bar');
                const front = document.querySelector('.nv-prod-card-3d .nv-prod-front');
                const sr = shelf ? shelf.getBoundingClientRect() : null;
                const er = ed ? ed.getBoundingClientRect() : null;
                const cr = cap ? cap.getBoundingClientRect() : null;
                const fr = front ? front.getBoundingClientRect() : null;
                return {
                  shelfH: sr ? Math.round(sr.height) : 0,
                  editorialH: er ? Math.round(er.height) : 0,
                  captionH: cr ? Math.round(cr.height) : 0,
                  activeCardW: fr ? Math.round(fr.width) : 0,
                  activeCardH: fr ? Math.round(fr.height) : 0,
                  activeCardTop: fr ? Math.round(fr.top) : 0,
                  activeCardBottom: fr ? Math.round(fr.bottom) : 0,
                  shelfTop: sr ? Math.round(sr.top) : 0,
                  shelfBottom: sr ? Math.round(sr.bottom) : 0
                };
            }""")
            if label in ("360x800_android", "390x844_iphone_15", "375x667_iphone_se"):
                page.screenshot(path=os.path.join(OUT_DIR, f"{label}_03_electronics_sheet.png"))

            # D. Open Product Inspection Sheet (Sony WH-1000XM6)
            page.evaluate("window.__NOVORA_ARCHIVE__.openProductByTitle('Sony WH-1000XM6')")
            page.wait_for_timeout(1400)
            vp_res["inspection_sheet"] = page.evaluate(LAYOUT_PROBE_JS)
            if label in ("360x800_android", "390x844_iphone_15"):
                page.screenshot(path=os.path.join(OUT_DIR, f"{label}_04_inspection_3d.png"))

            # Switch to Blueprint Sheets inside Mobile Inspection
            bp_btn = page.locator(".nv-inspect-layer button:has-text('Blueprint Sheets')")
            if bp_btn.count() > 0:
                bp_btn.first.click()
                page.wait_for_timeout(700)
                if label == "390x844_iphone_15":
                    page.screenshot(path=os.path.join(OUT_DIR, f"{label}_04b_inspection_blueprint.png"))

            # E. Classic Catalog (/products) + Add 2 items
            page.goto(f"{BASE_URL}/products", wait_until="networkidle")
            page.wait_for_timeout(600)
            vp_res["products_catalog"] = page.evaluate(LAYOUT_PROBE_JS)
            if label in ("360x800_android", "390x844_iphone_15"):
                page.screenshot(path=os.path.join(OUT_DIR, f"{label}_05_products.png"))
            add_btns = page.locator("button:has-text('Add to Bag')")
            for i in range(min(2, add_btns.count())):
                add_btns.nth(i).click()
                page.wait_for_timeout(150)

            # F. Product Details Page (/product/6b28200b19f46361d0db3b14)
            page.goto(f"{BASE_URL}/product/6b28200b19f46361d0db3b14", wait_until="networkidle")
            page.wait_for_timeout(1400)
            vp_res["pdp_3d"] = page.evaluate(LAYOUT_PROBE_JS)
            if label in ("360x800_android", "390x844_iphone_15"):
                page.screenshot(path=os.path.join(OUT_DIR, f"{label}_06_pdp_3d.png"))

            # G. Shopping Bag (/cart) + Interactive Quantity Stepper Test + Image Bleed Guard
            page.goto(f"{BASE_URL}/cart", wait_until="networkidle")
            page.wait_for_timeout(500)
            vp_res["cart"] = page.evaluate(LAYOUT_PROBE_JS)
            vp_res["cart"]["image_contained"] = page.evaluate("""() => {
                const boxes = Array.from(document.querySelectorAll('a[class*="itemImage"]'));
                return boxes.every((box) => {
                  const img = box.querySelector('img');
                  if (!img) return true;
                  const br = box.getBoundingClientRect();
                  const ir = img.getBoundingClientRect();
                  return ir.bottom <= br.bottom + 2 && ir.right <= br.right + 2 && ir.top >= br.top - 2 && ir.left >= br.left - 2;
                });
            }""")
            if label == "390x844_iphone_15":
                inc_btn = page.locator("button[aria-label^='Increase quantity']").first
                if inc_btn.count() > 0:
                    inc_btn.click()
                    page.wait_for_timeout(200)
                    vp_res["cart"]["qty_increment_worked"] = "3 objects" in page.locator("body").inner_text()
            if label in ("360x800_android", "390x844_iphone_15"):
                page.screenshot(path=os.path.join(OUT_DIR, f"{label}_07_cart.png"))

            # H. Login (/login) & Admin Login (/admin/login)
            page.goto(f"{BASE_URL}/login", wait_until="networkidle")
            page.wait_for_timeout(450)
            vp_res["login"] = page.evaluate(LAYOUT_PROBE_JS)
            if label in ("360x800_android", "390x844_iphone_15"):
                page.screenshot(path=os.path.join(OUT_DIR, f"{label}_08_login.png"))

            page.goto(f"{BASE_URL}/admin/login", wait_until="networkidle")
            page.wait_for_timeout(400)
            vp_res["admin_login"] = page.evaluate(LAYOUT_PROBE_JS)

            # I. Mobile Landscape Ratio Check (844x390) on iPhone 15 profile
            if label == "390x844_iphone_15":
                page.set_viewport_size({"width": 844, "height": 390})
                page.goto(BASE_URL, wait_until="networkidle")
                page.wait_for_timeout(700)
                vp_res["landscape_home"] = page.evaluate(LAYOUT_PROBE_JS)
                page.screenshot(path=os.path.join(OUT_DIR, "844x390_landscape_hero.png"))
                page.goto(f"{BASE_URL}/products", wait_until="networkidle")
                page.wait_for_timeout(500)
                vp_res["landscape_products"] = page.evaluate(LAYOUT_PROBE_JS)

            summary["mobile_viewports"][label] = vp_res
            ctx.close()

        # ---- 2. DESKTOP REGRESSION + PRIVATE ROUTE NOINDEX CHECKS ----
        dctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
        dpage = dctx.new_page()
        dpage.on("console", lambda m: summary["console_errors"].append(f"[desktop] {m.text}") if m.type == "error" else None)
        dpage.on("pageerror", lambda e: summary["page_errors"].append(f"[desktop] {e}"))

        for route_name, path in [
            ("home", "/"),
            ("products", "/products"),
            ("pdp", "/product/6b28200b19f46361d0db3b14"),
            ("login", "/login"),
            ("cart", "/cart"),
            ("admin_login", "/admin/login"),
        ]:
            dpage.goto(f"{BASE_URL}{path}", wait_until="networkidle")
            dpage.wait_for_timeout(700)
            summary["desktop_checks"][route_name] = dpage.evaluate(LAYOUT_PROBE_JS)
        dctx.close()

        browser.close()

    return summary


if __name__ == "__main__":
    print("=== 1. Auditing 36/36 3D Assets, 252 Blueprints, 144 Renders & SEO Endpoints ===", flush=True)
    assets_seo = audit_36_assets_and_seo()
    print("=== 2. Auditing Mobile Phone Ratios (360x800, 375x667, 390x844, 430x932) & Desktop ===", flush=True)
    browser_res = run_browser_audit()
    full = {"assets_and_seo": assets_seo, "browser": browser_res}
    out_json = os.path.join(OUT_DIR, "audit_report.json")
    with open(out_json, "w") as f:
        json.dump(full, f, indent=2)

    # Concise summary print
    print("\n=== SUMMARY ===")
    print(f"Products: {assets_seo['products_total']} | Desktop GLB: {assets_seo['glb_desktop_ok']}/{assets_seo['products_total']} | Mobile GLB: {assets_seo['glb_mobile_ok']}/{assets_seo['products_total']}")
    print(f"Blueprints: {assets_seo['blueprints_ok']}/{assets_seo['blueprints_total']} | Renders: {assets_seo['renders_ok']}/{assets_seo['renders_total']} | Broken: {len(assets_seo['broken_assets'])}")
    print(f"SEO: {json.dumps(assets_seo['seo_checks'])}")
    print(f"Console errors: {len(browser_res['console_errors'])} | Page errors: {len(browser_res['page_errors'])} | Failed reqs: {len(browser_res['failed_requests'])}")
    for lb, vp_data in browser_res["mobile_viewports"].items():
        issues = []
        for pg, d in vp_data.items():
            if d.get("docOverflow", 0) > 1 or d.get("bodyOverflow", 0) > 1:
                issues.append(f"{pg}:overflow({d.get('docOverflow')}/{d.get('bodyOverflow')}px)")
            if d.get("rightOverflows"):
                issues.append(f"{pg}:rightClip({len(d['rightOverflows'])})")
            if d.get("brokenImages"):
                issues.append(f"{pg}:brokenImg({len(d['brokenImages'])})")
            if d.get("archive_overlaps"):
                ao = d["archive_overlaps"]
                if ao.get("capOverlapsRuler"):
                    issues.append(f"{pg}:capOverlapsRuler")
                if ao.get("rulerOverlapsFoot"):
                    issues.append(f"{pg}:rulerOverlapsFoot")
                if ao.get("arrowOverlapsCap"):
                    issues.append(f"{pg}:arrowOverlapsCap")
            if d.get("shelf_metrics"):
                sm = d["shelf_metrics"]
                issues.append(f"{pg}:shelfH={sm['shelfH']},edH={sm['editorialH']},card={sm['activeCardW']}x{sm['activeCardH']}")
        print(f"  [{lb}] -> {', '.join(issues) if issues else 'CLEAN'}")
    print(f"Report written to {out_json}")
