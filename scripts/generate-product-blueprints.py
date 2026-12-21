"""
Generate Technical Product Blueprint Sheets & Research Packages
for NOVORA — Curved 3D Product Archive.

Outputs for each priority product (exact MongoDB _id):
  assets/product-research/<product-id>/
    sources.json
    specifications.json
    blueprint-front.svg
    blueprint-side.svg
    blueprint-top.svg
    reference-sheet.webp
    modeling-notes.md
And copies orthographic SVGs to:
  client/public/blueprints/<slug>/blueprint-{front,side,top}.svg
so the interactive web Blueprint View loads them natively.

Visual identity strictly locked to Leon Vasari paper-and-cobalt tokens:
  --paper: #ECE8E0, --sheet: #F3F0EA, --ink: #141414, --muted: #6D6A63, --cobalt: #1F3FB0
"""
import json
import math
import shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

REPO = Path("/Users/nikhiltanwar/.gemini/antigravity/scratch/amazon-clone-3d-upgrade")
RESEARCH_ROOT = REPO / "assets/product-research"
PUBLIC_BP_ROOT = REPO / "client/public/blueprints"

PAPER = "#ECE8E0"
SHEET = "#F3F0EA"
INK = "#141414"
MUTED = "#6D6A63"
COBALT = "#1F3FB0"
COBALT_SOFT = "rgba(31,63,176,0.16)"
COBALT_GRID = "rgba(31,63,176,0.11)"

RGB_PAPER = (236, 232, 224)
RGB_SHEET = (243, 240, 234)
RGB_INK = (20, 20, 20)
RGB_MUTED = (109, 106, 99)
RGB_COBALT = (31, 63, 176)
RGB_COBALT_LIGHT = (182, 193, 226)
RGB_GRID = (218, 214, 207)


def svg_header(title, subtitle, view_name, model_code, dims_note):
    v_up = view_name.replace("&amp;", "&").upper().replace("&", "&amp;")
    t_up = title.replace("&amp;", "&").upper().replace("&", "&amp;")
    s_esc = subtitle.replace("&amp;", "&").replace("&", "&amp;")
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 680" width="960" height="680" role="img" aria-label="{t_up} — {v_up} Technical Blueprint">
  <defs>
    <pattern id="gridMinor" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="{COBALT_GRID}" stroke-width="0.6"/>
    </pattern>
    <pattern id="gridMajor" width="100" height="100" patternUnits="userSpaceOnUse">
      <rect width="100" height="100" fill="url(#gridMinor)"/>
      <path d="M 100 0 L 0 0 0 100" fill="none" stroke="{COBALT_SOFT}" stroke-width="1"/>
    </pattern>
    <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 2 L 8 5 L 0 8 z" fill="{COBALT}"/>
    </marker>
    <style>
      .t-title {{ font: 700 20px "Inter Tight", system-ui, sans-serif; fill: {COBALT}; letter-spacing: -0.01em; }}
      .t-sub {{ font: 600 10px "Inter Tight", system-ui, sans-serif; fill: {MUTED}; letter-spacing: 0.14em; text-transform: uppercase; }}
      .t-dim {{ font: 600 11px ui-monospace, Menlo, monospace; fill: {COBALT}; }}
      .t-lbl {{ font: 600 10px "Inter Tight", system-ui, sans-serif; fill: {INK}; letter-spacing: 0.08em; text-transform: uppercase; }}
      .t-note {{ font: 500 9.5px ui-monospace, Menlo, monospace; fill: {MUTED}; }}
      .stroke-main {{ fill: none; stroke: {COBALT}; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; }}
      .stroke-sec {{ fill: none; stroke: {COBALT}; stroke-width: 1.25; stroke-linecap: round; stroke-linejoin: round; }}
      .stroke-dash {{ fill: none; stroke: {COBALT}; stroke-width: 1; stroke-dasharray: 5 4; opacity: 0.72; }}
      .stroke-dim {{ fill: none; stroke: {COBALT}; stroke-width: 1; opacity: 0.88; }}
      .fill-tint {{ fill: rgba(31,63,176,0.055); stroke: {COBALT}; stroke-width: 2.1; stroke-linejoin: round; }}
      .fill-tint2 {{ fill: rgba(31,63,176,0.10); stroke: {COBALT}; stroke-width: 1.3; stroke-linejoin: round; }}
    </style>
  </defs>
  <rect width="960" height="680" fill="{SHEET}"/>
  <rect x="28" y="28" width="904" height="624" fill="url(#gridMajor)" stroke="{COBALT}" stroke-width="1.4"/>
  <line x1="28" y1="84" x2="932" y2="84" stroke="{COBALT}" stroke-width="1.1"/>
  <line x1="28" y1="604" x2="932" y2="604" stroke="{COBALT}" stroke-width="1.1"/>
  <!-- Header block -->
  <text x="46" y="54" class="t-title">NOVORA TECHNICAL ARCHIVE — {t_up}</text>
  <text x="46" y="72" class="t-sub">{s_esc} · {v_up}</text>
  <text x="914" y="54" text-anchor="end" class="t-dim">REF: {model_code}</text>
  <text x="914" y="72" text-anchor="end" class="t-note">UNIT: MM (1:1m GLB)</text>
  <!-- Center axis hairlines -->
  <line x1="480" y1="100" x2="480" y2="588" stroke="{COBALT}" stroke-width="0.7" stroke-dasharray="8 6" opacity="0.32"/>
  <line x1="60" y1="344" x2="900" y2="344" stroke="{COBALT}" stroke-width="0.7" stroke-dasharray="8 6" opacity="0.32"/>
"""


def svg_footer(disclaimer_line):
    return f"""  <!-- Footer title block -->
  <text x="46" y="625" class="t-note">{disclaimer_line}</text>
  <text x="46" y="641" class="t-note">PROJECTION: THIRD-ANGLE ORTHOGRAPHIC · KHRONOS 3D COMMERCE PBR / REAL-WORLD METER SCALE</text>
  <text x="914" y="633" text-anchor="end" class="t-dim">NOVORA PRODUCT ARCHIVE</text>
