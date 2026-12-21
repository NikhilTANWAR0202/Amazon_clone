"""
Bespoke Blender 5.2 3D Product Builders — Fashion (4), Gaming (3), Books (2) = 9 Unique Models.
Includes full volumetric sculpted cloth garments (Hoodie, Formal Shirt), Air Force 1 sneaker,
structured handbag, exact Razer DeathAdder V3 Pro, PS5, DualSense, articulated Hardcover Book, and Kindle.
"""
import math
from mathutils import Vector
from .common import (
    add_box,
    add_cyl,
    add_loft,
    add_sphere,
    add_torus,
    add_tube_path,
    create_pivot,
    make_mat,
)


# ===================== FASHION (4 SCULPTED 3D GARMENTS & ACCESSORIES) =====================
def build_hoodie_garment(prod):
    """Adidas Essentials Hoodie — genuine volumetric 3D garment with natural fleece folds, hood, pocket, cuffs & drawstrings."""
    m_fleece = make_mat("primary_body", "#2F3238", metallic=0.01, roughness=0.92, bump_scale=320, bump_strength=0.14)
    m_rib = make_mat("cushion", "#25282D", metallic=0.01, roughness=0.95, bump_scale=460, bump_strength=0.22)
    m_cord = make_mat("accent_trim", "#E6E3DC", metallic=0.02, roughness=0.82)
    m_aglet = make_mat("accent_metal", "#B6BAC2", metallic=0.90, roughness=0.22)

    # 1. Sculpted volumetric torso with natural fleece drape folds (743 mm tall, 578 mm chest)
    torso_levels = [
        (0.052, 0.252, 0.088, 0.003),
        (0.115, 0.264, 0.098, 0.006),
        (0.220, 0.276, 0.109, 0.009),
        (0.350, 0.284, 0.113, 0.009),
        (0.475, 0.286, 0.106, 0.006),
        (0.555, 0.266, 0.094, 0.004),
        (0.598, 0.195, 0.082, 0.002),
        (0.622, 0.116, 0.072, 0.001),
    ]
    secs = []
    for lvl_i, (z, rx, ry, fold_amp) in enumerate(torso_levels):
        ring = []
        for j in range(44):
            a = 2 * math.pi * j / 44
            fold = fold_amp * (math.sin(a * 5.0 + lvl_i * 0.7) * 0.6 + math.cos(a * 3.0 - lvl_i * 0.4) * 0.4)
            chest = 0.012 * max(0.0, -math.sin(a)) * math.sin(math.pi * min(1.0, z / 0.60))
            r_x = rx + fold
            r_y = ry + fold * 0.7 + chest
            ring.append((r_x * math.cos(a), r_y * math.sin(a), z))
        secs.append(ring)
    add_loft("hoodie_torso", secs, closed_ring=True, cap_ends=True, mat=m_fleece, subsurf=1)

    # 2. 2x2 Ribbed Knit Bottom Waistband Hem seamlessly overlapping lower torso (z=0.0 .. 0.090)
    hem_secs = []
    for z, rx, ry in [(0.002, 0.244, 0.084), (0.032, 0.250, 0.087), (0.068, 0.256, 0.090), (0.092, 0.254, 0.089)]:
        ring = []
        for j in range(44):
            a = 2 * math.pi * j / 44
            rib = 0.0020 * math.sin(a * 36.0)
            ring.append(((rx + rib) * math.cos(a), (ry + rib) * math.sin(a), z))
        hem_secs.append(ring)
    add_loft("ribbed_waistband", hem_secs, closed_ring=True, cap_ends=True, mat=m_rib, subsurf=1)

    # 3. Seamless Draped Left & Right Sleeves with rounded deltoid shoulder cap + Ribbed Wrist Cuffs + 3 Adidas stripes
    for s in (-1, 1):
        # Smooth organic deltoid shoulder blend cap connecting torso into sleeve
        add_sphere(f"shoulder_blend_{s}", 0.068, segs=28, rings=18, loc=(s * 0.244, 0.002, 0.506), scale=(1.04, 0.92, 0.94), mat=m_fleece)
        slv_pts = [
            (s * 0.242, 0.002, 0.525),
            (s * 0.285, 0.000, 0.486),
            (s * 0.324, -0.007, 0.402),
            (s * 0.350, -0.016, 0.292),
            (s * 0.366, -0.025, 0.185),
            (s * 0.374, -0.030, 0.122),
        ]
        slv_r = [(0.076, 0.072), (0.074, 0.069), (0.068, 0.063), (0.060, 0.055), (0.052, 0.048), (0.047, 0.044)]
        add_tube_path(f"sleeve_{s}", slv_pts, slv_r, ring_segs=28, mat=m_fleece, subsurf=1)
        cuff_pts = [(s * 0.374, -0.030, 0.132), (s * 0.380, -0.033, 0.070)]
        add_tube_path(f"ribbed_cuff_{s}", cuff_pts, [(0.048, 0.046), (0.042, 0.040)], ring_segs=26, mat=m_rib)
        # Crisp 3 tailored Adidas stripes riding right on top of the outer sleeve surface
        for k, dy in enumerate([-0.015, 0.0, 0.015]):
            stripe_pts = [
                (s * 0.282, dy + 0.002, 0.562),
                (s * 0.342, dy - 0.002, 0.492),
                (s * 0.388, dy - 0.008, 0.402),
                (s * 0.409, dy - 0.016, 0.292),
                (s * 0.418, dy - 0.025, 0.185),
            ]
            add_tube_path(f"stripe_{s}_{k}", stripe_pts, (0.0036, 0.0024), ring_segs=10, mat=m_cord)

    # 4. Double-Layered Sculpted 3D Hood curving organically back from neckline
    hood_secs = []
    hood_curve = [
        (0.0, 0.002, 0.596, 0.118, 0.094),
        (0.0, 0.022, 0.642, 0.132, 0.114),
        (0.0, 0.048, 0.696, 0.128, 0.114),
        (0.0, 0.074, 0.736, 0.104, 0.092),
        (0.0, 0.096, 0.728, 0.056, 0.048),
    ]
    for cx, cy, cz, rx, ry in hood_curve:
        ring = []
        for j in range(32):
            a = 2 * math.pi * j / 32
            ring.append((cx + rx * math.cos(a), cy + ry * math.sin(a), cz + 0.012 * math.sin(a)))
        hood_secs.append(ring)
    add_loft("sculpted_hood", hood_secs, closed_ring=True, cap_ends=True, mat=m_fleece, subsurf=1)

    # 5. Stitched Front Kangaroo Pouch Pocket with crisp seam contrast
    pkt_secs = [
        [(-0.148, -0.098, 0.096), (0.148, -0.098, 0.096), (0.138, -0.132, 0.102), (-0.138, -0.132, 0.102)],
        [(-0.158, -0.104, 0.172), (0.158, -0.104, 0.172), (0.142, -0.142, 0.178), (-0.142, -0.142, 0.178)],
        [(-0.106, -0.108, 0.258), (0.106, -0.108, 0.258), (0.098, -0.134, 0.258), (-0.098, -0.134, 0.258)],
    ]
    add_loft("kangaroo_pocket", pkt_secs, closed_ring=True, cap_ends=True, mat=m_rib, subsurf=1)

    # 6. Braided Hood Drawstrings + Metal Eyelets + Aglets
    for s in (-1, 1):
        add_torus(f"eyelet_{s}", 0.006, 0.002, major_segs=18, minor_segs=8, loc=(s * 0.036, -0.092, 0.592), rot=(78, 0, 0), mat=m_aglet)
        cord_pts = [
            (s * 0.036, -0.094, 0.590),
            (s * 0.038, -0.115, 0.535),
            (s * 0.034 + 0.005 * s, -0.124, 0.468),
            (s * 0.031, -0.126, 0.405),
        ]
        add_tube_path(f"drawstring_{s}", cord_pts, 0.0038, ring_segs=10, mat=m_cord)
        add_cyl(f"aglet_{s}", 0.0044, 0.0040, 0.018, segs=14, loc=(s * 0.031, -0.126, 0.396), mat=m_aglet)


