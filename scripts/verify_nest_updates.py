import os
import json
import time
from playwright.sync_api import sync_playwright

OUT_DIR = "/Users/nikhiltanwar/.gemini/antigravity/brain/1ee314a0-3429-4e3b-b303-3f7aeea9d7c6/nest-upgrade"
os.makedirs(OUT_DIR, exist_ok=True)
BASE_URL = "http://localhost:5005"


def run():
    results = {
        "console_errors": [],
        "page_errors": [],
        "checks": {},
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
        context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
        page = context.new_page()

        page.on("console", lambda m: results["console_errors"].append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda err: results["page_errors"].append(str(err)))

        # 1. Opening 3D NEST Hero + Smooth Scroll FPS Test
        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_timeout(1600)
        hero_title = page.title()
        results["checks"]["page_title"] = hero_title
        page.screenshot(path=os.path.join(OUT_DIR, "01_nest_opening_3d.png"))

        # Measure real RAF FPS while scrolling smoothly from 0 -> full runway
        scroll_metrics = page.evaluate(
            """() => new Promise((resolve) => {
                const runway = document.querySelector('.nv-scroll-runway');
                const maxY = runway ? Math.max(1, runway.offsetHeight - window.innerHeight) : 1000;
                const frames = [];
                let start = performance.now();
                let last = start;
                function step(now) {
                    const dt = now - last;
                    if (dt > 0 && frames.length < 200) frames.push(dt);
                    last = now;
                    const t = Math.min(1, (now - start) / 950);
                    const eased = t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
                    window.scrollTo(0, eased * maxY);
                    if (t < 1) {
                        requestAnimationFrame(step);
                    } else {
                        const avgDt = frames.reduce((a, b) => a + b, 0) / Math.max(1, frames.length);
                        const worstDt = Math.max(...frames);
                        resolve({
                            frameCount: frames.length,
                            avgFps: Number((1000 / Math.max(1, avgDt)).toFixed(1)),
                            worstFrameMs: Number(worstDt.toFixed(1)),
                            scrollY: window.scrollY,
                            maxY
                        });
                    }
                }
                requestAnimationFrame(step);
            })"""
        )
        results["checks"]["scroll_metrics"] = scroll_metrics
        page.wait_for_timeout(900)
        page.screenshot(path=os.path.join(OUT_DIR, "02_nest_category_archive.png"))

        # Verify halftone right label says NEST (not NOVORA)
        halftone_right = page.locator(".nv-halftone-bg.is-right").inner_text().strip()
        results["checks"]["halftone_right"] = halftone_right

        # 2. Open Electronics Category -> Verify Prev/Next/Inspect buttons removed -> Double-click off-center item!
        page.evaluate("window.__NOVORA_ARCHIVE__.openCategoryByName('Electronics')")
        page.wait_for_timeout(1200)
        page.screenshot(path=os.path.join(OUT_DIR, "03_nest_electronics_shelf.png"))

        cap_buttons = page.locator(".nv-prod-caption-bar button").count()
        cap_text = page.locator(".nv-prod-caption-bar").inner_text()
        results["checks"]["product_caption_button_count"] = cap_buttons
        results["checks"]["product_caption_text"] = cap_text

        # Find an OFF-CENTER visible spine (index 2: Apple Watch Series 10) and physically double-click it!
        off_center_box = page.evaluate(
            """() => {
                const cards = Array.from(document.querySelectorAll('.nv-prod-card-3d'));
                const target = cards[2] || cards[1];
                if (!target) return null;
                const spine = target.querySelector('.nv-prod-spine') || target;
                const r = spine.getBoundingClientRect();
                return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, id: target.dataset.productId, count: cards.length };
            }"""
        )
        results["checks"]["off_center_target"] = off_center_box
        assert off_center_box is not None, "Expected Electronics product cards"
        page.mouse.dblclick(off_center_box["x"], off_center_box["y"], delay=70)
        page.wait_for_timeout(1500)

        inspect_visible = page.locator(".nv-inspect-layer").is_visible()
        inspect_title = page.locator(".nv-inspect-title").inner_text().strip() if inspect_visible else ""
        results["checks"]["double_click_opened"] = inspect_visible
        results["checks"]["double_click_opened_title"] = inspect_title
        page.screenshot(path=os.path.join(OUT_DIR, "04_nest_doubleclick_opened.png"))

        # 3. Redesigned Login Page
        page.goto(f"{BASE_URL}/login", wait_until="networkidle")
        page.wait_for_timeout(500)
        login_text = page.locator("body").inner_text()
        results["checks"]["login_has_novora"] = "NOVORA" in login_text.upper()
        results["checks"]["login_has_obsidian"] = "OBSIDIAN" in login_text.upper()
        results["checks"]["login_has_nest"] = "NEST" in login_text
        page.screenshot(path=os.path.join(OUT_DIR, "05_nest_login_page.png"))

        # 4. Redesigned Register Page
        page.goto(f"{BASE_URL}/register", wait_until="networkidle")
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT_DIR, "06_nest_register_page.png"))

        # 5. Redesigned Products Catalog + Add 3 real items to Cart
        page.goto(f"{BASE_URL}/products", wait_until="networkidle")
        page.wait_for_timeout(700)
        page.screenshot(path=os.path.join(OUT_DIR, "08_nest_products_catalog.png"))

        add_btns = page.locator("button:has-text('Add to Bag')")
        btn_count = add_btns.count()
        results["checks"]["catalog_add_buttons"] = btn_count
        for i in range(min(3, btn_count)):
            add_btns.nth(i).click()
            page.wait_for_timeout(180)

        # 6. Redesigned Cart Page (with 3 real items)
        page.goto(f"{BASE_URL}/cart", wait_until="networkidle")
        page.wait_for_timeout(600)
        cart_text = page.locator("body").inner_text()
        results["checks"]["cart_has_novora"] = "NOVORA" in cart_text.upper()
        results["checks"]["cart_has_nest"] = "NEST" in cart_text
        page.screenshot(path=os.path.join(OUT_DIR, "07_nest_cart_page.png"))

        # 7. Exact OnePlus 13 PDP URL from Screenshot 3 -> Verify Working 3D + Live 3D Blueprint!
        page.goto(f"{BASE_URL}/product/6b28200b19f46361d0db3b14", wait_until="networkidle")
        page.wait_for_timeout(1800)
        pdp_text = page.locator("body").inner_text()
        pdp_canvas_count = page.locator("canvas").count()
        results["checks"]["pdp_webgl_error_present"] = "WebGL preview is unavailable" in pdp_text
        results["checks"]["pdp_canvas_count"] = pdp_canvas_count
        page.screenshot(path=os.path.join(OUT_DIR, "09_nest_pdp_3d_working.png"))

        # Click Live 3D Blueprint tab on /product/:id
        page.locator("button[role='tab']:has-text('Live 3D Blueprint')").click()
        page.wait_for_timeout(1200)
        page.screenshot(path=os.path.join(OUT_DIR, "10_nest_pdp_live_blueprint.png"))

        # 8. Admin Login Page
        page.goto(f"{BASE_URL}/admin/login", wait_until="networkidle")
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT_DIR, "11_nest_admin_login.png"))

        browser.close()

    with open(os.path.join(OUT_DIR, "verify_report.json"), "w") as f:
        json.dump(results, f, indent=2)
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    run()