</svg>
"""


def dim_h(x1, x2, y, label, ext_y=None):
    parts = []
    if ext_y is not None:
        parts.append(f'<line x1="{x1}" y1="{ext_y}" x2="{x1}" y2="{y}" class="stroke-dim" opacity="0.45"/>')
        parts.append(f'<line x1="{x2}" y1="{ext_y}" x2="{x2}" y2="{y}" class="stroke-dim" opacity="0.45"/>')
    parts.append(f'<line x1="{x1}" y1="{y}" x2="{x2}" y2="{y}" class="stroke-dim" marker-start="url(#arrow)" marker-end="url(#arrow)"/>')
    mx = (x1 + x2) / 2
    parts.append(f'<rect x="{mx - len(label)*3.7 - 6:.1f}" y="{y - 10}" width="{len(label)*7.4 + 12:.1f}" height="18" fill="{SHEET}"/>')
    parts.append(f'<text x="{mx:.1f}" y="{y + 3}" text-anchor="middle" class="t-dim">{label}</text>')
    return "\n  ".join(parts)


def dim_v(x, y1, y2, label, ext_x=None):
    parts = []
    if ext_x is not None:
        parts.append(f'<line x1="{ext_x}" y1="{y1}" x2="{x}" y2="{y1}" class="stroke-dim" opacity="0.45"/>')
        parts.append(f'<line x1="{ext_x}" y1="{y2}" x2="{x}" y2="{y2}" class="stroke-dim" opacity="0.45"/>')
    parts.append(f'<line x1="{x}" y1="{y1}" x2="{x}" y2="{y2}" class="stroke-dim" marker-start="url(#arrow)" marker-end="url(#arrow)"/>')
    my = (y1 + y2) / 2
    parts.append(f'<g transform="translate({x - 10}, {my:.1f}) rotate(-90)">')
    parts.append(f'<rect x="{-len(label)*3.7 - 6:.1f}" y="-11" width="{len(label)*7.4 + 12:.1f}" height="18" fill="{SHEET}"/>')
    parts.append(f'<text x="0" y="2" text-anchor="middle" class="t-dim">{label}</text></g>')
    return "\n  ".join(parts)


def callout(x0, y0, x1, y1, text, align="start"):
    tx = x1 + (8 if align == "start" else -8)
    return (
        f'<circle cx="{x0}" cy="{y0}" r="3" fill="{COBALT}"/>'
        f'<polyline points="{x0},{y0} {x1},{y1}" class="stroke-dim"/>'
        f'<line x1="{x1}" y1="{y1}" x2="{x1 + (24 if align == "start" else -24)}" y2="{y1}" class="stroke-dim"/>'
        f'<text x="{tx + (20 if align == "start" else -20)}" y="{y1 + 3.5}" text-anchor="{align}" class="t-lbl">{text}</text>'
    )


# ------------------------------------------------------------------------------
# 1. SONY WH-1000XM6 WIRELESS HEADPHONES
# ------------------------------------------------------------------------------
def build_headphones_svgs():
    # Front orthographic view (scaled ~2.0 px per mm; total ~176mm W x 202mm H est.)
    front = svg_header(
        "Sony WH-1000XM6",
        "Over-Ear Wireless Noise Cancelling Headphones · 254g Verified",
        "Front Orthographic Elevation",
        "SONY-WH1000XM6",
        "Weight 254g verified; outer dims est."
    ) + f"""
  <!-- Wider padded headband arch -->
  <path d="M 304 300 C 304 166, 382 142, 480 142 C 578 142, 656 166, 656 300" class="stroke-main" stroke-width="2.4"/>
  <path d="M 332 300 C 332 192, 396 172, 480 172 C 564 172, 628 192, 628 300" class="stroke-main"/>
  <path d="M 326 286 C 326 184, 392 162, 480 162 C 568 162, 634 184, 634 286" class="stroke-dash"/>
  <!-- Soft leather headband crown cushion seam -->
  <path d="M 358 206 C 402 178, 558 178, 602 206" class="stroke-sec"/>

  <!-- Telescoping sliders & inward-foldable WH-1000XM6 hinge knuckles -->
  <rect x="299" y="294" width="38" height="22" rx="4" class="fill-tint2"/>
  <rect x="623" y="294" width="38" height="22" rx="4" class="fill-tint2"/>
  <circle cx="318" cy="326" r="10" class="fill-tint2"/>
  <circle cx="642" cy="326" r="10" class="fill-tint2"/>
  <line x1="306" y1="326" x2="330" y2="326" class="stroke-sec"/>
  <line x1="630" y1="326" x2="654" y2="326" class="stroke-sec"/>

  <!-- Swivel yoke stems -->
  <path d="M 312 336 L 304 390 L 322 390 L 326 336 Z" class="fill-tint"/>
  <path d="M 648 336 L 656 390 L 638 390 L 634 336 Z" class="fill-tint"/>

  <!-- Left & Right Contoured Oval Earcup Shells (front elevation = depth profile) -->
  <rect x="288" y="366" width="52" height="176" rx="22" class="fill-tint"/>
  <rect x="620" y="366" width="52" height="176" rx="22" class="fill-tint"/>
  <!-- Outer chamfered acoustic housing line -->
  <line x1="312" y1="376" x2="312" y2="532" class="stroke-dash"/>
  <line x1="648" y1="376" x2="648" y2="532" class="stroke-dash"/>

  <!-- Plush Memory-Foam Ear Cushions (inward facing) -->
  <rect x="336" y="370" width="44" height="168" rx="19" class="fill-tint2"/>
  <rect x="580" y="370" width="44" height="168" rx="19" class="fill-tint2"/>
  <line x1="358" y1="382" x2="358" y2="526" class="stroke-dash"/>
  <line x1="602" y1="382" x2="602" y2="526" class="stroke-dash"/>

  <!-- Bottom ports: Left 3.5mm jack + Right USB-C -->
  <circle cx="310" cy="542" r="4" class="stroke-sec"/>
  <rect x="640" y="538" width="12" height="6" rx="2" class="stroke-sec"/>

  <!-- Dimension lines -->
  {dim_h(288, 672, 114, "~176 mm OVERALL WIDTH (EST.)", 280)}
  {dim_v(212, 142, 542, "~202 mm HEIGHT (EST.)", 290)}
  {dim_h(288, 380, 574, "~44 mm CUP+PAD (EST.)", 542)}
  {dim_v(738, 366, 542, "~96 mm EAR CUP H (EST.)", 672)}

  <!-- Callouts -->
  {callout(480, 152, 668, 146, "PADDED HEADBAND CROWN", "start")}
  {callout(642, 326, 704, 290, "FOLDING HINGE (VERIFIED)", "start")}
  {callout(654, 424, 712, 404, "RIGHT: TOUCH + USB-C", "start")}
  {callout(308, 434, 224, 412, "LEFT: POWER &amp; NC", "end")}
  {callout(310, 542, 234, 536, "3.5 MM JACK (VERIFIED)", "end")}
  {callout(646, 542, 712, 542, "USB-C PD (VERIFIED)", "start")}
""" + svg_footer("ORIGINAL MODELING SHEET — SONY VERIFIED (254g, 30mm DRIVER, FOLD HINGE, 3.5mm + USB-C); OUTER MM EST.")

    # Side orthographic view (showing oval earcup 96x78mm, tactile buttons, beamforming mic mesh, angled headband)
    side = svg_header(
        "Sony WH-1000XM6",
        "Left Earcup Profile · Controls, Ports &amp; 12-Mic Beamforming Ports",
        "Left-Side Orthographic Elevation",
        "SONY-WH1000XM6",
        "Side profile &amp; control layout"
    ) + f"""
  <!-- Headband side profile -->
  <rect x="444" y="142" width="72" height="162" rx="18" class="fill-tint"/>
  <rect x="454" y="150" width="52" height="136" rx="12" class="stroke-dash"/>
  <!-- Foldable hinge knuckle & swivel collar -->
  <rect x="456" y="294" width="48" height="28" rx="6" class="fill-tint2"/>
  <circle cx="480" cy="322" r="11" class="fill-tint2"/>
  <path d="M 468 332 L 456 382 L 504 382 L 492 332 Z" class="fill-tint"/>

  <!-- Oval Earcup Shell (~96mm H x 78mm W est.) -->
  <ellipse cx="480" cy="454" rx="78" ry="96" class="fill-tint"/>
  <ellipse cx="480" cy="454" rx="62" ry="78" class="stroke-sec"/>
  <!-- Recessed acoustic contour -->
  <ellipse cx="480" cy="454" rx="44" ry="58" class="stroke-dash"/>

  <!-- External beamforming mic apertures (front/top/rear mesh ports) -->
  <rect x="470" y="372" width="20" height="5" rx="2.5" class="fill-tint2"/>
  <rect x="414" y="446" width="6" height="16" rx="3" class="fill-tint2"/>
  <rect x="540" y="446" width="6" height="16" rx="3" class="fill-tint2"/>

  <!-- Tactile Left-Cup Controls: Circular Power button (recessed) + Elongated NC/AMB button -->
  <circle cx="534" cy="494" r="7" class="fill-tint2"/>
  <rect x="514" y="514" width="18" height="7" rx="3.5" class="fill-tint2"/>
  <!-- 3.5 mm stereo jack bottom rear -->
  <circle cx="492" cy="542" r="5" class="fill-tint2"/>

  {dim_h(402, 558, 578, "~78 mm EARCUP DEPTH (EST.)", 460)}
  {dim_v(320, 358, 550, "~96 mm EARCUP HEIGHT (EST.)", 404)}
  {dim_h(444, 516, 114, "~34 mm HEADBAND WIDTH (EST.)", 150)}

  {callout(480, 322, 624, 290, "MULTI-AXIS SWIVEL &amp; FOLD JOINT", "start")}
  {callout(480, 374, 624, 356, "BEAMFORMING MIC APERTURE (12-MIC SYSTEM)", "start")}
  {callout(534, 494, 634, 480, "RECESSED POWER / BT BUTTON (TACTILE)", "start")}
  {callout(523, 518, 634, 520, "NC / AMBIENT MODE BUTTON", "start")}
  {callout(492, 542, 634, 562, "3.5 MM ANALOG AUDIO JACK (LEFT)", "start")}
  {callout(416, 454, 270, 454, "MATTE SOFT-TOUCH ACOUSTIC SHELL", "end")}
""" + svg_footer("ORIGINAL MODELING REFERENCE SHEET — CONTROLS &amp; PORTS MATCH SONY WH-1000XM6 DOCUMENTATION; SHELL MM ESTIMATED.")

    # Top orthographic view
    top = svg_header(
        "Sony WH-1000XM6",
        "Top Crown Plan View · Headband Geometry &amp; Earcup Swivel Envelope",
        "Top Plan Orthographic View",
        "SONY-WH1000XM6",
        "Top plan view"
    ) + f"""
  <!-- Headband crown top strip -->
  <rect x="304" y="308" width="352" height="72" rx="34" class="fill-tint"/>
  <rect x="348" y="318" width="264" height="52" rx="22" class="stroke-dash"/>
  <!-- Swivel-flat earcup plan silhouettes -->
  <rect x="282" y="264" width="96" height="160" rx="30" class="fill-tint2"/>
  <rect x="582" y="264" width="96" height="160" rx="30" class="fill-tint2"/>
  <!-- Hinge fold axis indicators -->
  <line x1="330" y1="244" x2="330" y2="444" class="stroke-dash"/>
  <line x1="630" y1="244" x2="630" y2="444" class="stroke-dash"/>
  <!-- Fold motion arcs -->
  <path d="M 330 250 A 90 90 0 0 1 420 344" class="stroke-dim" stroke-dasharray="3 3" marker-end="url(#arrow)"/>
  <path d="M 630 250 A 90 90 0 0 0 540 344" class="stroke-dim" stroke-dasharray="3 3" marker-end="url(#arrow)"/>

  {dim_h(282, 678, 198, "~176 mm SPAN UN-CLAMPED (EST.)", 264)}
  {dim_v(222, 264, 424, "~82 mm EARCUP SPAN (EST.)", 282)}

  {callout(480, 344, 480, 492, "ASYMMETRIC CONTOURED HEADBAND CROWN", "start")}
  {callout(330, 250, 224, 214, "INWARD FOLDING ARC (COMPACT CASE)", "end")}
  {callout(630, 286, 738, 264, "90° SWIVEL-FLAT YOKE AXIS", "start")}