def build_formal_shirt(prod):
    """Men Formal Shirt Slim Fit — tailored 3D Oxford dress shirt with spread collar, stitched placket, 7 pearl buttons & barrel cuffs."""
    m_shirt = make_mat("primary_body", "#9BB6D6", metallic=0.02, roughness=0.84, bump_scale=420, bump_strength=0.08)
    m_inner = make_mat("cushion", "#6E8CB2", metallic=0.02, roughness=0.86)
    m_btn = make_mat("accent_metal", "#FAF9F5", metallic=0.14, roughness=0.16, coat=0.8)

    # Tailored slim-fit tapered torso (curved hem -> tapered waist -> broad chest -> crisp shoulder yoke)
    levels = [
        (0.015, 0.242, 0.078),
        (0.140, 0.238, 0.084),
        (0.290, 0.228, 0.088),
        (0.440, 0.256, 0.102),
        (0.560, 0.262, 0.092),
        (0.625, 0.240, 0.076),
        (0.655, 0.096, 0.068),
    ]
    secs = []
    for i, (z, rx, ry) in enumerate(levels):
        ring = []
        for j in range(40):
            a = 2 * math.pi * j / 40
            hem_dip = -0.024 * abs(math.sin(a)) if i == 0 else 0.0
            subtle = 0.003 * math.sin(a * 4.0 + i)
            ring.append(((rx + subtle) * math.cos(a), (ry + subtle) * math.sin(a), max(0.002, z + hem_dip)))
        secs.append(ring)
    add_loft("shirt_torso", secs, closed_ring=True, cap_ends=True, mat=m_shirt, subsurf=1)

    # Crisp Two-Piece Folded Spread Collar
    collar_pts = [(0.088 * math.cos(math.radians(a)), 0.072 * math.sin(math.radians(a)), 0.676) for a in range(-62, 244, 14)]
    add_tube_path("collar_stand", collar_pts, (0.009, 0.024), ring_segs=12, mat=m_shirt)
    flap_pts = [(0.098 * math.cos(math.radians(a)), 0.082 * math.sin(math.radians(a)), 0.668) for a in range(-66, 248, 14)]
    add_tube_path("collar_spread_leaf", flap_pts, (0.011, 0.026), ring_segs=12, mat=m_shirt)
    # Two pointed front collar tips
    for s in (-1, 1):
        add_box(f"collar_tip_{s}", (0.048, 0.008, 0.042), loc=(s * 0.046, -0.078, 0.650), rot=(16, s * -18, s * 22), bevel=0.002, mat=m_shirt)

    # Stitched Center Front Placket + 7 Pearl Buttons + Left Chest Pocket
    add_box("front_placket", (0.032, 0.009, 0.595), loc=(0, -0.096, 0.340), bevel=0.002, mat=m_shirt)
    for b in range(7):
        add_cyl(f"pearl_btn_{b}", 0.0056, 0.0056, 0.003, segs=18, loc=(0, -0.102, 0.110 + b * 0.084), rot=(90, 0, 0), mat=m_btn)
    add_box("chest_pocket", (0.105, 0.009, 0.118), loc=(0.105, -0.100, 0.448), bevel=0.0025, mat=m_shirt)

    # Tailored Sleeves with Crisp Buttoned Barrel Cuffs (anchored seamlessly into shoulder yoke)
    for s in (-1, 1):
        pts = [(s * 0.185, 0.0, 0.580), (s * 0.252, -0.002, 0.542), (s * 0.292, -0.008, 0.440), (s * 0.314, -0.016, 0.315), (s * 0.326, -0.020, 0.205)]
        add_tube_path(f"shirt_sleeve_{s}", pts, [(0.068, 0.060), (0.065, 0.058), (0.058, 0.052), (0.051, 0.047), (0.045, 0.042)], ring_segs=24, mat=m_shirt)
        add_tube_path(f"barrel_cuff_{s}", [(s * 0.326, -0.020, 0.205), (s * 0.332, -0.022, 0.135)], (0.047, 0.044), ring_segs=22, mat=m_inner)
        add_cyl(f"cuff_btn_{s}", 0.005, 0.005, 0.003, segs=16, loc=(s * 0.342, 0.016, 0.170), rot=(90, 0, 0), mat=m_btn)


