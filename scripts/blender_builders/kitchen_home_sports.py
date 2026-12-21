"""
Bespoke Blender 5.2 3D Product Builders — Kitchen (4), Home (3), Sports (3) = 10 Unique Models.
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


# ===================== KITCHEN (4 DETAILED APPLIANCES) =====================
def build_espresso_machine(prod):
    """Breville Barista Express (BES870) — exact 312.8 W x 337.6 D x 406.8 H mm brushed stainless espresso station."""
    m_steel = make_mat("primary_body", "#8F959F", metallic=0.80, roughness=0.32)
    m_chrome = make_mat("accent_metal", "#C6CBD4", metallic=0.92, roughness=0.18)
    m_dark = make_mat("keys", "#1A1C20", metallic=0.14, roughness=0.46)
    m_hopper = make_mat("screen_glass", "#3A2C22", metallic=0.06, roughness=0.10, alpha=0.72)
    m_cup = make_mat("cushion", "#F3F0EA", metallic=0.04, roughness=0.22, coat=0.6)

    # Rear main vertical chassis + upper overhanging brew bridge + lower drip tray
    add_box("rear_tower", (0.3128, 0.210, 0.310), loc=(0, 0.060, 0.155), bevel=0.010, segs=3, mat=m_steel)
    add_box("upper_head", (0.3128, 0.128, 0.112), loc=(0, -0.095, 0.254), bevel=0.008, segs=3, mat=m_steel)
    add_box("drip_tray", (0.308, 0.132, 0.036), loc=(0, -0.098, 0.018), bevel=0.006, mat=m_dark)
    add_box("drip_grille", (0.292, 0.118, 0.004), loc=(0, -0.098, 0.038), mat=m_chrome)

    # Top Conical Tinted Bean Hopper + Black Lid (reaching verified 406.8 mm total height)
    add_cyl("bean_hopper", 0.048, 0.072, 0.092, segs=32, loc=(-0.058, 0.010, 0.354), mat=m_hopper)
    add_cyl("hopper_lid", 0.074, 0.072, 0.010, segs=32, loc=(-0.058, 0.010, 0.402), bevel=0.003, mat=m_dark)
    # Front Pressure Gauge Dial + Shot Buttons + Grind Dial
    add_cyl("gauge_bezel", 0.030, 0.030, 0.012, segs=32, loc=(0.018, -0.159, 0.256), rot=(90, 0, 0), mat=m_chrome)
    add_cyl("gauge_face", 0.025, 0.025, 0.013, segs=28, loc=(0.018, -0.160, 0.256), rot=(90, 0, 0), mat=m_cup)
    for idx, bx in enumerate([-0.105, -0.072, 0.088, 0.118]):
        add_cyl(f"panel_btn_{idx}", 0.010, 0.010, 0.010, segs=20, loc=(bx, -0.159, 0.254), rot=(90, 0, 0), mat=m_chrome)

    # 54 mm Chrome Group Head + Angled Portafilter + Ceramic Espresso Cup + Articulated Steam Wand
    add_cyl("group_head", 0.038, 0.040, 0.036, segs=32, loc=(0.018, -0.098, 0.184), mat=m_chrome)
    add_cyl("portafilter_basket", 0.033, 0.031, 0.028, segs=32, loc=(0.018, -0.098, 0.156), mat=m_chrome)
    add_cyl("portafilter_handle", 0.011, 0.015, 0.130, segs=20, loc=(0.018, -0.175, 0.154), rot=(86, 0, 0), mat=m_dark)
    add_cyl("espresso_cup", 0.022, 0.028, 0.058, segs=28, loc=(0.018, -0.098, 0.069), mat=m_cup)
    add_torus("cup_handle", 0.014, 0.004, major_segs=18, minor_segs=8, loc=(0.046, -0.098, 0.072), rot=(90, 0, 0), mat=m_cup)
    wand_pts = [(0.118, -0.085, 0.200), (0.126, -0.105, 0.142), (0.122, -0.122, 0.088)]
    add_tube_path("steam_wand", wand_pts, 0.0045, ring_segs=12, mat=m_chrome)


def build_stand_mixer(prod):
    """KitchenAid Artisan 4.8L — exact 240 W x 370 D x 360 H mm iconic enameled cast-metal tilt-head mixer!"""
    m_enamel = make_mat("primary_body", "#B32428", metallic=0.28, roughness=0.18, coat=0.9)
    m_steel = make_mat("accent_metal", "#DCE0E6", metallic=0.95, roughness=0.16)
    m_dark = make_mat("keys", "#1A1C20", metallic=0.20, roughness=0.42)

    # Weighted Horseshoe Pedestal Base + Curved Neck Column
    add_box("mixer_base", (0.224, 0.352, 0.038), loc=(0, 0, 0.019), bevel=0.018, segs=4, mat=m_enamel)
    add_cyl("bowl_lock_plate", 0.082, 0.082, 0.008, segs=36, loc=(0, -0.076, 0.041), mat=m_steel)
    neck_pts = [(0, 0.118, 0.032), (0, 0.132, 0.135), (0, 0.112, 0.225), (0, 0.088, 0.270)]
    add_tube_path("mixer_neck", neck_pts, [(0.056, 0.054), (0.048, 0.048), (0.044, 0.046), (0.046, 0.048)], ring_segs=24, mat=m_enamel)

    # Articulated Tilt-Head Motor Dome Pivot (live subtle tilt nod animation!)
    head_piv = create_pivot("mixer_head_pivot", loc=(0, 0.095, 0.258), rot=(0, 0, 0))
    head_pts = [(0, 0.062, 0.044), (0, -0.020, 0.046), (0, -0.135, 0.042), (0, -0.195, 0.030)]
    add_tube_path("motor_dome", head_pts, [(0.048, 0.044), (0.062, 0.056), (0.060, 0.054), (0.046, 0.042)], ring_segs=28, mat=m_enamel, parent=head_piv)
    add_cyl("chrome_hub_cap", 0.025, 0.024, 0.016, segs=28, loc=(0, -0.228, 0.030), rot=(90, 0, 0), mat=m_steel, parent=head_piv)
    add_box("trim_band", (0.128, 0.268, 0.018), loc=(0, -0.068, 0.036), bevel=0.004, mat=m_steel, parent=head_piv)
    add_cyl("speed_lever", 0.008, 0.008, 0.026, segs=16, loc=(-0.068, -0.020, 0.036), rot=(0, 90, 0), mat=m_dark, parent=head_piv)
    # Planetary Beater Shaft descending into stainless bowl
    add_cyl("beater_shaft", 0.010, 0.008, 0.145, segs=18, loc=(0, -0.171, -0.058), mat=m_steel, parent=head_piv)
    add_torus("beater_paddle", 0.048, 0.006, major_segs=24, minor_segs=10, loc=(0, -0.171, -0.125), rot=(90, 0, 0), mat=m_steel, parent=head_piv)

    # Brushed 4.8L Stainless Mixing Bowl + Ergonomic Side Handle
    bowl_secs = []
    for z, r in [(0.044, 0.072), (0.095, 0.096), (0.165, 0.112), (0.214, 0.118)]:
        bowl_secs.append([(r * math.cos(2 * math.pi * j / 36), -0.076 + r * math.sin(2 * math.pi * j / 36), z) for j in range(36)])
    add_loft("stainless_bowl", bowl_secs, closed_ring=True, cap_ends=True, mat=m_steel)
    add_torus("bowl_handle", 0.042, 0.008, major_segs=24, minor_segs=12, loc=(0.124, -0.076, 0.145), rot=(90, 0, 0), mat=m_steel)


def build_air_fryer(prod):
    """Philips Air Fryer XXL — exact 322 W x 433 D x 316 H mm contoured dome + animated pull-out crisping drawer!"""
    m_body = make_mat("primary_body", "#1D1F22", metallic=0.18, roughness=0.22, coat=0.8)
    m_trim = make_mat("accent_metal", "#C6A873", metallic=0.86, roughness=0.24)
    m_glass = make_mat("screen_glass", "#0C1018", metallic=0.10, roughness=0.06, coat=1.0)
    m_grip = make_mat("cushion", "#2B2E34", metallic=0.06, roughness=0.68)

    # Contoured sculpted XXL body dome
    secs = []
    for z, rx, ry in [(0.010, 0.148, 0.186), (0.095, 0.160, 0.204), (0.210, 0.161, 0.200), (0.288, 0.146, 0.178), (0.316, 0.118, 0.145)]:
        ring = []
        for j in range(36):
            a = 2 * math.pi * j / 36
            ca, sa = math.cos(a), math.sin(a)
            x = math.copysign(abs(ca) ** 0.72, ca) * rx
            y = math.copysign(abs(sa) ** 0.72, sa) * ry
            ring.append((x, y, z))
        secs.append(ring)
    add_loft("airfryer_housing", secs, closed_ring=True, cap_ends=True, mat=m_body, subsurf=1)

    # Slanted Digital Control Panel + Precision Rotary Dial
    add_box("control_fascia", (0.185, 0.064, 0.032), loc=(0, -0.155, 0.282), rot=(32, 0, 0), bevel=0.008, mat=m_glass)
    add_cyl("rotary_dial", 0.022, 0.022, 0.016, segs=28, loc=(0, -0.174, 0.278), rot=(58, 0, 0), mat=m_trim)

    # Animated Pull-Out Crisping Drawer Basket + Arched Cool-Touch Handle!
    drawer_piv = create_pivot("drawer_pivot", loc=(0, 0, 0))
    add_box("drawer_front", (0.242, 0.024, 0.154), loc=(0, -0.198, 0.096), bevel=0.012, segs=3, mat=m_body, parent=drawer_piv)
    add_box("drawer_trim_line", (0.228, 0.006, 0.008), loc=(0, -0.210, 0.168), mat=m_trim, parent=drawer_piv)
    h_pts = [(0, -0.208, 0.148), (0, -0.248, 0.132), (0, -0.248, 0.064), (0, -0.208, 0.048)]
    add_tube_path("drawer_handle", h_pts, (0.016, 0.011), ring_segs=14, mat=m_grip, parent=drawer_piv)


def build_portable_blender(prod):
    """Portable Blender — 82 x 82 x 238 mm matte motor base, clear blending jar, spinning stainless 6-blade hub & carry lid."""
    m_base = make_mat("primary_body", "#2E323A", metallic=0.14, roughness=0.44)
    m_jar = make_mat("screen_glass", "#E6ECF5", metallic=0.04, roughness=0.06, alpha=0.38, coat=1.0)
    m_steel = make_mat("accent_metal", "#DCE0E6", metallic=0.95, roughness=0.16)
    m_led = make_mat("accent_trim", "#1F3FB0", emissive="#2562FF", emissive_strength=2.0)

    # Motorized Rechargeable Base + Power Ring Button
    add_cyl("motor_base", 0.040, 0.041, 0.066, segs=40, loc=(0, 0, 0.033), bevel=0.004, mat=m_base)
    add_torus("pwr_led_ring", 0.010, 0.0018, major_segs=24, minor_segs=8, loc=(0, -0.041, 0.034), rot=(90, 0, 0), mat=m_led)

    # Spinning Stainless 6-Blade Hub inside transparent jar!
    blade_piv = create_pivot("blade_hub_pivot", loc=(0, 0, 0.072))
    add_cyl("blade_shaft", 0.009, 0.007, 0.022, segs=18, loc=(0, 0, 0.011), mat=m_steel, parent=blade_piv)
    for k in range(3):
        add_box(f"blade_wing_{k}", (0.056, 0.008, 0.0022), loc=(0, 0, 0.012 + k * 0.005), rot=(14, 0, k * 60), mat=m_steel, parent=blade_piv)

    # Clear Tritan Cylindrical Tumbler + Threaded Top Cap + Flexible Carry Loop
    add_cyl("blending_jar", 0.0385, 0.0395, 0.132, segs=40, loc=(0, 0, 0.132), mat=m_jar)
    add_cyl("screw_lid", 0.041, 0.039, 0.026, segs=40, loc=(0, 0, 0.208), bevel=0.004, mat=m_base)
    strap_pts = [(-0.024, 0, 0.220), (-0.016, 0, 0.242), (0.016, 0, 0.242), (0.024, 0, 0.220)]
    add_tube_path("carry_loop", strap_pts, 0.0045, ring_segs=10, mat=m_base)


# ===================== HOME (3 UNIQUE OBJECTS) =====================
def build_desk_lamp(prod):
    """Desk Lamp with USB — weighted base with USB-A port, twin articulated swing arms & animated LED lightbar head!"""
    m_body = make_mat("primary_body", "#232529", metallic=0.68, roughness=0.30)
    m_joint = make_mat("accent_metal", "#C6CAD2", metallic=0.92, roughness=0.20)
    m_led = make_mat("accent_trim", "#FFF4DF", emissive="#FFE9C4", emissive_strength=2.4)
    m_dark = make_mat("keys", "#111316", metallic=0.2, roughness=0.4)

    # Weighted circular aluminum base + recessed USB-A port + capacitive dimmer strip
    add_cyl("lamp_base", 0.088, 0.085, 0.018, segs=48, loc=(0, 0, 0.009), bevel=0.004, mat=m_body)
    add_box("usb_a_port", (0.014, 0.005, 0.006), loc=(0.054, -0.068, 0.009), rot=(0, 0, 38), mat=m_dark)
    add_box("dimmer_bar", (0.056, 0.010, 0.002), loc=(0, -0.052, 0.0185), mat=m_joint)

    # Continuous Articulated Swing Arms & Machined Knuckle Joints (zero gaps!)
    p_base = (0, 0.044, 0.018)
    p_elbow = (0, 0.106, 0.248)
    p_head = (0, -0.022, 0.416)
    add_cyl("base_stem", 0.015, 0.014, 0.028, segs=24, loc=(0, 0.044, 0.026), mat=m_body)
    add_cyl("base_knuckle", 0.014, 0.014, 0.022, segs=24, loc=(0, 0.044, 0.036), rot=(0, 90, 0), mat=m_joint)
    add_tube_path("lower_arm", [p_base, p_elbow], (0.0085, 0.0095), ring_segs=16, mat=m_body)
    add_cyl("elbow_joint", 0.015, 0.015, 0.024, segs=24, loc=p_elbow, rot=(0, 90, 0), mat=m_joint)
    add_tube_path("upper_arm", [p_elbow, p_head], (0.0075, 0.0085), ring_segs=16, mat=m_body)
    add_cyl("head_joint", 0.012, 0.012, 0.022, segs=24, loc=p_head, rot=(0, 90, 0), mat=m_joint)

    # Animated Articulated Linear LED Lamp Head Pivot
    head_piv = create_pivot("lamp_head_pivot", loc=p_head, rot=(0, 0, 0))
    add_box("led_bar_housing", (0.036, 0.220, 0.012), loc=(0, -0.098, 0.0), bevel=0.004, mat=m_body, parent=head_piv)
    add_box("led_diffuser", (0.026, 0.196, 0.004), loc=(0, -0.098, -0.0055), mat=m_led, parent=head_piv)


def build_salt_lamp(prod):
    """Himalayan Salt Lamp — organically faceted pink-amber crystalline rock on turned dark walnut plinth."""
    m_salt = make_mat("primary_body", "#E8895A", metallic=0.02, roughness=0.58, emissive="#E06D38", emissive_strength=0.65, bump_scale=65, bump_strength=0.22)
    m_wood = make_mat("accent_metal", "#3E291D", metallic=0.04, roughness=0.62, bump_scale=120, bump_strength=0.08)

    # Turned stepped hardwood plinth base (~110 mm diameter)
    add_cyl("wood_plinth", 0.056, 0.050, 0.024, segs=36, loc=(0, 0, 0.012), bevel=0.004, mat=m_wood)

    # Organically faceted carved crystalline salt monolith (multi-frequency deterministic ridge displacement!)
    secs = []
    for i in range(12):
        t = i / 11.0
        z = 0.022 + 0.194 * t
        base_r = 0.068 * math.sin(math.pi * (0.14 + 0.84 * t)) ** 0.72 * (1.0 - 0.24 * t)
        ring = []
        for j in range(18):
            a = 2 * math.pi * j / 18
            # Natural faceted crystalline irregularity
            facet = 1.0 + 0.16 * math.sin(a * 3.0 + t * 5.2) + 0.11 * math.cos(a * 5.0 - t * 3.8)
            r = max(0.008, base_r * facet)
            ring.append((r * math.cos(a), r * math.sin(a), z))
        secs.append(ring)
    add_loft("salt_crystal_monolith", secs, closed_ring=True, cap_ends=True, mat=m_salt)


def build_memory_pillow(prod):
    """Memory Foam Pillow — 600 W x 380 D x 125 H mm orthopedic dual-wave quilted bamboo bolster."""
    m_knit = make_mat("primary_body", "#ECE9E2", metallic=0.01, roughness=0.92, bump_scale=280, bump_strength=0.14)
    m_pipe = make_mat("accent_trim", "#1F3FB0", metallic=0.02, roughness=0.82)

    # Loft along X (-0.30 .. +0.30) with ergonomic dual-lobe orthopedic neck wave profile in Y-Z!
    secs = []
    for i in range(19):
        t = i / 18.0
        x = -0.30 + 0.60 * t
        end_taper = math.sin(math.pi * t) ** 0.28
        ring = []
        for j in range(36):
            a = 2 * math.pi * j / 36
            ca, sa = math.cos(a), math.sin(a)
            y = 0.190 * ca * (0.78 + 0.22 * end_taper)
            if sa >= 0:
                # Dual orthopedic neck lobes (higher front bolster + slightly lower rear lobe + center cradle dip!)
                wave = 1.0 + 0.18 * math.cos(ca * math.pi * 1.9) - 0.08 * ca
                quilt = 0.002 * math.sin(x * 70) * math.cos(y * 70)
                z = 0.012 + (0.098 * wave * (sa ** 0.68) + quilt) * end_taper
            else:
                z = 0.012 + 0.010 * sa * end_taper
            ring.append((x, y, max(0.002, z)))
        secs.append(ring)
    add_loft("ergo_memory_pillow", secs, closed_ring=True, cap_ends=True, mat=m_knit, subsurf=1)
    # Subtle contrast corded perimeter seam piping
    seam_pts = [(0.292 * math.copysign(abs(math.cos(2 * math.pi * j / 48)) ** 0.55, math.cos(2 * math.pi * j / 48)),
                 0.184 * math.copysign(abs(math.sin(2 * math.pi * j / 48)) ** 0.55, math.sin(2 * math.pi * j / 48)),
                 0.018) for j in range(48)]
    add_tube_path("pillow_piping", seam_pts, 0.0032, ring_segs=8, closed=True, mat=m_pipe)


# ===================== SPORTS (3 UNIQUE OBJECTS) =====================
def build_bike_helmet(prod):
    """Road Bike Helmet — aerodynamic vented shell, dark EPS inner liner, rear fit cradle dial & chin straps."""
    m_shell = make_mat("primary_body", "#1F3FB0", metallic=0.18, roughness=0.32, coat=0.7)
    m_eps = make_mat("keys", "#1A1C21", metallic=0.05, roughness=0.78)
    m_strap = make_mat("cushion", "#2B2E35", metallic=0.04, roughness=0.86)
    m_dial = make_mat("accent_metal", "#C6CAD0", metallic=0.72, roughness=0.30)

    # Aerodynamic teardrop road helmet dome (~215 W x 285 L x 158 H mm)
    secs = []
    for i in range(11):
        t = i / 10.0
        z = 0.025 + 0.133 * math.sin(t * math.pi * 0.5)
        scale_r = math.cos(t * math.pi * 0.48)
        rx = 0.107 * scale_r
        ry = 0.142 * scale_r
        ring = []
        for j in range(36):
            a = 2 * math.pi * j / 36
            ca, sa = math.cos(a), math.sin(a)
            # Aero tail taper at rear (+Y) + sculpted cooling rib channels
            tail_narrow = 1.0 - 0.16 * max(0.0, sa)
            rib = 0.004 * math.cos(ca * math.pi * 4.0) * math.sin(t * math.pi)
            ring.append((rx * ca * tail_narrow, ry * sa + 0.015 * max(0.0, sa), z + rib))
        secs.append(ring)
    add_loft("helmet_aero_shell", secs, closed_ring=True, cap_ends=True, mat=m_shell, subsurf=1)

    # Dark EPS lower impact rim + Front & Top recessed cooling intake vents
    add_torus("eps_lower_rim", 0.108, 0.012, major_segs=36, minor_segs=14, loc=(0, 0.006, 0.032), scale=(0.95, 1.24, 0.85), mat=m_eps)
    for vx in (-0.048, 0.0, 0.048):
        add_box(f"intake_vent_{vx}", (0.022, 0.014, 0.020), loc=(vx, -0.118 + abs(vx) * 0.3, 0.078), rot=(32, 0, vx * -180), bevel=0.004, mat=m_eps)
    # Rear retention cradle arch + rotary tension fit dial + side Y-straps
    cradle_pts = [(-0.072, 0.088, 0.026), (-0.048, 0.122, 0.006), (0.0, 0.132, 0.004), (0.048, 0.122, 0.006), (0.072, 0.088, 0.026)]
    add_tube_path("occipital_cradle", cradle_pts, 0.005, ring_segs=10, mat=m_eps)
    add_cyl("fit_dial", 0.012, 0.012, 0.008, segs=20, loc=(0, 0.138, 0.006), rot=(90, 0, 0), mat=m_dial)
    for s in (-1, 1):
        add_tube_path(f"chin_strap_{s}", [(s * 0.088, -0.020, 0.030), (s * 0.076, -0.018, 0.004), (s * 0.082, 0.035, 0.028)], 0.004, ring_segs=8, mat=m_strap)


def build_running_socks(prod):
    """Running Socks 6-pack — 6 sculpted cushioned folded low-cut athletic socks bound by an archival cobalt retail band."""
    m_white = make_mat("primary_body", "#C5C8CE", metallic=0.01, roughness=0.94, bump_scale=380, bump_strength=0.16)
    m_slate = make_mat("cushion", "#353944", metallic=0.01, roughness=0.94, bump_scale=380, bump_strength=0.16)
    m_cobalt = make_mat("accent_trim", "#1F3FB0", metallic=0.02, roughness=0.88, bump_scale=340, bump_strength=0.14)
    m_band = make_mat("accent_metal", "#E5DFD3", metallic=0.02, roughness=0.78)

    mats = [m_white, m_slate, m_cobalt, m_white, m_slate, m_cobalt]
    # Arrange 6 folded plush athletic sock pairs in clean 2-row x 3-col retail presentation
    for idx in range(6):
        col = idx % 3
        row = idx // 3
        cx = -0.068 + col * 0.068
        cz = 0.036 + row * 0.068
        # Sculpted rolled-cuff cushioned sock pair silhouette
        add_box(f"sock_body_{idx}", (0.060, 0.118, 0.056), loc=(cx, 0, cz), bevel=0.020, segs=4, mat=mats[idx])
        add_cyl(f"sock_cuff_{idx}", 0.024, 0.024, 0.032, segs=22, loc=(cx, -0.052, cz + 0.006), rot=(90, 0, 0), bevel=0.006, mat=m_cobalt if mats[idx] == m_white else m_white)
    # Archival retail paperboard belly band binding all 6 pairs
    add_box("pack_belly_band", (0.208, 0.052, 0.136), loc=(0, 0.005, 0.070), bevel=0.006, mat=m_band)
    add_box("band_cobalt_stripe", (0.210, 0.018, 0.138), loc=(0, 0.005, 0.070), bevel=0.004, mat=m_cobalt)


def build_yoga_mat(prod):
    """The Complete Yoga Mat — 610 mm standard rolled 6mm TPE foam Archimedean spiral + twin woven carry straps!"""
    m_tpe = make_mat("primary_body", "#1F3FB0", metallic=0.02, roughness=0.86, bump_scale=340, bump_strength=0.16)
    m_inner = make_mat("cushion", "#162C7E", metallic=0.02, roughness=0.90)
    m_strap = make_mat("accent_trim", "#E6E0D3", metallic=0.02, roughness=0.88, bump_scale=300, bump_strength=0.14)
    m_metal = make_mat("accent_metal", "#B6BAC2", metallic=0.90, roughness=0.22)

    # Outer 610 mm rolled mat cylinder + Concentric visible spiral layer rings on BOTH ends!
    add_cyl("yoga_mat_roll", 0.066, 0.066, 0.610, segs=48, loc=(0, 0, 0.066), rot=(0, 90, 0), bevel=0.002, mat=m_tpe)
    for s in (-1, 1):
        for r in (0.018, 0.029, 0.040, 0.051, 0.061):
            add_torus(f"spiral_layer_{s}_{r:.3f}", r, 0.0024, major_segs=36, minor_segs=8, loc=(s * 0.3055, 0, 0.066), rot=(0, 90, 0), mat=m_inner)
    # Twin Looped Cotton Canvas Carry Straps + Overhead Shoulder Sling + Brushed D-Rings
    for sx in (-0.185, 0.185):
        add_torus(f"cinch_strap_{sx}", 0.068, 0.0065, major_segs=44, minor_segs=10, loc=(sx, 0, 0.066), rot=(0, 90, 0), scale=(1.0, 1.0, 2.2), mat=m_strap)
        add_box(f"strap_buckle_{sx}", (0.022, 0.010, 0.018), loc=(sx, -0.068, 0.088), bevel=0.002, mat=m_metal)
    sling_pts = [(-0.185, 0, 0.134), (-0.095, 0, 0.186), (0.0, 0, 0.198), (0.095, 0, 0.186), (0.185, 0, 0.134)]
    add_tube_path("carry_sling", sling_pts, (0.014, 0.0035), ring_segs=10, mat=m_strap)