""" + svg_footer("ORIGINAL MODELING REFERENCE SHEET — TOP PLAN ENVELOPE BASED ON OFFICIAL SONY WH-1000XM6 PHOTOGRAPHY.")
    return front, side, top


# ------------------------------------------------------------------------------
# 2. APPLE IPHONE 16 PRO
# ------------------------------------------------------------------------------
def build_smartphone_svgs():
    # Verified Apple dimensions: 149.6 mm H x 71.5 mm W x 8.25 mm D, 199 g
    # Scale: 2.8 px/mm -> H = 418.9 px, W = 200.2 px, D = 23.1 px
    front = svg_header(
        "Apple iPhone 16 Pro",
        "Grade 5 Titanium · 6.3-Inch Super Retina XDR · 199g Verified",
        "Front &amp; Rear Orthographic Elevation",
        "APPLE-IPHONE16PRO",
        "149.6 × 71.5 × 8.25 mm (Apple Verified)"
    ) + f"""
  <!-- FRONT ELEVATION (left of center, cx=330) -->
  <rect x="230" y="135" width="200" height="419" rx="31" class="fill-tint"/>
  <rect x="238" y="143" width="184" height="403" rx="25" class="stroke-sec"/>
  <!-- Dynamic Island -->
  <rect x="303" y="158" width="54" height="15" rx="7.5" class="fill-tint2"/>
  <circle cx="347" cy="165.5" r="3.5" class="stroke-sec"/>
  <!-- Side buttons on Front view -->
  <rect x="226" y="212" width="4" height="22" rx="1.5" class="fill-tint2"/>
  <rect x="226" y="252" width="4" height="36" rx="1.5" class="fill-tint2"/>
  <rect x="226" y="298" width="4" height="36" rx="1.5" class="fill-tint2"/>
  <rect x="430" y="264" width="4" height="52" rx="1.5" class="fill-tint2"/>
  <!-- Flush Sapphire Camera Control (lower right) -->
  <rect x="430" y="390" width="3" height="38" rx="1.5" class="fill-tint2"/>
  <text x="330" y="576" text-anchor="middle" class="t-lbl">FRONT — 6.3&quot; OLED + DYNAMIC ISLAND</text>

  <!-- REAR ELEVATION (right of center, cx=630) -->
  <rect x="530" y="135" width="200" height="419" rx="31" class="fill-tint"/>
  <!-- Matte Textured Glass Back Inlay -->
  <rect x="536" y="141" width="188" height="407" rx="27" class="stroke-dash"/>
  <!-- Triple Camera Plateau (~35.5 x 36.8 mm est -> 99 x 103 px) -->
  <rect x="544" y="149" width="99" height="103" rx="22" class="fill-tint2"/>
  <!-- 3 Pro Lenses (48MP Fusion, 48MP Ultra Wide, 5x Telephoto) -->
  <circle cx="570" cy="175" r="20" class="fill-tint"/>
  <circle cx="570" cy="175" r="12" class="stroke-sec"/>
  <circle cx="570" cy="226" r="20" class="fill-tint"/>
  <circle cx="570" cy="226" r="12" class="stroke-sec"/>
  <circle cx="617" cy="200" r="20" class="fill-tint"/>
  <circle cx="617" cy="200" r="12" class="stroke-sec"/>
  <!-- True Tone Flash + LiDAR Scanner -->
  <circle cx="617" cy="166" r="7.5" class="stroke-sec"/>
  <circle cx="617" cy="234" r="7.5" class="fill-tint2"/>
  <!-- MagSafe Alignment Ring (dashed internal reference) -->
  <circle cx="630" cy="345" r="46" class="stroke-dash"/>
  <line x1="630" y1="398" x2="630" y2="424" class="stroke-dash"/>
  <text x="630" y="576" text-anchor="middle" class="t-lbl">REAR — PRO TRIPLE-LENS PLATEAU + LIDAR</text>

  <!-- Verified Dimensions -->
  {dim_h(230, 430, 108, "71.5 mm WIDTH (VERIFIED)", 135)}
  {dim_v(174, 135, 554, "149.6 mm HEIGHT (VERIFIED)", 230)}

  <!-- Callouts -->
  {callout(330, 165, 456, 165, "DYNAMIC ISLAND", "start")}
  {callout(226, 223, 128, 223, "ACTION BTN", "end")}
  {callout(432, 409, 466, 409, "CAMERA CTRL", "start")}
  {callout(617, 166, 756, 152, "TRUE TONE FLASH", "start")}
  {callout(617, 200, 756, 200, "5× TELEPHOTO (120mm)", "start")}
  {callout(617, 234, 756, 246, "LIDAR SCANNER", "start")}
""" + svg_footer("VERIFIED DIMENSIONS: APPLE TECHNICAL SPECS (149.6 × 71.5 × 8.25 mm, 199 g); PLATEAU &amp; CORNER RADII ESTIMATED.")

    side = svg_header(
        "Apple iPhone 16 Pro",
        "Right &amp; Left Titanium Rail Profiles · Camera Control &amp; Protrusion",
        "Side Rail Orthographic Profiles",
        "APPLE-IPHONE16PRO",
        "8.25 mm Body Depth Verified"
    ) + f"""
  <!-- RIGHT RAIL PROFILE (x=370, width=23.1px for 8.25mm) -->
  <rect x="368" y="135" width="24" height="419" rx="11" class="fill-tint"/>
  <!-- Camera plateau bump on rear (left side of profile) -->
  <rect x="355" y="149" width="13" height="103" rx="4" class="fill-tint2"/>
  <rect x="348" y="158" width="7" height="34" rx="2" class="fill-tint"/>
  <rect x="348" y="210" width="7" height="34" rx="2" class="fill-tint"/>
  <!-- Side Power button + Camera Control flush sapphire strip -->
  <rect x="376" y="264" width="8" height="52" rx="3" class="fill-tint2"/>
  <rect x="377" y="390" width="6" height="38" rx="3" class="fill-tint2"/>
  <!-- Antenna break bands -->
  <line x1="368" y1="184" x2="392" y2="184" class="stroke-sec"/>
  <line x1="368" y1="504" x2="392" y2="504" class="stroke-sec"/>
  <text x="380" y="576" text-anchor="middle" class="t-lbl">RIGHT TITANIUM RAIL</text>

  <!-- LEFT RAIL PROFILE (x=570) -->
  <rect x="568" y="135" width="24" height="419" rx="11" class="fill-tint"/>
  <rect x="576" y="212" width="8" height="22" rx="3" class="fill-tint2"/>
  <rect x="576" y="252" width="8" height="36" rx="3" class="fill-tint2"/>
  <rect x="576" y="298" width="8" height="36" rx="3" class="fill-tint2"/>
  <line x1="568" y1="184" x2="592" y2="184" class="stroke-sec"/>
  <line x1="568" y1="504" x2="592" y2="504" class="stroke-sec"/>
  <text x="580" y="576" text-anchor="middle" class="t-lbl">LEFT TITANIUM RAIL</text>

  {dim_h(368, 392, 108, "8.25 mm (VERIFIED)", 135)}
  {dim_h(348, 392, 594, "~12.6 mm W/ LENS (EST.)", 554)}
  {dim_v(268, 135, 554, "149.6 mm HEIGHT (VERIFIED)", 368)}

  {callout(352, 180, 210, 180, "TRIPLE-LENS PROTRUSION", "end")}
  {callout(384, 290, 444, 290, "SIDE POWER BUTTON", "start")}
  {callout(383, 409, 444, 409, "SAPPHIRE CAMERA CONTROL (VERIFIED)", "start")}
  {callout(584, 223, 668, 223, "ACTION BUTTON (VERIFIED)", "start")}
  {callout(584, 270, 668, 270, "VOLUME UP / DOWN", "start")}