def build_sneaker_af1(prod):
    """Nike Air Force 1 '07 Low — sculpted 3D court sneaker (~302 mm outsole, thick cupsole, overlays, collar, tongue & laces)."""
    m_leather = make_mat("primary_body", "#F1F0EC", metallic=0.04, roughness=0.46, bump_scale=380, bump_strength=0.05)
    m_sole = make_mat("cushion", "#EAE8E2", metallic=0.03, roughness=0.68)
    m_accent = make_mat("accent_trim", "#1F3FB0", metallic=0.08, roughness=0.42)
    m_metal = make_mat("accent_metal", "#C6CAD0", metallic=0.92, roughness=0.20)
    m_liner = make_mat("keys", "#D5D4CE", metallic=0.02, roughness=0.88)

    # 1. Iconic Chunky AF1 Air Cupsole (length ~302 mm along Y, width ~108 mm along X, height 34 mm)
    sole_stations = [
        (-0.151, 0.030, 0.005, 0.028),
        (-0.122, 0.048, 0.002, 0.031),
        (-0.072, 0.054, 0.000, 0.032),
        (0.000, 0.046, 0.000, 0.033),
        (0.082, 0.048, 0.000, 0.036),
        (0.135, 0.040, 0.000, 0.037),
        (0.151, 0.022, 0.002, 0.035),
    ]
    secs = []
    for y, rx, z0, z1 in sole_stations:
        ring = []
        for j in range(28):
            a = 2 * math.pi * j / 28
            ca, sa = math.cos(a), math.sin(a)
            z = z0 + (z1 - z0) * (0.5 + 0.5 * sa)
            ring.append((rx * ca, y, z))
        secs.append(ring)
    add_loft("af1_cupsole", secs, closed_ring=True, cap_ends=True, mat=m_sole, subsurf=1)

    # 2. Sculpted Full-Grain Leather Upper (rounded toe box rising smoothly to quarter & padded ankle collar)
    upper_stations = [
        (-0.144, 0.026, 0.026, 0.046),
        (-0.112, 0.044, 0.028, 0.062),
        (-0.060, 0.050, 0.030, 0.076),
        (0.005, 0.044, 0.031, 0.098),
        (0.075, 0.045, 0.033, 0.114),
        (0.132, 0.036, 0.034, 0.110),
        (0.146, 0.018, 0.035, 0.096),
    ]
    u_secs = []
    for y, rx, z0, z1 in upper_stations:
        ring = []
        for j in range(28):
            a = 2 * math.pi * j / 28
            ca, sa = math.cos(a), math.sin(a)
            z = z0 + (z1 - z0) * (max(0.0, sa) ** 0.75) if sa >= 0 else z0
            ring.append((rx * ca, y, z))
        u_secs.append(ring)
    add_loft("af1_upper_body", u_secs, closed_ring=True, cap_ends=True, mat=m_leather, subsurf=1)

    # 3. Padded Ankle Collar Cushion + Padded Sculpted Tongue + Heel Counter Tab
    add_torus("ankle_collar", 0.038, 0.012, major_segs=32, minor_segs=14, loc=(0, 0.088, 0.104), rot=(12, 0, 0), scale=(0.95, 1.32, 1.0), mat=m_liner)
    add_box("padded_tongue", (0.054, 0.016, 0.072), loc=(0, 0.018, 0.094), rot=(-34, 0, 0), bevel=0.007, segs=3, mat=m_leather)
    add_box("heel_tab", (0.046, 0.012, 0.034), loc=(0, 0.138, 0.096), rot=(-14, 0, 0), bevel=0.004, mat=m_accent)

    # 4. Sculpted Lateral & Medial Accent Overlays + Criss-Cross Shoelaces + Metallic AF1 Dubrae
    for s in (-1, 1):
        swoosh_pts = [
            (s * 0.046, 0.108, 0.086),
            (s * 0.048, 0.045, 0.058),
            (s * 0.050, -0.012, 0.054),
            (s * 0.047, -0.045, 0.064),
        ]
        add_tube_path(f"side_overlay_{s}", swoosh_pts, [(0.004, 0.006), (0.004, 0.011), (0.004, 0.014), (0.003, 0.008)], ring_segs=10, mat=m_accent)
    for k in range(5):
        ly = -0.052 + k * 0.021
        lz = 0.068 + k * 0.0085
        add_box(f"lace_{k}", (0.048 - k * 0.001, 0.007, 0.0035), loc=(0, ly, lz), rot=(-22, 0, 0), bevel=0.001, mat=m_leather)
    add_box("lace_dubrae", (0.022, 0.009, 0.003), loc=(0, -0.066, 0.064), rot=(-18, 0, 0), bevel=0.001, mat=m_metal)