""" + svg_footer("VERIFIED BODY THICKNESS: 8.25 mm (APPLE); CAMERA LENS PROTRUSION ~4.35 mm ESTIMATED FROM OFFICIAL SIDE PHOTOGRAPHS.")

    top = svg_header(
        "Apple iPhone 16 Pro",
        "Bottom Port Elevation &amp; Top Contoured Rail Profile",
        "Bottom &amp; Top Orthographic Views",
        "APPLE-IPHONE16PRO",
        "USB-C (USB 3) + Acoustic Grilles"
    ) + f"""
  <!-- BOTTOM RAIL (enlarged 4x -> 286px W x 33px D) -->
  <rect x="337" y="220" width="286" height="36" rx="16" class="fill-tint"/>
  <!-- Centered USB-C port -->
  <rect x="462" y="231" width="36" height="14" rx="7" class="fill-tint2"/>
  <rect x="469" y="236.5" width="22" height="3" rx="1.5" class="stroke-sec"/>
  <!-- Pentalobe screws -->
  <circle cx="446" cy="238" r="2.2" class="stroke-sec"/>
  <circle cx="514" cy="238" r="2.2" class="stroke-sec"/>
  <!-- Speaker & mic acoustic grilles -->
  {"".join(f'<circle cx="{380 + i*11}" cy="238" r="2.6" class="fill-tint2"/>' for i in range(4))}
  {"".join(f'<circle cx="{536 + i*11}" cy="238" r="2.6" class="fill-tint2"/>' for i in range(5))}
  <text x="480" y="282" text-anchor="middle" class="t-lbl">BOTTOM EDGE — USB-C (10Gb/s) &amp; ACOUSTIC PERFORATIONS</text>

  <!-- TOP RAIL (enlarged 4x) -->
  <rect x="337" y="388" width="286" height="36" rx="16" class="fill-tint"/>
  <!-- Camera bump visible behind top rail -->
  <rect x="364" y="370" width="142" height="18" rx="4" class="fill-tint2"/>
  <rect x="378" y="362" width="42" height="8" rx="2" class="fill-tint"/>
  <rect x="448" y="362" width="42" height="8" rx="2" class="fill-tint"/>
  <text x="480" y="452" text-anchor="middle" class="t-lbl">TOP EDGE — GRADE 5 TITANIUM CONTOURED CHAMFER</text>

  {dim_h(337, 623, 178, "71.5 mm WIDTH (VERIFIED)", 220)}
  {dim_v(286, 220, 256, "8.25 mm", 337)}

  {callout(480, 238, 668, 200, "USB-C CONNECTOR (USB 3, VERIFIED)", "start")}
  {callout(558, 238, 668, 254, "BOTTOM STEREO SPEAKER GRILLE", "start")}
  {callout(420, 368, 668, 360, "REAR TRIPLE-CAMERA PLATEAU", "start")}
""" + svg_footer("ORIGINAL MODELING REFERENCE SHEET — BOTTOM/TOP ENLARGED 4:1 FOR PORT CLARITY; OVERALL 71.5 × 8.25 mm APPLE VERIFIED.")
    return front, side, top


# ------------------------------------------------------------------------------
# 3. APPLE MACBOOK AIR 13-INCH (M4)
# ------------------------------------------------------------------------------
def build_laptop_svgs():
    # Verified Apple dimensions: 304.1 mm W x 215.0 mm D x 11.3 mm H (closed), 1.24 kg
    # Scale for Top/Front: 1.85 px/mm -> W = 562.6 px, D = 397.8 px, H_closed = 20.9 px
    front = svg_header(
        "Apple MacBook Air 13-inch (M4)",
        "13.6-Inch Liquid Retina · 12MP Center Stage Notch · 1.24 kg Verified",
        "Front Open &amp; Closed Elevations",
        "APPLE-MBA13-M4",
        "304.1 × 215.0 × 11.3 mm (Apple Verified)"
    ) + f"""
  <!-- OPEN FRONT ELEVATION (Display lid + base slab) -->
  <!-- Display enclosure (562 x 362 px scaled slightly to fit comfortably) -->
  <rect x="210" y="132" width="540" height="346" rx="14" class="fill-tint"/>
  <rect x="220" y="142" width="520" height="322" rx="6" class="stroke-sec"/>
  <!-- 12MP Center Stage Top Camera Notch -->
  <path d="M 442 142 L 442 156 Q 442 162 448 162 L 512 162 Q 518 162 518 156 L 518 142 Z" class="fill-tint2"/>
  <circle cx="480" cy="152" r="3" class="stroke-sec"/>
  <!-- Subtle horizontal display guide -->
  <line x1="220" y1="454" x2="740" y2="454" class="stroke-dash"/>
  <!-- Base aluminum slab below hinge -->
  <rect x="210" y="478" width="540" height="19" rx="5" class="fill-tint2"/>
  <!-- Front thumb opening scoop -->
  <path d="M 444 478 Q 480 487 516 478" class="stroke-main"/>
  <!-- Rubber low-profile feet -->
  <rect x="242" y="497" width="26" height="4" rx="2" class="fill-tint2"/>
  <rect x="692" y="497" width="26" height="4" rx="2" class="fill-tint2"/>

  <!-- CLOSED PROFILE COMPARISON STRIP -->
  <rect x="210" y="536" width="540" height="20" rx="6" class="fill-tint"/>
  <line x1="210" y1="544" x2="750" y2="544" class="stroke-sec"/>
  <text x="480" y="576" text-anchor="middle" class="t-lbl">CLOSED UNIFORM FLAT PROFILE — 11.3 MM HEIGHT (VERIFIED)</text>

  {dim_h(210, 750, 108, "304.1 mm WIDTH (VERIFIED)", 132)}
  {dim_v(164, 536, 556, "11.3 mm", 210)}
  {dim_v(796, 132, 478, "~212 mm LID H (EST.)", 750)}

  {callout(480, 152, 696, 114, "12MP CENTER STAGE NOTCH (VERIFIED)", "start")}
  {callout(480, 483, 686, 514, "CNC THUMB OPENING SCOOP", "start")}
""" + svg_footer("VERIFIED DIMENSIONS: APPLE MACBOOK AIR 13-INCH M4 (304.1 × 215.0 × 11.3 mm, 1.24 kg, 13.6\" DISPLAY); BEZEL MM ESTIMATED.")

    side = svg_header(
        "Apple MacBook Air 13-inch (M4)",
        "Left &amp; Right Port Elevations · MagSafe 3, 2× Thunderbolt 4, 3.5 mm Jack",
        "Side Profiles &amp; Open Hinge Angle",
        "APPLE-MBA13-M4",
        "215.0 mm Depth × 11.3 mm Closed (Verified)"
    ) + f"""
  <!-- OPEN SIDE PROFILE (~108 deg ergonomic open angle) -->
  <!-- Base slab: depth 215mm -> 398px (x=280..678), thickness 7.5mm -> 15px (y=462..477) -->
  <rect x="280" y="462" width="398" height="15" rx="5" class="fill-tint"/>
  <!-- Feet -->
  <rect x="306" y="477" width="22" height="4" rx="2" class="fill-tint2"/>
  <rect x="630" y="477" width="22" height="4" rx="2" class="fill-tint2"/>
  <!-- Left-side Ports (MagSafe 3 + 2x Thunderbolt 4 USB-C) -->
  <rect x="312" y="466" width="20" height="6" rx="2" class="fill-tint2"/>
  <rect x="348" y="466.5" width="14" height="5" rx="2.5" class="fill-tint2"/>
  <rect x="372" y="466.5" width="14" height="5" rx="2.5" class="fill-tint2"/>
  <!-- Hinge pivot -->
  <circle cx="294" cy="462" r="5" class="fill-tint2"/>
  <!-- Tilted 13.6-inch Display Lid (~106° open) -->
  <g transform="translate(294, 462) rotate(-104)">
    <rect x="0" y="-4" width="368" height="8" rx="3" class="fill-tint"/>
    <line x1="12" y1="4" x2="356" y2="4" class="stroke-dash"/>
  </g>
  <!-- Open angle arc -->
  <path d="M 380 462 A 86 86 0 0 0 273 379" class="stroke-dim" stroke-dasharray="4 3"/>
  <text x="344" y="410" class="t-dim">104° WORKING ANGLE</text>

  <!-- RIGHT EDGE PORT DETAIL INSET -->
  <rect x="492" y="216" width="346" height="96" rx="8" fill="{SHEET}" stroke="{COBALT}" stroke-width="1.2"/>
  <text x="510" y="238" class="t-lbl">RIGHT EDGE PORT DETAIL (ENLARGED)</text>
  <rect x="514" y="264" width="302" height="26" rx="8" class="fill-tint"/>
  <circle cx="758" cy="277" r="6" class="fill-tint2"/>
  <circle cx="758" cy="277" r="3" class="stroke-sec"/>
  <text x="758" y="304" text-anchor="middle" class="t-note">3.5 MM HIGH-IMPEDANCE JACK (VERIFIED)</text>

  {dim_h(280, 678, 526, "215.0 mm DEPTH (VERIFIED)", 477)}
  {dim_v(738, 462, 477, "~7.5 mm BASE (EST.)", 678)}

  {callout(322, 469, 322, 566, "MAGSAFE 3 CHARGING PORT (VERIFIED)", "start")}
  {callout(366, 469, 514, 566, "2× THUNDERBOLT 4 / USB-C (VERIFIED)", "start")}
  {callout(214, 240, 290, 210, "~3.8 mm CNC DISPLAY LID (EST.)", "start")}
""" + svg_footer("VERIFIED PORTS &amp; DEPTH: APPLE MACBOOK AIR 13-INCH M4 (MAGSAFE 3, 2× THUNDERBOLT 4, 3.5 mm JACK, FANLESS CHASSIS).")

    top = svg_header(
        "Apple MacBook Air 13-inch (M4)",
        "Top Deck Plan · Magic Keyboard, Full-Height Fn Row, Touch ID &amp; Force Touch Trackpad",
        "Top Deck Orthographic Plan",
        "APPLE-MBA13-M4",
        "304.1 × 215.0 mm Plan (Verified)"
    ) + f"""
  <!-- Outer Unibody Deck (540 x 382 px, ratio 304.1 / 215.0 = 1.414) -->
  <rect x="210" y="142" width="540" height="382" rx="22" class="fill-tint"/>
  <!-- Recessed Rear Display Hinge Channel -->
  <rect x="272" y="146" width="416" height="12" rx="3" class="fill-tint2"/>
  <!-- Recessed Keyboard Well -->
  <rect x="242" y="182" width="476" height="184" rx="8" class="stroke-sec"/>
  <!-- 6 Keyboard Rows (Full-height Function Row + Touch ID corner key) -->
  {"".join(
      "".join(
          f'<rect x="{250 + c*33}" y="{190 + r*28}" width="{28 if not (r==5 and c==4) else 126}" height="22" rx="3" class="fill-tint2"/>'
          for c in range(14) if not (r == 5 and c in (5, 6, 7))
      )
      for r in range(6)
  )}
  <!-- Touch ID circular sensor on top-right key -->
  <circle cx="693" cy="201" r="6.5" class="stroke-main"/>
  <!-- Centered Force Touch Glass Trackpad (~124 x 80 mm est -> 220 x 142 px) -->
  <rect x="370" y="378" width="220" height="134" rx="10" class="fill-tint2"/>
  <!-- Front Thumb Opening Scoop -->
  <path d="M 442 524 Q 480 515 518 524" class="stroke-main"/>

  {dim_h(210, 750, 114, "304.1 mm WIDTH (VERIFIED)", 142)}
  {dim_v(164, 142, 524, "215.0 mm DEPTH (VERIFIED)", 210)}
  {dim_h(370, 590, 560, "~124 mm TRACKPAD (EST.)", 512)}

  {callout(693, 201, 774, 186, "TOUCH ID SENSOR (VERIFIED)", "start")}
  {callout(718, 272, 774, 272, "BACKLIT MAGIC KEYBOARD", "start")}
  {callout(590, 444, 774, 444, "FORCE TOUCH TRACKPAD", "start")}