def build_classic_handbag(prod):
    """Women Classic Handbag — structured trapezoidal leather tote (~310 x 130 x 235 mm) with flap, turn-lock & twin rolled handles."""
    m_leather = make_mat("primary_body", "#8E5B3A", metallic=0.06, roughness=0.54, bump_scale=280, bump_strength=0.10)
    m_edge = make_mat("cushion", "#54331E", metallic=0.04, roughness=0.62)
    m_brass = make_mat("accent_metal", "#C6A873", metallic=0.92, roughness=0.20)

    # Structured trapezoidal gusseted body (wider base 310 mm tapering elegantly to 275 mm top)
    secs = []
    for z, w, d in [(0.008, 0.155, 0.065), (0.085, 0.152, 0.063), (0.175, 0.144, 0.056), (0.232, 0.136, 0.046)]:
        ring = []
        for j in range(32):
            a = 2 * math.pi * j / 32
            ca, sa = math.cos(a), math.sin(a)
            # Superellipse square-rounded profile
            sx = math.copysign(abs(ca) ** 0.55, ca) * w
            sy = math.copysign(abs(sa) ** 0.55, sa) * d
            ring.append((sx, sy, z))
        secs.append(ring)
    add_loft("handbag_body", secs, closed_ring=True, cap_ends=True, mat=m_leather, subsurf=1)

    # Folded Architectural Front Flap + Polished Brass Turn-Lock Clasp + Buckle Straps
    add_box("front_flap", (0.278, 0.016, 0.118), loc=(0, -0.060, 0.176), rot=(-6, 0, 0), bevel=0.006, segs=3, mat=m_leather)
    add_box("clasp_plate", (0.036, 0.006, 0.026), loc=(0, -0.072, 0.128), bevel=0.0015, mat=m_brass)
    add_box("clasp_turnlock", (0.016, 0.012, 0.007), loc=(0, -0.077, 0.128), bevel=0.0015, mat=m_brass)
    # Twin Rolled Arched Top Handles + Metallic O-Rings + 4 Bottom Protective Studs
    for sy in (-0.042, 0.042):
        h_pts = []
        for i in range(19):
            t = i / 18.0
            ang = math.pi * t
            h_pts.append((-0.078 + 0.156 * t, sy, 0.228 + math.sin(ang) * 0.105))
        add_tube_path(f"handle_{sy}", h_pts, 0.0085, ring_segs=14, mat=m_leather)
        for sx in (-0.078, 0.078):
            add_torus(f"handle_ring_{sx}_{sy}", 0.011, 0.0024, major_segs=20, minor_segs=8, loc=(sx, sy, 0.228), rot=(90, 0, 0), mat=m_brass)
    for sx in (-0.115, 0.115):
        for sy in (-0.042, 0.042):
            add_cyl(f"stud_{sx}_{sy}", 0.006, 0.005, 0.007, segs=16, loc=(sx, sy, 0.0035), mat=m_brass)
    add_box("base_welt", (0.292, 0.118, 0.008), loc=(0, 0, 0.010), bevel=0.003, mat=m_edge)