""" + svg_footer("VERIFIED DECK DIMENSIONS: 304.1 × 215.0 mm (APPLE); KEYBOARD WELL &amp; TRACKPAD SUB-DIMENSIONS ESTIMATED.")
    return front, side, top


def load_font(size, bold=False):
    candidates = [
        "/System/Library/Fonts/HelveticaNeue.ttc",
        "/System/Library/Fonts/SFNS.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def render_reference_sheet_webp(out_path: Path, spec: dict):
    """Compose a 1600x1060 warm-paper & cobalt technical reference sheet WebP."""
    W, H = 1600, 1060
    img = Image.new("RGB", (W, H), RGB_SHEET)
    d = ImageDraw.Draw(img)

    # Fine cobalt-tinted engineering grid
    for x in range(40, W - 40, 40):
        d.line([(x, 40), (x, H - 40)], fill=RGB_GRID, width=1)
    for y in range(40, H - 40, 40):
        d.line([(40, y), (W - 40, y)], fill=RGB_GRID, width=1)
    d.rectangle([40, 40, W - 40, H - 40], outline=RGB_COBALT, width=3)
    d.line([(40, 132), (W - 40, 132)], fill=RGB_COBALT, width=2)
    d.line([(40, H - 96), (W - 40, H - 96)], fill=RGB_COBALT, width=2)

    f_h1 = load_font(27, bold=True)
    f_h2 = load_font(17, bold=True)
    f_sm = load_font(14)
    f_xs = load_font(12)

    d.text((66, 56), f"NOVORA TECHNICAL REFERENCE SHEET — {spec['title'].upper()}", fill=RGB_COBALT, font=f_h1)
    d.text((66, 98), f"DB ID: {spec['productId']}  ·  MODEL: {spec['modelNumber']}  ·  CATEGORY: {spec['category'].upper()}", fill=RGB_MUTED, font=f_sm)
    d.text((W - 66, 102), "KHRONOS 3DC · 1:1 METER", fill=RGB_COBALT, font=f_h2, anchor="rm")

    # 6 Orthographic + Perspective viewport boxes on the left (x=66..1070)
    views = [
        ("01 / FRONT ELEVATION", (66, 156, 390, 496)),
        ("02 / REAR ELEVATION", (404, 156, 728, 496)),
        ("03 / LEFT PROFILE", (742, 156, 1066, 496)),
        ("04 / RIGHT PROFILE", (66, 514, 390, 854)),
        ("05 / TOP PLAN", (404, 514, 728, 854)),
        ("06 / 3/4 PERSPECTIVE", (742, 514, 1066, 854)),
    ]
    kind = spec["slug"]
    for idx, (label, box) in enumerate(views):
        x0, y0, x1, y1 = box
        d.rectangle(box, fill=RGB_PAPER, outline=RGB_COBALT, width=2)
        d.line([(x0, y0 + 30), (x1, y0 + 30)], fill=RGB_COBALT_LIGHT, width=1)
        d.text((x0 + 12, y0 + 8), label, fill=RGB_COBALT, font=f_xs)
        cx = (x0 + x1) // 2
        cy = (y0 + 30 + y1) // 2
        # Clean cobalt vector schematic per product & view
        if kind == "headphones":
            if idx in (0, 1):
                d.arc([cx - 88, cy - 115, cx + 88, cy + 55], start=180, end=360, fill=RGB_COBALT, width=5)
                d.arc([cx - 72, cy - 98, cx + 72, cy + 38], start=180, end=360, fill=RGB_COBALT, width=3)
                d.rounded_rectangle([cx - 98, cy - 8, cx - 64, cy + 92], radius=14, outline=RGB_COBALT, width=3)
                d.rounded_rectangle([cx + 64, cy - 8, cx + 98, cy + 92], radius=14, outline=RGB_COBALT, width=3)
                d.rounded_rectangle([cx - 66, cy - 2, cx - 42, cy + 86], radius=10, outline=RGB_COBALT, width=2)
                d.rounded_rectangle([cx + 42, cy - 2, cx + 66, cy + 86], radius=10, outline=RGB_COBALT, width=2)
            elif idx in (2, 3):
                d.rounded_rectangle([cx - 24, cy - 118, cx + 24, cy - 18], radius=12, outline=RGB_COBALT, width=3)
                d.ellipse([cx - 52, cy - 22, cx + 52, cy + 98], outline=RGB_COBALT, width=3)
                d.ellipse([cx - 34, cy - 4, cx + 34, cy + 80], outline=RGB_COBALT, width=2)
                if idx == 2:
                    d.ellipse([cx + 26, cy + 52, cx + 38, cy + 64], fill=RGB_COBALT)
            elif idx == 4:
                d.rounded_rectangle([cx - 98, cy - 26, cx + 98, cy + 26], radius=22, outline=RGB_COBALT, width=3)
                d.rounded_rectangle([cx - 106, cy - 64, cx - 54, cy + 64], radius=18, outline=RGB_COBALT, width=3)
                d.rounded_rectangle([cx + 54, cy - 64, cx + 106, cy + 64], radius=18, outline=RGB_COBALT, width=3)
            else:
                d.arc([cx - 82, cy - 110, cx + 82, cy + 55], start=175, end=365, fill=RGB_COBALT, width=5)
                d.ellipse([cx - 96, cy - 14, cx - 34, cy + 90], outline=RGB_COBALT, width=3)
                d.ellipse([cx + 34, cy - 14, cx + 96, cy + 90], outline=RGB_COBALT, width=3)
        elif kind == "smartphone":
            if idx == 0:
                d.rounded_rectangle([cx - 58, cy - 120, cx + 58, cy + 120], radius=18, outline=RGB_COBALT, width=3)
                d.rounded_rectangle([cx - 18, cy - 108, cx + 18, cy - 99], radius=4, fill=RGB_COBALT)
            elif idx == 1:
                d.rounded_rectangle([cx - 58, cy - 120, cx + 58, cy + 120], radius=18, outline=RGB_COBALT, width=3)
                d.rounded_rectangle([cx - 48, cy - 110, cx + 6, cy - 54], radius=12, outline=RGB_COBALT, width=3)
                for lx, ly in [(-33, -95), (-33, -69), (-9, -82)]:
                    d.ellipse([cx + lx - 10, cy + ly - 10, cx + lx + 10, cy + ly + 10], outline=RGB_COBALT, width=2)
            elif idx in (2, 3):
                d.rounded_rectangle([cx - 9, cy - 120, cx + 9, cy + 120], radius=7, outline=RGB_COBALT, width=3)
                d.rectangle([cx - 16, cy - 110, cx - 9, cy - 54], outline=RGB_COBALT, width=2)
                if idx == 3:
                    d.rectangle([cx - 3, cy + 28, cx + 3, cy + 54], fill=RGB_COBALT)
            elif idx == 4:
                d.rounded_rectangle([cx - 84, cy - 14, cx + 84, cy + 14], radius=10, outline=RGB_COBALT, width=3)
                d.rounded_rectangle([cx - 14, cy - 5, cx + 14, cy + 5], radius=4, fill=RGB_COBALT)
            else:
                d.polygon([(cx - 44, cy - 108), (cx + 54, cy - 90), (cx + 54, cy + 108), (cx - 44, cy + 92)], outline=RGB_COBALT, width=3)
                d.rounded_rectangle([cx - 34, cy - 96, cx + 12, cy - 48], radius=8, outline=RGB_COBALT, width=2)
        else:  # laptop
            if idx == 0:
                d.rounded_rectangle([cx - 118, cy - 78, cx + 118, cy + 68], radius=8, outline=RGB_COBALT, width=3)
                d.rectangle([cx - 16, cy - 74, cx + 16, cy - 64], fill=RGB_COBALT)
                d.rounded_rectangle([cx - 118, cy + 68, cx + 118, cy + 79], radius=3, outline=RGB_COBALT, width=3)
            elif idx == 1:
                d.rounded_rectangle([cx - 118, cy - 78, cx + 118, cy + 72], radius=8, outline=RGB_COBALT, width=3)
                d.line([(cx - 118, cy + 64), (cx + 118, cy + 64)], fill=RGB_COBALT, width=2)
            elif idx in (2, 3):
                d.rounded_rectangle([cx - 98, cy + 62, cx + 98, cy + 74], radius=4, outline=RGB_COBALT, width=3)
                d.line([(cx - 88, cy + 62), (cx - 122, cy - 82)], fill=RGB_COBALT, width=4)
                if idx == 2:
                    d.rectangle([cx - 72, cy + 66, cx - 58, cy + 70], fill=RGB_COBALT)
                    d.rectangle([cx - 50, cy + 66, cx - 40, cy + 70], fill=RGB_COBALT)
            elif idx == 4:
                d.rounded_rectangle([cx - 112, cy - 80, cx + 112, cy + 80], radius=10, outline=RGB_COBALT, width=3)
                d.rectangle([cx - 94, cy - 54, cx + 94, cy + 16], outline=RGB_COBALT, width=2)
                d.rounded_rectangle([cx - 44, cy + 24, cx + 44, cy + 72], radius=5, outline=RGB_COBALT, width=2)
            else:
                d.polygon([(cx - 98, cy + 36), (cx + 18, cy + 76), (cx + 112, cy + 28), (cx - 8, cy - 6)], outline=RGB_COBALT, width=3)
                d.polygon([(cx - 98, cy + 36), (cx - 116, cy - 84), (cx - 18, cy - 114), (cx - 8, cy - 6)], outline=RGB_COBALT, width=3)

    # Right column: Verified Specifications, Materials, Swatches, Modeling Notes
    rx = 1094
    d.rectangle([rx, 156, W - 66, 938], fill=RGB_PAPER, outline=RGB_COBALT, width=2)
    y = 172
    d.text((rx + 18, y), "VERIFIED SPECIFICATIONS", fill=RGB_COBALT, font=f_h2)
    y += 28
    for k, v in spec["dimensionsSummary"]:
        d.text((rx + 18, y), f"{k}:", fill=RGB_INK, font=f_xs)
        d.text((rx + 162, y), v, fill=RGB_COBALT if "VERIFIED" in v else RGB_MUTED, font=f_xs)
        y += 21

    y += 12
    d.line([(rx + 18, y), (W - 84, y)], fill=RGB_COBALT_LIGHT, width=1)
    y += 14
    d.text((rx + 18, y), "MATERIALS & FINISHES", fill=RGB_COBALT, font=f_h2)
    y += 26
    for m in spec["materials"][:5]:
        txt = m if len(m) <= 58 else m[:55] + "..."
        d.text((rx + 18, y), f"• {txt}", fill=RGB_INK, font=f_xs)
        y += 20

    y += 12
    d.line([(rx + 18, y), (W - 84, y)], fill=RGB_COBALT_LIGHT, width=1)
    y += 14
    d.text((rx + 18, y), "OFFICIAL COLORWAYS", fill=RGB_COBALT, font=f_h2)
    y += 28
    for i, c in enumerate(spec["colorways"]):
        hx = c["hex"].lstrip("#")
        rgb = tuple(int(hx[j:j + 2], 16) for j in (0, 2, 4))
        d.rectangle([rx + 18, y, rx + 42, y + 18], fill=rgb, outline=RGB_INK, width=1)
        d.text((rx + 52, y + 2), f"{c['name']} ({c['hex']})", fill=RGB_INK, font=f_xs)
        y += 24

    y += 12
    d.line([(rx + 18, y), (W - 84, y)], fill=RGB_COBALT_LIGHT, width=1)
    y += 14
    d.text((rx + 18, y), "CONTROLS & MOVING PARTS", fill=RGB_COBALT, font=f_h2)
    y += 26
    for note in spec["controls"][:5]:
        txt = note if len(note) <= 58 else note[:55] + "..."
        d.text((rx + 18, y), f"• {txt}", fill=RGB_MUTED, font=f_xs)
        y += 20

    d.text((66, H - 84), "ORIGINAL MODELING REFERENCE SHEET — NOT AN OFFICIAL MANUFACTURER ENGINEERING CAD DRAWING.", fill=RGB_INK, font=f_sm)
    d.text((66, H - 62), f"PRIMARY SOURCE: {spec['sources'][0]['url']}", fill=RGB_MUTED, font=f_xs)

    img.save(out_path, "WEBP", quality=92)


PRODUCTS = [
    {
        "productId": "6b28200b19f46361d0db3b18",
        "slug": "headphones",
        "title": "Sony WH-1000XM6 Wireless Headphones",
        "brand": "Sony",
        "modelNumber": "WH-1000XM6",
        "category": "Electronics",
        "svgs": build_headphones_svgs,
        "sources": [
            {
                "priority": 1,
                "type": "Official Manufacturer Product Page",
                "title": "Sony India — WH-1000XM6 Wireless Noise Cancelling Headphones",
                "url": "https://www.sony.co.in/headphones/products/wh-1000xm6",
                "licenseAndUsageRights": "Manufacturer product documentation cited for factual reference; no copyrighted photos or CAD files redistributed."
            },
            {
                "priority": 2,
                "type": "Official Technical Specifications",
                "title": "Sony India Support — WH-1000XM6 Full Specifications",
                "url": "https://www.sony.co.in/electronics/support/wireless-headphones-bluetooth-headphones/wh-1000xm6/specifications",
                "licenseAndUsageRights": "Factual technical specifications (weight 254 g, 30 mm driver, 3.5 mm jack, USB-C, Bluetooth 5.3)."
            },
            {
                "priority": 3,
                "type": "3D Asset Standard",
                "title": "Khronos Group 3D Commerce Real-Time Asset Creation Guidelines",
                "url": "https://github.com/KhronosGroup/3DC-Asset-Creation/blob/main/asset-creation-guidelines/RealtimeAssetCreationGuidelines.md",
                "licenseAndUsageRights": "Apache-2.0 / CC-BY-4.0 Khronos specification (1:1 meter units, metallic-roughness PBR)."
            }
        ],
        "dimensionsSummary": [
            ("Weight", "Approx. 254 g (VERIFIED)"),
            ("Driver Unit", "30 mm Dome (VERIFIED)"),
            ("Overall Height", "~202 mm (ESTIMATED)"),
            ("Overall Width", "~176 mm (ESTIMATED)"),
            ("Earcup H × W", "~96 × 78 mm (ESTIMATED)"),
            ("Cup + Cushion D", "~44 mm (ESTIMATED)"),
            ("Connectivity", "USB-C + 3.5mm + BT 5.3 (VERIFIED)"),
        ],
        "specifications": {
            "productId": "6b28200b19f46361d0db3b18",
            "brand": "Sony",
            "modelNumber": "WH-1000XM6",
            "officialSpecsVerified": {
                "headphoneType": "Closed, dynamic, circumaural (over-ear)",
                "weightGrams": 254,
                "driverMm": 30,
                "foldingMechanism": "Inward-folding metal hinge knuckles + 90-degree swivel-flat earcups",
                "bluetoothVersion": "5.3 (SBC, AAC, LDAC, LC3)",
                "wiredJack": "3.5 mm stereo mini jack (passive wired playback supported)",
                "chargingPort": "USB Type-C (PD fast charging)",
                "microphones": "12-microphone multi-noise sensor beamforming array (HD NC Processor QN3)"
            },
            "estimatedModelingDimensionsMm": {
                "note": "Sony official specification sheets publish weight (254 g) and driver size (30 mm) but omit exterior CAD L×W×H numbers. These dimensions are clearly labeled modeling estimates derived from official product photography.",
                "overallHeightMm": 202,
                "overallWidthMm": 176,
                "earcupHeightMm": 96,
                "earcupWidthMm": 78,
                "earcupPlusCushionDepthMm": 44,
                "headbandWidthMm": 34
            }
        },
        "materials": [
            "Matte soft-touch recycled ABS acoustic earcup shell (roughness 0.52)",
            "Synthetic soft-fit memory-foam leatherette cushions (roughness 0.78)",
            "Padded wider asymmetric headband crown (roughness 0.74)",
            "Machined satin stainless/aluminum inward-fold hinge knuckles (metal 0.88)",
            "Micro-perforated acoustic beamforming mic mesh grilles"
        ],
        "colorways": [
            {"name": "Black", "hex": "#1F2022"},
            {"name": "Platinum Silver", "hex": "#D8D4CC"},
            {"name": "Midnight Blue", "hex": "#243248"}
        ],
        "controls": [
            "Left cup: Recessed circular Power/BT button",
            "Left cup: Elongated tactile NC / Ambient button",
            "Left cup bottom: 3.5 mm analog stereo jack",
            "Right cup: Capacitive touch surface + USB-C port",
            "Dual inward-folding + swivel-flat metal hinges"
        ],
        "modelingNotes": """# Modeling Notes — Sony WH-1000XM6 (`6b28200b19f46361d0db3b18`)