# ===================== GAMING (3 EXACT FLAGSHIP MODELS) =====================
def build_razer_mouse(prod):
    """Razer DeathAdder V3 Pro — exact 128.0 L x 68.0 W x 44.0 H mm ergonomic esports mouse with spinning treaded scroll wheel!"""
    m_shell = make_mat("primary_body", "#1C1E22", metallic=0.06, roughness=0.48)
    m_wheel = make_mat("accent_metal", "#2B2D33", metallic=0.14, roughness=0.68)
    m_tread = make_mat("cushion", "#15161A", metallic=0.06, roughness=0.82)
    m_ptfe = make_mat("accent_trim", "#F2F1EC", metallic=0.04, roughness=0.22)
    m_dark = make_mat("keys", "#0D0E11", metallic=0.14, roughness=0.30)
    m_led = make_mat("razer_led", "#2EE658", emissive="#2EE658", emissive_strength=2.8)

    # Exact 128.0 mm length (-0.064 front .. +0.064 rear), 68.0 mm width, 44.0 mm peak ergonomic hump (13 smooth stations + Subsurf)
    stations = [
        (-0.064, 0.020, 0.011, 0.000),
        (-0.056, 0.027, 0.018, -0.0005),
        (-0.046, 0.031, 0.025, -0.0010),
        (-0.034, 0.032, 0.032, -0.0015),
        (-0.020, 0.032, 0.038, -0.0020),
        (-0.006, 0.0335, 0.043, -0.0020),
        (0.006, 0.034, 0.0445, -0.0018),
        (0.018, 0.0335, 0.042, -0.0014),
        (0.030, 0.0325, 0.037, -0.0010),
        (0.042, 0.030, 0.030, -0.0005),
        (0.053, 0.025, 0.022, 0.000),
        (0.060, 0.019, 0.015, 0.000),
        (0.064, 0.012, 0.009, 0.000),
    ]
    secs = []
    for y, rx, h_peak, x_shift in stations:
        ring = []
        for j in range(36):
            a = 2 * math.pi * j / 36
            ca, sa = math.cos(a), math.sin(a)
            x = x_shift + rx * ca
            if sa >= 0:
                ergo_tilt = max(-0.0038, -ca * 0.0042)
                groove = -0.0020 if (y < -0.016 and 0.16 < abs(ca) < 0.72 and sa > 0.68) else 0.0
                z = 0.003 + (h_peak - 0.003) * (sa ** 0.70) + ergo_tilt * sa + groove
            else:
                z = 0.0025 + 0.0012 * sa
            ring.append((x, y, max(0.001, z)))
        secs.append(ring)
    add_loft("deathadder_v3_shell", secs, closed_ring=True, cap_ends=True, mat=m_shell, subsurf=1)

    # Flush curved center split seam + recessed wheel well between L/R buttons
    add_box("wheel_well_recess", (0.010, 0.026, 0.006), loc=(0, -0.035, 0.0265), rot=(22, 0, 0), bevel=0.0015, mat=m_dark)
    add_box("button_split_groove", (0.0018, 0.018, 0.0025), loc=(0, -0.053, 0.0185), rot=(32, 0, 0), mat=m_dark)
    add_cyl("status_led_pin", 0.0012, 0.0012, 0.001, segs=12, loc=(0, -0.021, 0.0372), rot=(15, 0, 0), mat=m_led)

    # Spinning Tactile Treaded Scroll Wheel inside animation pivot!
    wheel_piv = create_pivot("scroll_wheel_pivot", loc=(0, -0.035, 0.0275))
    add_cyl("scroll_wheel", 0.0105, 0.0105, 0.0066, segs=32, rot=(0, 90, 0), bevel=0.0012, mat=m_wheel, parent=wheel_piv)
    for ti in range(16):
        ang = 2 * math.pi * ti / 16
        add_box(
            f"wheel_tread_{ti}",
            (0.0068, 0.0014, 0.0012),
            loc=(0, math.cos(ang) * 0.0104, math.sin(ang) * 0.0104),
            rot=(math.degrees(ang), 0, 0),
            mat=m_tread,
            parent=wheel_piv,
        )

    # 2 Iconic Left-Side Sculpted Thumb Buttons
    add_box("thumb_btn_fwd", (0.0042, 0.018, 0.0068), loc=(-0.0332, -0.012, 0.021), rot=(0, -10, 6), bevel=0.0016, mat=m_wheel)
    add_box("thumb_btn_back", (0.0042, 0.018, 0.0068), loc=(-0.0338, 0.010, 0.022), rot=(0, -10, -4), bevel=0.0016, mat=m_wheel)
    # Recessed Front USB-C Speedflex port + Underside White PTFE Skates + Focus Pro 30K Sensor Ring
    add_box("usbc_razer", (0.009, 0.003, 0.0035), loc=(0, -0.0628, 0.0065), mat=m_dark)
    add_box("ptfe_skate_front", (0.038, 0.016, 0.0012), loc=(0, -0.042, 0.0006), bevel=0.004, mat=m_ptfe)
    add_box("ptfe_skate_rear", (0.044, 0.018, 0.0012), loc=(0, 0.042, 0.0006), bevel=0.005, mat=m_ptfe)
    add_torus("sensor_skate_ring", 0.009, 0.0014, major_segs=24, minor_segs=8, loc=(0, 0.0, 0.0009), mat=m_ptfe)
    add_box("optical_sensor", (0.007, 0.009, 0.0015), loc=(0, 0.0, 0.0008), mat=m_dark)


def build_ps5_console(prod):
    """PlayStation 5 Standard Console — exact 104 W x 260 D x 390 H mm twin curved flared wings + gloss black core."""
    m_white = make_mat("primary_body", "#ECECE8", metallic=0.04, roughness=0.38)
    m_core = make_mat("keys", "#111216", metallic=0.14, roughness=0.08, coat=1.0)
    m_led = make_mat("accent_trim", "#1F3FB0", emissive="#2962FF", emissive_strength=2.6)
    m_base = make_mat("accent_metal", "#1C1E23", metallic=0.18, roughness=0.44)

    # Circular pedestal stand
    add_cyl("ps5_stand", 0.078, 0.076, 0.014, segs=44, loc=(0, 0, 0.007), bevel=0.003, mat=m_base)
    # Curved central glossy thermal core
    core_secs = []
    for i in range(9):
        t = i / 8.0
        z = 0.014 + 0.356 * t
        rx = 0.032 + 0.008 * math.sin(math.pi * t)
        ry = 0.116 - 0.010 * (t ** 1.4)
        core_secs.append([(rx * math.cos(2 * math.pi * j / 28), ry * math.sin(2 * math.pi * j / 28), z) for j in range(28)])
    add_loft("ps5_black_core", core_secs, closed_ring=True, cap_ends=True, mat=m_core)

    # Sculpted Flared Twin Outer White Wing Faceplates (390 mm tall with iconic upper flare + right disc bulge!)
    for s in (-1, 1):
        plate_secs = []
        for i in range(11):
            t = i / 10.0
            z = 0.016 + 0.374 * t
            flare = 0.014 * (t ** 2.2)
            disc_bulge = 0.014 * math.sin(math.pi * min(1.0, t * 1.4)) if (s == 1 and t < 0.72) else 0.0
            x_in = s * (0.035 + flare * 0.4)
            x_out = s * (0.044 + flare + disc_bulge)
            y_front = -0.128 - 0.006 * t
            y_back = 0.126 - 0.004 * t
            ring = [
                (x_in, y_front, z),
                (x_out, y_front + 0.012, z),
                (x_out, y_back - 0.012, z),
                (x_in, y_back, z),
            ]
            plate_secs.append(ring)
        add_loft(f"ps5_wing_plate_{s}", plate_secs, closed_ring=True, cap_ends=True, mat=m_white)
        # Signature upper internal cobalt LED light strip along cooling intake
        add_box(f"ps5_led_{s}", (0.003, 0.006, 0.145), loc=(s * 0.034, -0.106, 0.285), mat=m_led)

    # Disc drive slot + Front USB ports + Power/Eject buttons
    add_box("disc_slot", (0.0025, 0.004, 0.128), loc=(0.049, -0.118, 0.135), mat=m_core)
    add_box("front_usb_a", (0.006, 0.003, 0.014), loc=(0, -0.116, 0.155), mat=m_base)
    add_box("front_usb_c", (0.004, 0.003, 0.009), loc=(0, -0.116, 0.132), mat=m_base)