## Accuracy & Honesty Statement
- **Verified Official Facts (Sony India):** Weight approx. 254 g, 30 mm carbon-fiber composite dome driver, inward-folding metal hinge mechanism (distinct from the non-folding WH-1000XM5), wider flat-contoured headband, left earcup recessed circular power button + NC/AMB button + 3.5 mm jack, right earcup capacitive touch face + USB-C charging port, and external beamforming microphone apertures.
- **Estimated Sub-Dimensions:** Sony does not publish millimeter CAD exterior L×W×H drawings on its public support page. Overall unfolded dimensions (`~202 × 176 × 82 mm`), oval earcup dimensions (`~96 × 78 mm`), and cushion thickness (`~21 mm`) are **estimated** from official press photography and clearly marked `(ESTIMATED)` in blueprints and UI.
- **No Fabricated Internals:** No speculative exploded driver or PCB assembly is included.

## Geometry Upgrades Over Previous Concept Model
1. Replaced circular drum earcups (`cyl`) with true **contoured oval earcups** (height-to-width ratio `1.23:1`) and deep memory-foam cushions.
2. Replaced flat black-and-gold decorative rings with **Sony's clean matte monolithic acoustic shell**, recessed external mic port meshes, and genuine brushed metal **inward-folding hinge knuckles**.
3. Added accurate **left-earcup recessed power + NC/AMB buttons + 3.5 mm stereo jack** and **right-earcup USB-C port**.
4. Built strictly at **1:1 real-world meter scale** (`~0.176 × 0.082 × 0.202 m`) with grounded bottom-center pivot per Khronos 3D Commerce guidelines.
"""
    },
    {
        "productId": "6b28200b19f46361d0db3b12",
        "slug": "smartphone",
        "title": "Apple iPhone 16 Pro",
        "brand": "Apple",
        "modelNumber": "iPhone 16 Pro (A3293)",
        "category": "Mobiles",
        "svgs": build_smartphone_svgs,
        "sources": [
            {
                "priority": 1,
                "type": "Official Manufacturer Product Page",
                "title": "Apple — iPhone 16 Pro Technical Specifications",
                "url": "https://www.apple.com/iphone-16-pro/specs/",
                "licenseAndUsageRights": "Official Apple dimensional & hardware specification cited for factual modeling accuracy."
            },
            {
                "priority": 2,
                "type": "Official Support Specification Archive",
                "title": "Apple Support — iPhone 16 Pro Technical Specifications (HT 121031)",
                "url": "https://support.apple.com/en-in/121031",
                "licenseAndUsageRights": "Verified exact dimensions: 149.6 × 71.5 × 8.25 mm, weight 199 g, 6.3-inch OLED."
            },
            {
                "priority": 3,
                "type": "3D Asset Standard",
                "title": "Khronos Group 3D Commerce Real-Time Asset Creation Guidelines",
                "url": "https://github.com/KhronosGroup/3DC-Asset-Creation/blob/main/asset-creation-guidelines/RealtimeAssetCreationGuidelines.md",
                "licenseAndUsageRights": "Apache-2.0 / CC-BY-4.0 Khronos real-world meter & PBR standard."
            }
        ],
        "dimensionsSummary": [
            ("Height", "149.6 mm (VERIFIED)"),
            ("Width", "71.5 mm (VERIFIED)"),
            ("Body Depth", "8.25 mm (VERIFIED)"),
            ("Weight", "199 g (VERIFIED)"),
            ("Display", "6.3\" OLED, 2622×1206 (VERIFIED)"),
            ("Camera Plateau", "~35.5 × 36.8 mm (ESTIMATED)"),
            ("Total w/ Lens", "~12.6 mm (ESTIMATED)"),
        ],
        "specifications": {
            "productId": "6b28200b19f46361d0db3b12",
            "brand": "Apple",
            "modelNumber": "iPhone 16 Pro",
            "officialSpecsVerified": {
                "heightMm": 149.6,
                "widthMm": 71.5,
                "depthMm": 8.25,
                "weightGrams": 199,
                "displayInches": 6.3,
                "enclosureMaterial": "Grade 5 Titanium with textured matte back glass & Ceramic Shield front",
                "rearCameras": "48MP Fusion, 48MP Ultra Wide, 12MP 5x Telephoto, LiDAR Scanner, Adaptive True Tone Flash",
                "controls": "Side Button, flush sapphire Camera Control (right lower rail), Action Button, Volume Up/Down",
                "connector": "USB-C (USB 3 up to 10Gb/s)"
            },
            "estimatedModelingDimensionsMm": {
                "note": "Outer chassis height, width, and thickness are Apple-verified exact figures. Camera plateau dimensions, lens ring protrusion, and corner radius are clearly flagged modeling estimates.",
                "cameraPlateauWidthMm": 35.5,
                "cameraPlateauHeightMm": 36.8,
                "depthWithCameraLensMm": 12.6,
                "cornerRadiusMm": 11.8,
                "dynamicIslandMm": [18.2, 5.4]
            }
        },
        "materials": [
            "Micro-blasted Grade 5 Titanium perimeter rail (metal 0.90, rough 0.24)",
            "Color-infused textured matte rear glass (metal 0.08, rough 0.42)",
            "Glossy Ceramic Shield front glass + OLED panel (rough 0.05)",
            "Polished stainless/titanium camera bezel rings + sapphire lens cover",
            "Flush sapphire-crystal Camera Control surface on lower-right rail"
        ],
        "colorways": [
            {"name": "Desert Titanium", "hex": "#C7B299"},
            {"name": "Natural Titanium", "hex": "#B6B1A8"},
            {"name": "Black Titanium", "hex": "#2B2B2D"},
            {"name": "White Titanium", "hex": "#ECEAE5"}
        ],
        "controls": [
            "Right lower rail: Flush sapphire Camera Control (NEW)",
            "Right upper rail: Side Power / Siri button",
            "Left rail: Action Button + Volume Up / Down",
            "Bottom rail: Centered USB-C + acoustic perforations",
            "Front top: Dynamic Island capsule + ear speaker slit"
        ],
        "modelingNotes": """# Modeling Notes — Apple iPhone 16 Pro (`6b28200b19f46361d0db3b12`)

## Accuracy & Honesty Statement
- **Verified Official Dimensions (Apple):** Exactly `149.6 mm (H) × 71.5 mm (W) × 8.25 mm (D)`, `199 g`, 6.3-inch OLED display, Grade 5 Titanium contoured rails, Dynamic Island, Action Button, flush sapphire Camera Control button on lower-right rail, USB-C bottom connector, triple-lens triangular Pro camera plateau + LiDAR + True Tone Flash.
- **Estimated Sub-Dimensions:** Camera plateau footprint (`~35.5 × 36.8 mm`), total depth at lens rings (`~12.6 mm`), corner radius (`~11.8 mm`), and bottom speaker hole spacing are modeling estimates derived from official Apple orthographic photography.

## Geometry Upgrades Over Previous Concept Model
1. Corrected outer dimensions from generic `77 × 160 × 9.0 mm` to exact verified **`71.5 × 149.6 × 8.25 mm`** (`0.0715 × 0.00825 × 0.1496 m` in GLB).
2. Added the signature **flush sapphire Camera Control button** on the lower-right edge, **Action Button** on upper-left edge, **bottom USB-C cavity**, and **acoustic speaker perforations**.
3. Built authentic **Grade 5 Titanium + color-matched matte rear glass** instead of bright gold decorative trim, with properly recessed stepped optical lens housings and subtle antireflective sapphire glass sheen.
"""
    },
    {
        "productId": "6b28200b19f46361d0db3b15",
        "slug": "laptop",
        "title": "MacBook Air M4",
        "brand": "Apple",
        "modelNumber": "MacBook Air 13-inch (M4, 2025)",
        "category": "Laptops",
        "svgs": build_laptop_svgs,
        "sources": [
            {
                "priority": 1,
                "type": "Official Manufacturer Product Page",
                "title": "Apple — MacBook Air (M4) Technical Specifications",
                "url": "https://www.apple.com/macbook-air/specs/",
                "licenseAndUsageRights": "Official Apple dimensional, display, and port specification cited for factual accuracy."
            },
            {
                "priority": 2,
                "type": "Official Support Specification Archive",
                "title": "Apple Support — MacBook Air (13-inch, M4) Technical Specifications",
                "url": "https://support.apple.com/en-in/122209",
                "licenseAndUsageRights": "Verified exact dimensions: 304.1 × 215.0 × 11.3 mm, weight 1.24 kg, MagSafe 3 + 2× TB4 + 3.5mm."
            },
            {
                "priority": 3,
                "type": "3D Asset Standard",
                "title": "Khronos Group 3D Commerce Real-Time Asset Creation Guidelines",
                "url": "https://github.com/KhronosGroup/3DC-Asset-Creation/blob/main/asset-creation-guidelines/RealtimeAssetCreationGuidelines.md",
                "licenseAndUsageRights": "Apache-2.0 / CC-BY-4.0 Khronos 1:1 meter & PBR real-time asset guidelines."
            }
        ],
        "dimensionsSummary": [
            ("Width", "304.1 mm (VERIFIED)"),
            ("Depth", "215.0 mm (VERIFIED)"),
            ("Closed Height", "11.3 mm (VERIFIED)"),
            ("Weight", "1.24 kg (VERIFIED)"),
            ("Display", "13.6\" Liquid Retina (VERIFIED)"),
            ("Ports (Left)", "MagSafe 3 + 2× TB4 (VERIFIED)"),
            ("Ports (Right)", "3.5 mm Jack (VERIFIED)"),
        ],
        "specifications": {
            "productId": "6b28200b19f46361d0db3b15",
            "brand": "Apple",
            "modelNumber": "MacBook Air 13-inch (M4)",
            "officialSpecsVerified": {
                "widthMm": 304.1,
                "depthMm": 215.0,
                "closedHeightMm": 11.3,
                "weightKg": 1.24,
                "displayInches": 13.6,
                "cameraNotch": "12MP Center Stage camera notch centered in top display bezel",
                "enclosure": "Uniform flat CNC anodized aluminum unibody, fanless silent design",
                "leftPorts": "MagSafe 3 charging port + 2× Thunderbolt 4 (USB-C)",
                "rightPorts": "3.5 mm headphone jack (high-impedance support)",
                "input": "Backlit Magic Keyboard with full-height function row & Touch ID + Force Touch trackpad"
            },
            "estimatedModelingDimensionsMm": {
                "note": "Outer chassis width, depth, and closed height are Apple-verified exact figures. Individual lid/base thickness split, keyboard well, and trackpad dimensions are labeled modeling estimates.",
                "baseThicknessMm": 7.5,
                "lidThicknessMm": 3.8,
                "cornerRadiusMm": 12.0,
                "trackpadMm": [124, 80],
                "keyboardWellMm": [276, 106]
            }
        },
        "materials": [
            "Bead-blasted CNC anodized aluminum unibody (metal 0.88, rough 0.25)",
            "Matte black anodized keyboard well & tactile scissor keycaps (rough 0.56)",
            "Etched satin glass Force Touch trackpad matched to chassis finish",
            "Glossy Liquid Retina display glass with slim black perimeter bezel",
            "Black polymer rear clutch barrel & 4 recessed circular elastomer feet"
        ],
        "colorways": [
            {"name": "Sky Blue", "hex": "#C6D5E3"},
            {"name": "Midnight", "hex": "#272E3C"},
            {"name": "Starlight", "hex": "#E5DEC9"},
            {"name": "Silver", "hex": "#D8D9DB"}
        ],
        "controls": [
            "Left edge: Recessed MagSafe 3 + 2× Thunderbolt 4",
            "Right edge: 3.5 mm headphone jack (fanless, zero vents)",
            "Deck: Full-height Fn row + Touch ID ring + Force Touch pad",
            "Display: Slim bezels + centered 12MP camera notch",
            "Named lid/bezel/display sub-meshes for live hinge animation"
        ],
        "modelingNotes": """# Modeling Notes — Apple MacBook Air 13-inch M4 (`6b28200b19f46361d0db3b15`)

## Accuracy & Honesty Statement
- **Verified Official Dimensions (Apple):** Exactly `304.1 mm (W) × 215.0 mm (D) × 11.3 mm (H closed)`, `1.24 kg`, uniform flat slab profile, 13.6-inch Liquid Retina display with top camera notch, fanless unibody, left-side MagSafe 3 + 2× Thunderbolt 4, right-side 3.5 mm headphone jack, full-height function row with Touch ID corner key, Force Touch trackpad.
- **Estimated Sub-Dimensions:** Base vs lid thickness split (`~7.5 mm / 3.8 mm`), trackpad footprint (`~124 × 80 mm`), keycap pitch, and corner radius (`~12 mm`) are modeling estimates derived from Apple orthographic imagery.

## Geometry Upgrades Over Previous Concept Model
1. Corrected outer chassis from generic `326 × 226 × 13.5 mm` to exact verified **`304.1 × 215.0 × 11.3 mm`** (`0.3041 × 0.2150 × 0.0113 m`).
2. Removed inaccurate side speaker grilles (MacBook Air M4 uses concealed hinge-channel speakers!) and gold trim strips; restored pure **anodized CNC aluminum unibody** + black Magic Keyboard well + **Touch ID key**.
3. Added accurate **MagSafe 3 magnetic slot + 2× Thunderbolt 4 ports** on the left edge, **3.5 mm audio jack** on the right edge, front **thumb scoop**, and **12MP top camera notch** on the display bezel.
4. Preserved clean named lid/bezel/display/notch nodes around hinge pivot so the 3D inspector smoothly animates lid opening/closing!
"""
    }
]


def main():
    for prod in PRODUCTS:
        pid_dir = RESEARCH_ROOT / prod["productId"]
        pub_dir = PUBLIC_BP_ROOT / prod["slug"]
        pid_dir.mkdir(parents=True, exist_ok=True)
        pub_dir.mkdir(parents=True, exist_ok=True)

        # Write sources.json, specifications.json, modeling-notes.md
        (pid_dir / "sources.json").write_text(json.dumps({
            "productId": prod["productId"],
            "title": prod["title"],
            "brand": prod["brand"],
            "modelNumber": prod["modelNumber"],
            "sources": prod["sources"]
        }, indent=2))
        (pid_dir / "specifications.json").write_text(json.dumps(prod["specifications"], indent=2))
        (pid_dir / "modeling-notes.md").write_text(prod["modelingNotes"].strip() + "\n")

        # Write orthographic SVGs & mirror to client/public/blueprints/<slug>/
        front_svg, side_svg, top_svg = prod["svgs"]()
        for name, content in [
            ("blueprint-front.svg", front_svg),
            ("blueprint-side.svg", side_svg),
            ("blueprint-top.svg", top_svg),
        ]:
            (pid_dir / name).write_text(content)
            (pub_dir / name).write_text(content)

        # Render composite reference-sheet.webp
        render_reference_sheet_webp(pid_dir / "reference-sheet.webp", prod)
        shutil.copy2(pid_dir / "reference-sheet.webp", pub_dir / "reference-sheet.webp")
        print(f"Generated research package & blueprints for {prod['title']} ({prod['productId']} -> {prod['slug']})")


if __name__ == "__main__":
    main()