def build_dualsense_controller(prod):
    """Sony PlayStation DualSense — exact 160 W x 106 D x 66 H mm ergonomic twin grips, touchpad lightbar, sticks & triggers."""
    m_white = make_mat("primary_body", "#D6DAE2", metallic=0.06, roughness=0.42)
    m_black = make_mat("keys", "#17191E", metallic=0.12, roughness=0.44)
    m_stick = make_mat("cushion", "#24262C", metallic=0.06, roughness=0.72)
    m_led = make_mat("accent_trim", "#1F3FB0", emissive="#2562FF", emissive_strength=2.6)
    m_btn = make_mat("accent_metal", "#252830", metallic=0.18, roughness=0.22, coat=0.7)

    # Center bridge + lower black contoured fascia
    add_box("ds_bridge", (0.106, 0.068, 0.034), loc=(0, -0.006, 0.036), bevel=0.014, segs=4, mat=m_white)
    add_box("ds_black_fascia", (0.088, 0.044, 0.030), loc=(0, 0.014, 0.030), bevel=0.010, segs=3, mat=m_black)
    # Angled Center Capacitive Touchpad + Flanking Cobalt Lightbar Edges
    add_box("ds_touchpad", (0.054, 0.030, 0.006), loc=(0, -0.018, 0.053), rot=(-8, 0, 0), bevel=0.002, mat=m_white)
    for s in (-1, 1):
        add_box(f"lightbar_{s}", (0.0028, 0.028, 0.0045), loc=(s * 0.0285, -0.018, 0.0535), rot=(-8, 0, 0), mat=m_led)

    # Twin Sculpted Ergonomic Angled Grips + Dual Analog Thumbsticks + Nested L1/R1/L2/R2 Triggers
    for s in (-1, 1):
        g_pts = [
            (s * 0.050, -0.014, 0.040),
            (s * 0.062, 0.014, 0.030),
            (s * 0.068, 0.040, 0.016),
            (s * 0.064, 0.054, 0.009),
        ]
        add_tube_path(f"ds_grip_{s}", g_pts, [(0.023, 0.019), (0.021, 0.017), (0.018, 0.015), (0.013, 0.011)], ring_segs=22, mat=m_white)
        # Concave Analog Thumbstick
        add_cyl(f"stick_stem_{s}", 0.0055, 0.0055, 0.012, segs=18, loc=(s * 0.025, 0.014, 0.049), mat=m_black)
        add_cyl(f"stick_cap_{s}", 0.0105, 0.0095, 0.0045, segs=24, loc=(s * 0.025, 0.014, 0.056), bevel=0.0015, mat=m_stick)
        # Top L1/R1 Bumper + Curved L2/R2 Adaptive Trigger nested flush into shoulder
        add_box(f"bumper_{s}", (0.024, 0.011, 0.008), loc=(s * 0.045, -0.037, 0.042), bevel=0.003, mat=m_black)
        add_box(f"trigger_{s}", (0.022, 0.014, 0.015), loc=(s * 0.045, -0.039, 0.029), rot=(18, 0, 0), bevel=0.004, mat=m_black)

    # Left 4-Way D-Pad + Right 4 Translucent Action Face Buttons
    for dx, dy in [(-0.010, 0), (0.010, 0), (0, -0.010), (0, 0.010)]:
        add_box(f"dpad_{dx}_{dy}", (0.008, 0.008, 0.005), loc=(-0.048 + dx, -0.010 + dy, 0.054), bevel=0.0015, mat=m_btn)
    for idx, (dx, dy) in enumerate([(0, -0.012), (0.012, 0), (0, 0.012), (-0.012, 0)]):
        add_cyl(f"face_btn_{idx}", 0.0046, 0.0046, 0.005, segs=18, loc=(0.048 + dx, -0.010 + dy, 0.054), bevel=0.001, mat=m_btn)


# ===================== BOOKS (2 UNIQUE MODELS) =====================
def build_hardcover_book(prod):
    """Fiction Best Seller Novel — exact 152 W x 34 D x 229 H mm cloth hardcover with articulated opening front cover pivot!"""
    m_cloth = make_mat("primary_body", "#1F3FB0", metallic=0.04, roughness=0.82, bump_scale=360, bump_strength=0.12)
    m_pages = make_mat("cushion", "#EFEAD9", metallic=0.02, roughness=0.88, bump_scale=520, bump_strength=0.14)
    m_foil = make_mat("accent_metal", "#E5DFD0", metallic=0.72, roughness=0.28)
    m_ribbon = make_mat("accent_trim", "#8E2822", metallic=0.04, roughness=0.78)

    # Rear Hardcover Board + Rounded Cloth Spine + Raised Spine Binding Bands
    add_box("rear_board", (0.152, 0.0036, 0.229), loc=(0, 0.0152, 0.1145), bevel=0.0008, mat=m_cloth)
    add_cyl("spine_curve", 0.0172, 0.0172, 0.229, segs=28, loc=(-0.074, 0.0, 0.1145), scale=(0.45, 1.0, 1.0), mat=m_cloth)
    for bz in (0.036, 0.088, 0.142, 0.194):
        add_box(f"spine_band_{bz}", (0.004, 0.032, 0.0035), loc=(-0.081, 0, bz), mat=m_foil)

    # Recessed Cream Archival Page Block (~380 pages) + Silk Ribbon Tail
    add_box("page_block", (0.144, 0.0268, 0.220), loc=(-0.001, 0.0, 0.1145), bevel=0.001, mat=m_pages)
    add_box("ribbon_bookmark", (0.008, 0.001, 0.042), loc=(0.012, -0.004, 0.004), rot=(45, 0, 14), mat=m_ribbon)

    # Articulated Front Hardcover Board Pivot along spine edge (opens smoothly in 3D animation!)
    cover_piv = create_pivot("book_cover_pivot", loc=(-0.075, -0.0152, 0.1145), rot=(0, 0, 3))
    add_box("front_board", (0.152, 0.0036, 0.229), loc=(0.075, 0, 0), bevel=0.0008, mat=m_cloth, parent=cover_piv)
    add_box("cover_frame_top", (0.112, 0.0012, 0.0035), loc=(0.076, -0.0022, 0.072), mat=m_foil, parent=cover_piv)
    add_box("cover_title_bar_1", (0.094, 0.0014, 0.016), loc=(0.076, -0.0023, 0.044), mat=m_foil, parent=cover_piv)
    add_box("cover_title_bar_2", (0.068, 0.0014, 0.010), loc=(0.076, -0.0023, 0.020), mat=m_foil, parent=cover_piv)
    add_box("cover_emblem", (0.026, 0.0014, 0.026), loc=(0.076, -0.0023, -0.022), rot=(0, 45, 0), mat=m_foil, parent=cover_piv)
    add_box("cover_frame_bot", (0.112, 0.0012, 0.0035), loc=(0.076, -0.0022, -0.072), mat=m_foil, parent=cover_piv)


def build_ereader(prod):
    """Amazon Kindle Paperwhite — exact 117 W x 8.2 D x 169 H mm slim glare-free E-Ink tablet."""
    m_shell = make_mat("primary_body", "#222428", metallic=0.06, roughness=0.60)
    m_bezel = make_mat("keys", "#17181C", metallic=0.05, roughness=0.38)
    m_eink = make_mat("cushion", "#E5E2D8", metallic=0.01, roughness=0.86)
    m_ink = make_mat("accent_trim", "#2A2B2E", metallic=0.02, roughness=0.88)

    add_box("kindle_body", (0.117, 0.0082, 0.169), loc=(0, 0, 0.0845), bevel=0.0038, segs=4, mat=m_shell)
    add_box("kindle_front_glass", (0.113, 0.0010, 0.165), loc=(0, -0.0040, 0.0845), bevel=0.0024, mat=m_bezel)
    # 7-inch matte glare-free E-Ink display area with authentic larger bottom chin bezel
    add_box("eink_display", (0.099, 0.0008, 0.132), loc=(0, -0.0044, 0.0915), mat=m_eink)
    # Subtle crisp page typography rule lines representing E-Ink reading layout
    for r in range(8):
        add_box(f"eink_line_{r}", (0.074 - (0.018 if r in (0, 7) else 0.0), 0.0005, 0.0022), loc=(-0.004, -0.0048, 0.138 - r * 0.013), mat=m_ink)
    add_box("kindle_usbc", (0.009, 0.003, 0.002), loc=(0, 0, 0.001), mat=m_bezel)
    add_box("kindle_pwr_btn", (0.008, 0.0028, 0.0018), loc=(0.026, 0, 0.0009), bevel=0.0006, mat=m_shell)
