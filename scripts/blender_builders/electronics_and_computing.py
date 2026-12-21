"""
Bespoke Blender 5.2 3D Product Builders — Electronics (11), Laptops (3), Mobiles (3) = 17 Unique Models.
Every model is constructed at real-world 1:1 meter scale with distinct anatomy, materials, and named animation pivots.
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


def _ellipse_ring(cx, cy, z, rx, ry, n=28):
    return [(cx + rx * math.cos(2 * math.pi * i / n), cy + ry * math.sin(2 * math.pi * i / n), z) for i in range(n)]


def build_sony_headphones(prod):
    m_body = make_mat("primary_body", "#1E1F22", metallic=0.08, roughness=0.46)
    m_pad = make_mat("cushion", "#141518", metallic=0.03, roughness=0.78, bump_scale=180, bump_strength=0.05)
    m_metal = make_mat("accent_metal", "#8C9096", metallic=0.90, roughness=0.22)
    m_dark = make_mat("keys", "#0E0F12", metallic=0.22, roughness=0.44)

    # Wider contoured headband arch
    arch_pts = []
    arch_r = []
    pad_pts = []
    pad_r = []
    for i in range(25):
        t = i / 24.0
        ang = math.radians(10 + 160 * t)
        arch_pts.append((math.cos(ang) * 0.081, 0.0, 0.104 + math.sin(ang) * 0.088))
        crown_w = 0.0155 + 0.005 * math.sin(math.pi * t)
        arch_r.append((crown_w, 0.0075))
        if 3 <= i <= 21:
            pad_pts.append((math.cos(ang) * 0.075, 0.0, 0.101 + math.sin(ang) * 0.081))
            pad_r.append((crown_w * 0.92, 0.0082))
    add_tube_path("headband_shell", arch_pts, arch_r, ring_segs=20, mat=m_body)
    add_tube_path("headband_cushion", pad_pts, pad_r, ring_segs=18, mat=m_pad)

    for side in (-1, 1):
        # Stepless telescoping slider + signature WH-1000XM6 inward-folding metal hinge knuckle
        add_cyl(f"slider_{side}", 0.0075, 0.0082, 0.022, segs=24, loc=(side * 0.081, 0, 0.104), scale=(1.0, 1.45, 1.0), mat=m_metal)
        add_cyl(f"fold_knuckle_{side}", 0.0086, 0.0086, 0.020, segs=24, loc=(side * 0.083, 0, 0.088), rot=(90, 0, 0), mat=m_metal)
        add_box(f"yoke_stem_{side}", (0.009, 0.013, 0.036), loc=(side * 0.084, 0, 0.068), bevel=0.0028, mat=m_body)
        add_cyl(f"swivel_collar_{side}", 0.0065, 0.0065, 0.010, segs=20, loc=(side * 0.082, 0, 0.052), mat=m_metal)

        # Contoured oval earcup shell (~96 x 78 mm) + recessed capacitive outer plate + beamforming mic apertures
        add_cyl(f"earcup_shell_{side}", 0.047, 0.044, 0.024, segs=44, loc=(side * 0.074, 0, 0.046), rot=(0, 90, 0), scale=(1.0, 0.80, 1.0), bevel=0.0085, mat=m_body)
        add_cyl(f"earcup_face_{side}", 0.037, 0.037, 0.003, segs=36, loc=(side * 0.0865, 0, 0.046), rot=(0, 90, 0), scale=(1.0, 0.79, 1.0), mat=m_body)
        add_box(f"mic_top_{side}", (0.004, 0.010, 0.003), loc=(side * 0.081, 0, 0.081), bevel=0.0008, mat=m_metal)
        add_box(f"mic_fwd_{side}", (0.004, 0.003, 0.010), loc=(side * 0.081, -0.030, 0.046), bevel=0.0008, mat=m_metal)
        add_box(f"mic_aft_{side}", (0.004, 0.003, 0.010), loc=(side * 0.081, 0.030, 0.046), bevel=0.0008, mat=m_metal)

        # Plush oval memory-foam ear cushions + recessed acoustic scrim
        add_torus(f"earpad_{side}", 0.038, 0.0135, major_segs=44, minor_segs=20, loc=(side * 0.056, 0, 0.046), rot=(0, 90, 0), scale=(1.0, 0.79, 1.0), mat=m_pad)
        add_cyl(f"scrim_{side}", 0.031, 0.031, 0.003, segs=32, loc=(side * 0.062, 0, 0.046), rot=(0, 90, 0), scale=(1.0, 0.78, 1.0), mat=m_dark)

    # Left controls (Power/BT + NC/AMB + 3.5 mm stereo jack) & Right USB-C PD charging port
    add_cyl("btn_power", 0.0038, 0.0038, 0.003, segs=20, loc=(-0.074, 0.035, 0.024), rot=(90, 0, 0), mat=m_metal)
    add_box("btn_nc_amb", (0.004, 0.003, 0.011), loc=(-0.074, 0.029, 0.011), bevel=0.001, mat=m_metal)
    add_cyl("jack_35_ring", 0.0034, 0.0034, 0.003, segs=20, loc=(-0.074, 0.010, 0.001), mat=m_metal)
    add_box("usbc_port", (0.0045, 0.009, 0.003), loc=(0.074, 0.006, 0.001), bevel=0.0008, mat=m_dark)


def build_apple_watch(prod):
    # Apple Watch Series 10 46mm: 46 x 39 x 9.7 mm
    m_case = make_mat("primary_body", "#191A1E", metallic=0.92, roughness=0.14)
    m_glass = make_mat("screen_glass", "#0B1020", metallic=0.08, roughness=0.04, coat=1.0)
    m_strap = make_mat("strap", "#25272C", metallic=0.04, roughness=0.72)
    m_accent = make_mat("accent_trim", "#1F3FB0", metallic=0.45, roughness=0.22, emissive="#1F3FB0", emissive_strength=0.4)
    m_metal = make_mat("accent_metal", "#B6BAC2", metallic=0.90, roughness=0.20)

    # Contoured sport band loop standing naturally upright
    band_pts = []
    for i in range(36):
        t = i / 36.0
        ang = 2 * math.pi * t
        y = math.cos(ang) * 0.029
        z = 0.032 + math.sin(ang) * 0.026
        band_pts.append((0.0, y, z))
    add_tube_path("sport_band_loop", band_pts, (0.0115, 0.0024), ring_segs=14, closed=True, mat=m_strap)
    add_cyl("pin_clasp", 0.0042, 0.0042, 0.0055, segs=20, loc=(0, 0, 0.004), mat=m_metal)

    # Sleek 9.7 mm thin rounded rectangular watch body on front of loop
    add_box("watch_case", (0.039, 0.0097, 0.046), loc=(0, -0.029, 0.034), bevel=0.0045, segs=4, mat=m_case)
    add_box("watch_glass", (0.0355, 0.0022, 0.0425), loc=(0, -0.0338, 0.034), bevel=0.0018, segs=3, mat=m_glass)
    add_torus("dial_ring", 0.0105, 0.0009, major_segs=36, minor_segs=10, loc=(0, -0.0351, 0.034), rot=(90, 0, 0), mat=m_accent)
    add_cyl("sensor_dome", 0.0125, 0.0085, 0.0025, segs=28, loc=(0, -0.0235, 0.034), rot=(90, 0, 0), mat=m_glass)
    add_cyl("digital_crown", 0.0042, 0.0042, 0.0045, segs=24, loc=(0.0215, -0.029, 0.042), rot=(0, 90, 0), mat=m_case)
    add_box("side_button", (0.0022, 0.0038, 0.0125), loc=(0.020, -0.029, 0.024), bevel=0.0007, mat=m_case)


def build_round_smartwatch(prod):
    # Smartwatch Series 8: distinct 44 mm circular stainless steel chronograph
    m_case = make_mat("primary_body", "#34373D", metallic=0.88, roughness=0.24)
    m_bezel = make_mat("accent_metal", "#C9CCD1", metallic=0.92, roughness=0.18)
    m_glass = make_mat("screen_glass", "#0E162B", metallic=0.10, roughness=0.05, coat=1.0)
    m_strap = make_mat("strap", "#2A3548", metallic=0.05, roughness=0.76)
    m_tick = make_mat("accent_trim", "#1F3FB0", metallic=0.4, roughness=0.25)

    band_pts = [(0.0, math.cos(2 * math.pi * i / 36) * 0.030, 0.033 + math.sin(2 * math.pi * i / 36) * 0.027) for i in range(36)]
    add_tube_path("round_watch_band", band_pts, (0.011, 0.0028), ring_segs=14, closed=True, mat=m_strap)
    add_box("watch_buckle", (0.024, 0.012, 0.005), loc=(0, 0, 0.004), bevel=0.001, mat=m_bezel)

    # Distinct circular 44 mm chassis + stepped chronograph bezel + 4 sculpted lugs + dual pushers
    add_cyl("round_chassis", 0.022, 0.022, 0.0114, segs=44, loc=(0, -0.030, 0.035), rot=(90, 0, 0), bevel=0.002, mat=m_case)
    add_torus("chrono_bezel", 0.020, 0.0022, major_segs=44, minor_segs=14, loc=(0, -0.0355, 0.035), rot=(90, 0, 0), mat=m_bezel)
    add_cyl("round_screen", 0.0182, 0.0182, 0.0018, segs=40, loc=(0, -0.0358, 0.035), rot=(90, 0, 0), mat=m_glass)
    add_torus("cobalt_dial_ring", 0.0145, 0.0007, major_segs=40, minor_segs=10, loc=(0, -0.0368, 0.035), rot=(90, 0, 0), mat=m_tick)
    for sx in (-1, 1):
        for sz in (-1, 1):
            add_box(f"lug_{sx}_{sz}", (0.005, 0.008, 0.011), loc=(sx * 0.0115, -0.029, 0.035 + sz * 0.0225), bevel=0.0012, mat=m_case)
    add_cyl("pusher_top", 0.0032, 0.0032, 0.005, segs=18, loc=(0.0235, -0.030, 0.044), rot=(0, 90, 0), mat=m_bezel)
    add_cyl("pusher_bot", 0.0032, 0.0032, 0.005, segs=18, loc=(0.0235, -0.030, 0.026), rot=(0, 90, 0), mat=m_bezel)


def build_echo_dot(prod):
    # Amazon Echo Dot 5th Gen: 100 x 100 x 89 mm truncated woven sphere + bottom glowing ring
    m_fabric = make_mat("primary_body", "#2C2F36", metallic=0.04, roughness=0.88, bump_scale=260, bump_strength=0.14)
    m_base = make_mat("accent_metal", "#18191D", metallic=0.10, roughness=0.45)
    m_led = make_mat("accent_trim", "#2E78FF", metallic=0.05, roughness=0.15, emissive="#2568FF", emissive_strength=2.2)
    m_btn = make_mat("keys", "#4A4E58", metallic=0.12, roughness=0.52)

    # Truncated spherical body (radius 50 mm, flat bottom at z=0)
    add_sphere("echo_sphere", 0.050, segs=48, rings=32, loc=(0, 0, 0.039), scale=(1.0, 1.0, 0.96), mat=m_fabric)
    add_cyl("echo_lower_base", 0.043, 0.048, 0.016, segs=44, loc=(0, 0, 0.008), bevel=0.003, mat=m_base)
    add_torus("led_halo_ring", 0.0445, 0.0018, major_segs=48, minor_segs=12, loc=(0, 0, 0.0035), mat=m_led)
    # 4 top tactile buttons (+, -, mute, action)
    for nm, pos in [("btn_plus", (0, -0.018, 0.086)), ("btn_minus", (0, 0.018, 0.086)), ("btn_mute", (-0.018, 0, 0.086)), ("btn_act", (0.018, 0, 0.086))]:
        add_cyl(nm, 0.0042, 0.0042, 0.0025, segs=18, loc=pos, mat=m_btn)
    add_cyl("dc_jack", 0.004, 0.004, 0.004, segs=16, loc=(0, 0.046, 0.015), rot=(90, 0, 0), mat=m_btn)


def build_jbl_speaker(prod):
    # JBL Charge 5: 223 x 96.5 x 94 mm tapered horizontal fabric drum + exposed dual passive bass radiators
    m_fabric = make_mat("primary_body", "#23252A", metallic=0.08, roughness=0.84, bump_scale=220, bump_strength=0.16)
    m_rubber = make_mat("cushion", "#16171A", metallic=0.06, roughness=0.72)
    m_radiator = make_mat("accent_metal", "#30343D", metallic=0.55, roughness=0.32)
    m_accent = make_mat("accent_trim", "#E04E2A", metallic=0.12, roughness=0.40)

    # Tapered horizontal acoustic cylinder lofted along X (-0.1115 .. +0.1115)
    secs = []
    for i in range(13):
        t = i / 12.0
        x = -0.104 + 0.208 * t
        bulge = 1.0 - 0.14 * ((t - 0.5) * 2) ** 2
        r = 0.048 * bulge
        secs.append([(x, r * math.cos(2 * math.pi * j / 36), 0.049 + r * math.sin(2 * math.pi * j / 36)) for j in range(36)])
    add_loft("jbl_fabric_drum", secs, closed_ring=True, cap_ends=True, mat=m_fabric, subsurf=1)

    # End rubberized bumpers & recessed oscillating passive bass radiators
    for s in (-1, 1):
        add_torus(f"bumper_{s}", 0.041, 0.007, major_segs=36, minor_segs=16, loc=(s * 0.106, 0, 0.049), rot=(0, 90, 0), mat=m_rubber)
        add_cyl(f"radiator_{s}", 0.036, 0.030, 0.008, segs=36, loc=(s * 0.105, 0, 0.049), rot=(0, 90 * s, 0), mat=m_radiator)
        add_cyl(f"rad_cap_{s}", 0.015, 0.015, 0.003, segs=24, loc=(s * 0.108, 0, 0.049), rot=(0, 90, 0), mat=m_accent)

    # Bottom flat silicone stability foot + front badge plate + top raised control buttons
    add_box("bottom_foot", (0.138, 0.042, 0.008), loc=(0, 0, 0.004), bevel=0.003, mat=m_rubber)
    add_box("front_badge", (0.048, 0.004, 0.024), loc=(0, -0.048, 0.050), bevel=0.001, mat=m_accent)
    for idx, bx in enumerate([-0.052, -0.032, -0.010, 0.010, 0.032, 0.052]):
        add_cyl(f"ctrl_btn_{idx}", 0.0055, 0.0055, 0.0035, segs=18, loc=(bx, -0.008, 0.096), mat=m_rubber)


def build_mirrorless_camera(prod):
    # Canon EOS Pro Mirrorless (R5 class): 138.5 x 97.5 x 88 mm body + attached RF telephoto lens
    m_body = make_mat("primary_body", "#1E1F23", metallic=0.32, roughness=0.44, bump_scale=180, bump_strength=0.06)
    m_grip = make_mat("cushion", "#141518", metallic=0.06, roughness=0.76, bump_scale=300, bump_strength=0.14)
    m_metal = make_mat("accent_metal", "#A8ACB4", metallic=0.90, roughness=0.22)
    m_glass = make_mat("screen_glass", "#0B162C", metallic=0.16, roughness=0.04, coat=1.0)
    m_red = make_mat("accent_trim", "#B82222", metallic=0.25, roughness=0.30)

    # Main magnesium body + ergonomic deep right handgrip + EVF pentaprism hump
    add_box("cam_chassis", (0.1385, 0.058, 0.082), loc=(0, 0.015, 0.041), bevel=0.007, segs=4, mat=m_body)
    add_cyl("right_grip", 0.022, 0.020, 0.080, segs=28, loc=(0.054, -0.018, 0.041), scale=(0.95, 1.25, 1.0), bevel=0.006, mat=m_grip)
    add_box("evf_hump", (0.052, 0.056, 0.028), loc=(-0.004, 0.016, 0.088), bevel=0.006, segs=3, mat=m_body)
    add_box("hot_shoe", (0.022, 0.022, 0.004), loc=(-0.004, 0.014, 0.103), mat=m_metal)
    add_box("rear_lcd", (0.078, 0.004, 0.054), loc=(-0.014, 0.045, 0.038), bevel=0.001, mat=m_glass)
    add_box("evf_eyecup", (0.032, 0.016, 0.022), loc=(-0.004, 0.048, 0.084), bevel=0.004, mat=m_grip)

    # Top dials & slanted shutter button
    add_cyl("mode_dial", 0.012, 0.012, 0.010, segs=28, loc=(-0.044, 0.012, 0.086), mat=m_body)
    add_cyl("ctrl_dial", 0.010, 0.010, 0.008, segs=24, loc=(0.036, 0.016, 0.085), mat=m_body)
    add_cyl("shutter_btn", 0.0055, 0.0055, 0.006, segs=20, loc=(0.054, -0.022, 0.082), rot=(22, 0, 0), mat=m_metal)

    # Attached RF Telephoto Lens Barrel + Chrome Mount + Red L-Series Ring + Optical Glass
    add_cyl("lens_mount", 0.034, 0.034, 0.007, segs=40, loc=(-0.004, -0.016, 0.043), rot=(90, 0, 0), mat=m_metal)
    add_cyl("lens_barrel_rear", 0.037, 0.039, 0.036, segs=44, loc=(-0.004, -0.036, 0.043), rot=(90, 0, 0), bevel=0.002, mat=m_body)
    add_cyl("lens_zoom_grip", 0.0405, 0.0405, 0.026, segs=44, loc=(-0.004, -0.064, 0.043), rot=(90, 0, 0), mat=m_grip)
    add_cyl("lens_front_barrel", 0.039, 0.038, 0.024, segs=44, loc=(-0.004, -0.086, 0.043), rot=(90, 0, 0), bevel=0.002, mat=m_body)
    add_torus("canon_red_ring", 0.0392, 0.0014, major_segs=44, minor_segs=10, loc=(-0.004, -0.091, 0.043), rot=(90, 0, 0), mat=m_red)
    add_sphere("front_optical_glass", 0.033, segs=36, rings=20, loc=(-0.004, -0.089, 0.043), scale=(1.0, 0.25, 1.0), mat=m_glass)


def build_mx_master_mouse(prod):
    # Logitech MX Master 3S: 84.3 W x 124.9 L x 51.0 H mm (ergonomic palm + flared thumb wing + spinning MagSpeed wheel!)
    m_shell = make_mat("primary_body", "#2B2D32", metallic=0.10, roughness=0.56)
    m_thumb = make_mat("cushion", "#202227", metallic=0.06, roughness=0.72, bump_scale=220, bump_strength=0.10)
    m_steel = make_mat("accent_metal", "#C7CCD2", metallic=0.94, roughness=0.18)
    m_skate = make_mat("keys", "#111216", metallic=0.05, roughness=0.28)

    # Lofted asymmetric sculpted ergonomic body along Y (-0.0625 front .. +0.0625 rear)
    profile = [
        (-0.062, 0.021, 0.012, 0.005, 0.000),
        (-0.042, 0.032, 0.025, 0.013, -0.003),
        (-0.018, 0.038, 0.038, 0.022, -0.006),
        (0.008, 0.041, 0.050, 0.026, -0.007),
        (0.034, 0.038, 0.043, 0.023, -0.004),
        (0.054, 0.029, 0.026, 0.015, -0.001),
        (0.0625, 0.016, 0.012, 0.007, 0.000),
    ]
    secs = []
    for y, rx, h_top, h_mid, x_off in profile:
        ring = []
        for j in range(28):
            a = 2 * math.pi * j / 28
            ca, sa = math.cos(a), math.sin(a)
            x = x_off + rx * ca
            if sa >= 0:
                # Asymmetric ergonomic right-handed tilt (higher on left inner knuckle!)
                tilt = max(0.0, -ca * 0.008)
                z = 0.004 + (h_top - 0.004) * (sa ** 0.72) + tilt * sa
            else:
                z = 0.004 + 0.003 * sa
            ring.append((x, y, max(0.001, z)))
        secs.append(ring)
    add_loft("mx_ergo_shell", secs, closed_ring=True, cap_ends=True, mat=m_shell, subsurf=1)

    # Flared left thumb-rest wing
    add_box("thumb_wing", (0.020, 0.062, 0.010), loc=(-0.035, 0.004, 0.006), rot=(0, -14, 10), bevel=0.004, mat=m_thumb)
    # Spinning CNC stainless-steel MagSpeed scroll wheel inside pivot!
    wheel_piv = create_pivot("scroll_wheel_pivot", loc=(-0.002, -0.035, 0.031))
    add_cyl("scroll_wheel", 0.0115, 0.0115, 0.0075, segs=32, rot=(0, 90, 0), bevel=0.0012, mat=m_steel, parent=wheel_piv)
    # Horizontal aluminum thumb wheel + Back/Forward buttons + mode shift
    add_cyl("thumb_wheel", 0.0052, 0.0052, 0.016, segs=24, loc=(-0.034, -0.010, 0.024), rot=(90, 0, 8), mat=m_steel)
    add_box("btn_back", (0.004, 0.012, 0.005), loc=(-0.034, 0.006, 0.022), bevel=0.001, mat=m_steel)
    add_box("btn_fwd", (0.004, 0.012, 0.005), loc=(-0.034, -0.024, 0.022), bevel=0.001, mat=m_steel)
    add_box("btn_mode", (0.006, 0.010, 0.004), loc=(-0.002, -0.014, 0.043), bevel=0.001, mat=m_thumb)
    add_box("usbc_front", (0.009, 0.004, 0.004), loc=(-0.002, -0.062, 0.008), mat=m_skate)
    add_box("sensor_window", (0.014, 0.018, 0.002), loc=(0, 0.0, 0.001), mat=m_skate)


def build_anc_earbuds(prod):
    # Noise Cancelling Earbuds: pebble charging case with articulated hinged lid + 2 sculpted stem earbuds inside!
    m_case = make_mat("primary_body", "#2C3039", metallic=0.14, roughness=0.26, coat=0.7)
    m_inner = make_mat("accent_metal", "#1A1D24", metallic=0.16, roughness=0.42)
    m_bud = make_mat("bud_shell", "#E6E4DE", metallic=0.08, roughness=0.20, coat=0.7)
    m_tip = make_mat("cushion", "#9CA2AE", metallic=0.02, roughness=0.72)
    m_metal = make_mat("accent_trim", "#AEB4BE", metallic=0.92, roughness=0.20)
    m_dark = make_mat("keys", "#15171C", metallic=0.2, roughness=0.4)

    # Sculpted rounded pebble charging case tub (~62 x 26 x 34 mm) via smooth superellipse loft
    def pebble_secs(z0, z1, rx, ry):
        out = []
        for k in range(5):
            t = k / 4.0
            z = z0 + (z1 - z0) * t
            taper = 0.86 + 0.14 * math.sin(math.pi * (0.15 + 0.70 * t))
            ring = []
            for j in range(32):
                a = 2 * math.pi * j / 32
                ca, sa = math.cos(a), math.sin(a)
                x = math.copysign(abs(ca) ** 0.62, ca) * rx * taper
                y = math.copysign(abs(sa) ** 0.62, sa) * ry * taper
                ring.append((x, y, z))
            out.append(ring)
        return out

    add_loft("case_lower", pebble_secs(0.002, 0.034, 0.031, 0.013), closed_ring=True, cap_ends=True, mat=m_case, subsurf=1)
    add_cyl("case_cradle_deck", 0.025, 0.025, 0.003, segs=32, loc=(0, 0, 0.0335), scale=(1.0, 0.42, 1.0), mat=m_inner)
    add_box("hinge_bar", (0.022, 0.004, 0.0045), loc=(0, 0.0125, 0.034), mat=m_metal)
    add_cyl("led_dot", 0.0014, 0.0014, 0.002, segs=12, loc=(0, -0.0128, 0.023), rot=(90, 0, 0), mat=make_mat("led_g", "#1F6B43", emissive="#25A35E", emissive_strength=2.2))

    # Articulated Open Hinged Pebble Case Lid (for live open/close animation!)
    lid_piv = create_pivot("case_lid_pivot", loc=(0, 0.012, 0.034), rot=(-74, 0, 0))
    lid_secs = [[(x, y - 0.012, z) for (x, y, z) in ring] for ring in pebble_secs(0.0, 0.016, 0.0305, 0.0128)]
    add_loft("case_lid", lid_secs, closed_ring=True, cap_ends=True, mat=m_case, parent=lid_piv, subsurf=1)

    # Two sculpted contrast pearl-white stem ANC earbuds seated visibly upright in dark cradles
    for s in (-1, 1):
        add_cyl(f"bud_stem_{s}", 0.0032, 0.0026, 0.024, segs=20, loc=(s * 0.014, 0.0, 0.038), rot=(8, s * 10, 0), mat=m_bud)
        add_sphere(f"bud_head_{s}", 0.0078, segs=24, rings=16, loc=(s * 0.016, -0.002, 0.050), scale=(1.15, 0.92, 0.96), mat=m_bud)
        add_cyl(f"bud_nozzle_{s}", 0.0055, 0.0032, 0.007, segs=20, loc=(s * 0.022, -0.006, 0.051), rot=(0, s * 78, -22 * s), mat=m_tip)
        add_box(f"bud_vent_{s}", (0.002, 0.004, 0.005), loc=(s * 0.014, 0.003, 0.051), mat=m_dark)


def build_mini_projector(prod):
    # ViewSonic M1 mini: 110 x 104 x 27 mm pocket projector + recessed glass lens + folding stand + vents
    m_body = make_mat("primary_body", "#C9CDD2", metallic=0.65, roughness=0.30)
    m_slate = make_mat("accent_metal", "#2E323A", metallic=0.25, roughness=0.46)
    m_glass = make_mat("screen_glass", "#0E1D42", metallic=0.20, roughness=0.04, coat=1.0)
    m_cobalt = make_mat("accent_trim", "#1F3FB0", metallic=0.45, roughness=0.30)

    add_box("proj_body", (0.110, 0.104, 0.027), loc=(0, 0, 0.019), bevel=0.005, segs=4, mat=m_body)
    add_box("top_plate", (0.096, 0.090, 0.003), loc=(0, 0, 0.0325), bevel=0.003, mat=m_cobalt)
    # Recessed projection optical lens barrel on front
    add_cyl("lens_housing", 0.011, 0.011, 0.008, segs=32, loc=(-0.022, -0.052, 0.019), rot=(90, 0, 0), mat=m_slate)
    add_sphere("lens_glass", 0.0085, segs=24, rings=14, loc=(-0.022, -0.055, 0.019), scale=(1, 0.3, 1), mat=m_glass)
    # Acoustic speaker perforations & cooling grille bars
    for i in range(6):
        add_box(f"vent_l_{i}", (0.002, 0.005, 0.014), loc=(-0.0555, -0.024 + i * 0.010, 0.019), mat=m_slate)
        add_box(f"vent_r_{i}", (0.002, 0.005, 0.014), loc=(0.0555, -0.024 + i * 0.010, 0.019), mat=m_slate)
    # Swiveling kickstand arm below chassis
    add_box("kickstand_bar", (0.088, 0.010, 0.006), loc=(0, 0.022, 0.004), rot=(14, 0, 0), bevel=0.002, mat=m_slate)
    add_box("focus_wheel", (0.005, 0.014, 0.008), loc=(-0.0555, -0.038, 0.019), bevel=0.001, mat=m_slate)
    add_box("hdmi_port", (0.014, 0.004, 0.006), loc=(0.018, 0.052, 0.018), mat=m_slate)
    add_box("usbc_in", (0.009, 0.004, 0.004), loc=(-0.008, 0.052, 0.018), mat=m_slate)


def build_qled_tv(prod):
    # Samsung 55-inch QLED Smart TV: 1232.1 x 249.1 x 773.8 mm w/ stand
    m_frame = make_mat("primary_body", "#24262B", metallic=0.52, roughness=0.32)
    m_screen = make_mat("screen_glass", "#0B1228", metallic=0.08, roughness=0.05, coat=1.0)
    m_stand = make_mat("accent_metal", "#383C44", metallic=0.72, roughness=0.28)

    add_box("tv_bezel", (1.2321, 0.0257, 0.7083), loc=(0, 0, 0.420), bevel=0.004, segs=3, mat=m_frame)
    add_box("tv_qled_panel", (1.216, 0.004, 0.692), loc=(0, -0.012, 0.422), mat=m_screen)
    # Rear sculpted AirSlim electronics bulge + VESA 200x200 bosses
    add_box("rear_pack", (0.76, 0.014, 0.44), loc=(0, 0.016, 0.36), bevel=0.006, mat=m_frame)
    for sx in (-0.10, 0.10):
        for sz in (0.30, 0.50):
            add_cyl(f"vesa_{sx}_{sz}", 0.007, 0.007, 0.006, segs=16, loc=(sx, 0.024, sz), rot=(90, 0, 0), mat=m_stand)
    # Twin architectural blade stand feet (249.1 mm depth)
    for sx in (-0.42, 0.42):
        add_box(f"stand_neck_{sx}", (0.028, 0.036, 0.072), loc=(sx, 0.0, 0.044), bevel=0.003, mat=m_stand)
        add_box(f"stand_blade_{sx}", (0.030, 0.2491, 0.012), loc=(sx, -0.010, 0.006), bevel=0.004, mat=m_stand)


def build_charging_pad(prod):
    # Anker PowerWave Pad: 96 x 96 x 12.2 mm chamfered aluminum & silicone Qi pad
    m_body = make_mat("primary_body", "#222428", metallic=0.24, roughness=0.48)
    m_ring = make_mat("cushion", "#16171B", metallic=0.04, roughness=0.82)
    m_metal = make_mat("accent_metal", "#8C9199", metallic=0.88, roughness=0.22)
    m_led = make_mat("accent_trim", "#1F3FB0", emissive="#1F3FB0", emissive_strength=1.8)

    add_cyl("pad_puck", 0.048, 0.046, 0.0122, segs=56, loc=(0, 0, 0.0061), bevel=0.003, mat=m_body)
    add_torus("chamfer_trim", 0.0468, 0.0012, major_segs=56, minor_segs=10, loc=(0, 0, 0.0112), mat=m_metal)
    add_torus("silicone_grip_ring", 0.029, 0.0022, major_segs=48, minor_segs=14, loc=(0, 0, 0.0124), mat=m_ring)
    add_box("usbc_rear", (0.010, 0.004, 0.0045), loc=(0, 0.047, 0.0055), mat=m_ring)
    add_cyl("status_led", 0.0016, 0.0016, 0.002, segs=14, loc=(0, -0.047, 0.0055), rot=(90, 0, 0), mat=m_led)


# ===================== LAPTOPS (3 UNIQUE MODELS) =====================
def _build_laptop_common(w, d, base_h, lid_h, primary_hex, deck_hex, has_notch=False, has_numpad=False, has_side_speakers=False):
    m_body = make_mat("primary_body", primary_hex, metallic=0.88, roughness=0.24)
    m_deck = make_mat("accent_metal", deck_hex, metallic=0.25 if deck_hex == "#181A1E" else 0.80, roughness=0.45 if deck_hex == "#181A1E" else 0.26)
    m_keys = make_mat("keys", "#15171B", metallic=0.10, roughness=0.56)
    m_glass = make_mat("screen_glass", "#0D1630", metallic=0.08, roughness=0.05, coat=1.0)
    m_hinge = make_mat("hinge_mat", "#1A1C20", metallic=0.35, roughness=0.38)

    add_box("base_chassis", (w, d, base_h), loc=(0, 0, base_h * 0.5 + 0.0015), bevel=min(0.003, base_h * 0.35), segs=3, mat=m_body)
    if deck_hex != primary_hex:
        add_box("deck_inlay", (w - 0.008, d - 0.008, 0.0012), loc=(0, 0, base_h + 0.0014), bevel=0.001, mat=m_deck)

    # 4 low-profile rubber feet + front thumb scoop
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_cyl(f"foot_{sx}_{sy}", 0.009, 0.009, 0.0015, segs=18, loc=(sx * (w * 0.40), sy * (d * 0.38), 0.00075), mat=m_keys)
    add_box("thumb_scoop", (0.044, 0.003, 0.0025), loc=(0, -d * 0.5, base_h + 0.0005), mat=m_hinge)

    # Keyboard well & sculpted rows
    kb_w = w * (0.86 if has_numpad else 0.82 if not has_side_speakers else 0.72)
    kb_x = -0.006 if has_numpad else 0.0
    add_box("kb_well", (kb_w, d * 0.47, 0.0012), loc=(kb_x, d * 0.09, base_h + 0.0020), mat=m_keys)
    for r in range(6):
        ry = d * 0.275 - r * (d * 0.075)
        rw = kb_w * (0.94 if not has_numpad else 0.76)
        rx = kb_x - (kb_w * 0.10 if has_numpad else 0.0)
        add_box(f"key_row_{r}", (rw, d * 0.056, 0.0016), loc=(rx, ry, base_h + 0.0028), bevel=0.0005, mat=m_keys)
        if has_numpad:
            add_box(f"numpad_row_{r}", (kb_w * 0.18, d * 0.056, 0.0016), loc=(kb_x + kb_w * 0.39, ry, base_h + 0.0028), bevel=0.0005, mat=m_keys)

    if has_side_speakers:
        for sx in (-1, 1):
            add_box(f"spk_grille_{sx}", (w * 0.08, d * 0.46, 0.0008), loc=(sx * (w * 0.42), d * 0.09, base_h + 0.0022), mat=m_hinge)
    elif has_numpad:
        add_box("bo_speaker_bar", (w * 0.82, 0.014, 0.0009), loc=(0, d * 0.38, base_h + 0.0022), mat=m_hinge)

    # Centered or slightly left-aligned Force Touch / precision trackpad
    tp_x = -0.022 if has_numpad else 0.0
    add_box("trackpad", (w * 0.40, d * 0.35, 0.0010), loc=(tp_x, -d * 0.31, base_h + 0.0021), bevel=0.001, mat=m_deck)

    # Rear Clutch Hinge + Articulated Display Lid Pivot (for smooth live lid opening/closing!)
    hinge_y = d * 0.47
    hinge_z = base_h + 0.002
    add_cyl("clutch_hinge", 0.0045, 0.0045, w * 0.74, segs=22, loc=(0, hinge_y, hinge_z), rot=(0, 90, 0), mat=m_hinge)

    lid_piv = create_pivot("lid_pivot", loc=(0, hinge_y, hinge_z), rot=(-16, 0, 0))
    lid_h_span = d * 0.96
    add_box("lid", (w, lid_h, lid_h_span), loc=(0, 0, lid_h_span * 0.5), bevel=0.0015, segs=2, mat=m_body, parent=lid_piv)
    add_box("bezel", (w - 0.006, 0.0015, lid_h_span - 0.006), loc=(0, -lid_h * 0.5 - 0.0004, lid_h_span * 0.5), mat=m_keys, parent=lid_piv)
    add_box("display", (w - 0.014, 0.0012, lid_h_span - 0.018), loc=(0, -lid_h * 0.5 - 0.0010, lid_h_span * 0.5 + 0.002), mat=m_glass, parent=lid_piv)
    if has_notch:
        add_box("notch", (0.036, 0.0018, 0.0085), loc=(0, -lid_h * 0.5 - 0.0012, lid_h_span - 0.010), mat=m_keys, parent=lid_piv)
    else:
        add_cyl("webcam_dot", 0.0022, 0.0022, 0.0018, segs=14, loc=(0, -lid_h * 0.5 - 0.0011, lid_h_span - 0.006), rot=(90, 0, 0), mat=m_glass, parent=lid_piv)
    return m_keys, m_hinge


def build_macbook_air_m4(prod):
    # 304.1 x 215.0 x 11.3 mm (base 7.5 mm + lid 3.8 mm)
    m_keys, _ = _build_laptop_common(0.3041, 0.2150, 0.0075, 0.0038, "#C6D5E3", "#C6D5E3", has_notch=True)
    # Left MagSafe 3 + 2x TB4, Right 3.5mm jack
    add_box("port_magsafe", (0.002, 0.015, 0.0038), loc=(-0.152, 0.072, 0.0052), mat=m_keys)
    add_box("port_tb1", (0.002, 0.009, 0.003), loc=(-0.152, 0.052, 0.0052), mat=m_keys)
    add_box("port_tb2", (0.002, 0.009, 0.003), loc=(-0.152, 0.036, 0.0052), mat=m_keys)
    add_cyl("port_jack", 0.0021, 0.0021, 0.002, segs=16, loc=(0.152, 0.064, 0.0052), rot=(0, 90, 0), mat=m_keys)
    add_torus("touch_id_ring", 0.0042, 0.0005, major_segs=24, minor_segs=8, loc=(0.118, 0.059, 0.0112), mat=make_mat("tid", "#7B808A", metallic=0.85, roughness=0.22))


def build_dell_xps_15(prod):
    # Dell XPS 15 (9530): 344.7 x 230.1 x 18.0 mm — Platinum Silver CNC + Carbon-Fiber Black Deck + Dual Side Speaker Grilles
    m_keys, _ = _build_laptop_common(0.3447, 0.2301, 0.0122, 0.0058, "#C9CDD2", "#181A1E", has_side_speakers=True)
    add_box("xps_tb1", (0.0025, 0.010, 0.0034), loc=(-0.1725, 0.065, 0.0078), mat=m_keys)
    add_box("xps_tb2", (0.0025, 0.010, 0.0034), loc=(-0.1725, 0.046, 0.0078), mat=m_keys)
    add_box("xps_sd_slot", (0.0025, 0.026, 0.0032), loc=(0.1725, 0.058, 0.0078), mat=m_keys)
    add_box("xps_usbc_r", (0.0025, 0.010, 0.0034), loc=(0.1725, 0.032, 0.0078), mat=m_keys)
    add_cyl("xps_jack", 0.0022, 0.0022, 0.0025, segs=16, loc=(0.1725, 0.014, 0.0078), rot=(0, 90, 0), mat=m_keys)


def build_hp_pavilion_15(prod):
    # HP Pavilion 15: 360.2 x 234.0 x 17.9 mm — Natural Silver + Full Numeric Keypad + Top B&O Speaker Bar + HDMI/USB-A
    m_keys, _ = _build_laptop_common(0.3602, 0.2340, 0.0124, 0.0055, "#D4D7DC", "#D4D7DC", has_numpad=True)
    add_box("hp_hdmi", (0.0025, 0.016, 0.0052), loc=(-0.1802, 0.068, 0.008), mat=m_keys)
    add_box("hp_usba_l", (0.0025, 0.014, 0.0055), loc=(-0.1802, 0.044, 0.008), mat=m_keys)
    add_box("hp_usbc_l", (0.0025, 0.010, 0.0034), loc=(-0.1802, 0.024, 0.008), mat=m_keys)
    add_box("hp_usba_r", (0.0025, 0.014, 0.0055), loc=(0.1802, 0.056, 0.008), mat=m_keys)
    add_cyl("hp_jack", 0.0022, 0.0022, 0.0025, segs=16, loc=(0.1802, 0.034, 0.008), rot=(0, 90, 0), mat=m_keys)


# ===================== MOBILES (3 UNIQUE FLAGSHIPS) =====================
def build_iphone_16_pro(prod):
    # Exact Apple iPhone 16 Pro: 71.5 W x 8.25 D x 149.6 H mm
    m_ti = make_mat("primary_body", "#9A9389", metallic=0.86, roughness=0.28)
    m_back = make_mat("cushion", "#8D867C", metallic=0.10, roughness=0.46)
    m_glass = make_mat("screen_glass", "#0B1328", metallic=0.06, roughness=0.08, coat=0.9)
    m_lens = make_mat("keys", "#0E1015", metallic=0.35, roughness=0.08)
    m_island = make_mat("accent_metal", "#7B746B", metallic=0.32, roughness=0.28)

    add_box("ti_frame", (0.0715, 0.00825, 0.1496), loc=(0, 0, 0.0748), bevel=0.0036, segs=4, mat=m_ti)
    add_box("rear_glass", (0.0672, 0.0010, 0.1452), loc=(0, 0.0040, 0.0748), bevel=0.002, mat=m_back)
    add_box("front_oled", (0.0666, 0.0012, 0.1444), loc=(0, -0.0040, 0.0748), bevel=0.0018, mat=m_glass)
    add_box("dynamic_island", (0.0182, 0.0010, 0.0054), loc=(0, -0.0047, 0.1375), bevel=0.0015, mat=m_lens)
    # Triangular Pro Triple-Camera Plateau + LiDAR + Flash
    add_box("cam_plateau", (0.0355, 0.0024, 0.0368), loc=(-0.0142, 0.0052, 0.123), bevel=0.0022, mat=m_island)
    for idx, (lx, lz) in enumerate([(-0.0228, 0.132), (-0.0228, 0.114), (-0.0056, 0.123)]):
        add_cyl(f"lens_ring_{idx}", 0.0074, 0.0074, 0.0036, segs=32, loc=(lx, 0.0072, lz), rot=(90, 0, 0), mat=m_ti)
        add_cyl(f"lens_glass_{idx}", 0.0052, 0.0052, 0.0040, segs=24, loc=(lx, 0.0074, lz), rot=(90, 0, 0), mat=m_lens)
    add_cyl("flash", 0.0029, 0.0029, 0.0022, segs=18, loc=(-0.0056, 0.0064, 0.135), rot=(90, 0, 0), mat=make_mat("fl", "#F5F0E4", roughness=0.2))
    add_cyl("lidar", 0.0029, 0.0029, 0.0022, segs=18, loc=(-0.0056, 0.0064, 0.111), rot=(90, 0, 0), mat=m_lens)
    # Right Side Button + Flush Sapphire Camera Control; Left Action + Vol; Bottom USB-C
    add_box("btn_pwr", (0.0018, 0.0026, 0.0185), loc=(0.0362, 0, 0.094), bevel=0.0005, mat=m_ti)
    add_box("btn_cam_ctrl", (0.0012, 0.0028, 0.0138), loc=(0.0359, 0, 0.046), bevel=0.0004, mat=m_lens)
    add_box("btn_action", (0.0018, 0.0026, 0.0078), loc=(-0.0362, 0, 0.116), bevel=0.0005, mat=m_ti)
    add_box("btn_vol_up", (0.0018, 0.0026, 0.0128), loc=(-0.0362, 0, 0.100), bevel=0.0005, mat=m_ti)
    add_box("btn_vol_dn", (0.0018, 0.0026, 0.0128), loc=(-0.0362, 0, 0.084), bevel=0.0005, mat=m_ti)
    add_box("usbc_bottom", (0.0088, 0.003, 0.0018), loc=(0, 0, 0.0008), mat=m_lens)


def build_galaxy_s25_ultra(prod):
    # Exact Samsung Galaxy S25 Ultra: 77.6 W x 8.2 D x 162.8 H mm (squared Titanium + 5 floating lens rings + S-Pen!)
    m_ti = make_mat("primary_body", "#8F9AA8", metallic=0.82, roughness=0.30)
    m_back = make_mat("cushion", "#7F8B9B", metallic=0.12, roughness=0.48)
    m_glass = make_mat("screen_glass", "#091020", metallic=0.08, roughness=0.08, coat=0.9)
    m_ring = make_mat("accent_metal", "#1D2026", metallic=0.88, roughness=0.22)
    m_lens = make_mat("keys", "#0B0D12", metallic=0.30, roughness=0.06)

    # Crisper squared Ultra silhouette (tiny 1.8 mm chamfer)
    add_box("ultra_frame", (0.0776, 0.0082, 0.1628), loc=(0, 0, 0.0814), bevel=0.0018, segs=3, mat=m_ti)
    add_box("ultra_rear", (0.0742, 0.0010, 0.1592), loc=(0, 0.0040, 0.0814), mat=m_back)
    add_box("ultra_oled", (0.0740, 0.0012, 0.1586), loc=(0, -0.0040, 0.0814), mat=m_glass)
    add_cyl("punch_hole_cam", 0.0018, 0.0018, 0.0014, segs=16, loc=(0, -0.0044, 0.155), rot=(90, 0, 0), mat=m_lens)

    # 5 Individual Floating Rear Camera & Sensor Rings (signature Galaxy Ultra design — ZERO island plateau!)
    for idx, lz in enumerate([0.144, 0.125, 0.106]):
        add_cyl(f"main_ring_{idx}", 0.0082, 0.0082, 0.0038, segs=32, loc=(-0.021, 0.0060, lz), rot=(90, 0, 0), mat=m_ring)
        add_cyl(f"main_lens_{idx}", 0.0058, 0.0058, 0.0042, segs=24, loc=(-0.021, 0.0062, lz), rot=(90, 0, 0), mat=m_lens)
    for idx, lz in enumerate([0.135, 0.115]):
        add_cyl(f"sub_ring_{idx}", 0.0054, 0.0054, 0.0030, segs=24, loc=(-0.005, 0.0056, lz), rot=(90, 0, 0), mat=m_ring)
        add_cyl(f"sub_lens_{idx}", 0.0036, 0.0036, 0.0034, segs=20, loc=(-0.005, 0.0058, lz), rot=(90, 0, 0), mat=m_lens)
    add_cyl("ultra_flash", 0.0024, 0.0024, 0.002, segs=16, loc=(-0.005, 0.0050, 0.125), rot=(90, 0, 0), mat=make_mat("ufl", "#F4EFE4", roughness=0.2))

    # Bottom-left recessed S-Pen stylus cap + USB-C + right-rail volume rocker & power
    add_box("spen_click_cap", (0.0058, 0.0045, 0.0025), loc=(-0.026, 0, 0.0009), bevel=0.0008, mat=m_ring)
    add_box("usbc_s25", (0.0088, 0.003, 0.0018), loc=(0, 0, 0.0008), mat=m_lens)
    add_box("vol_rocker", (0.0018, 0.0026, 0.024), loc=(0.0392, 0, 0.114), bevel=0.0005, mat=m_ti)
    add_box("pwr_s25", (0.0018, 0.0026, 0.013), loc=(0.0392, 0, 0.088), bevel=0.0005, mat=m_ti)


def build_oneplus_13(prod):
    # Exact OnePlus 13: 76.5 W x 8.5 D x 162.9 H mm — Circular Hasselblad Island + Horizontal Bar + Alert Slider!
    m_body = make_mat("primary_body", "#203456", metallic=0.14, roughness=0.58, bump_scale=240, bump_strength=0.08)
    m_rail = make_mat("accent_metal", "#C6CAD0", metallic=0.90, roughness=0.20)
    m_glass = make_mat("screen_glass", "#0A1124", metallic=0.08, roughness=0.05, coat=1.0)
    m_lens = make_mat("keys", "#0E1016", metallic=0.35, roughness=0.06)

    add_box("op13_rail", (0.0765, 0.0085, 0.1629), loc=(0, 0, 0.08145), bevel=0.0038, segs=4, mat=m_rail)
    add_box("op13_back", (0.0725, 0.0012, 0.1585), loc=(0, 0.0041, 0.08145), bevel=0.0022, mat=m_body)
    add_box("op13_screen", (0.0725, 0.0012, 0.1585), loc=(0, -0.0041, 0.08145), bevel=0.0022, mat=m_glass)

    # Signature large circular off-center Hasselblad camera island + horizontal horizon bar!
    add_cyl("hasselblad_ring", 0.0225, 0.0225, 0.0038, segs=44, loc=(-0.011, 0.0062, 0.126), rot=(90, 0, 0), bevel=0.001, mat=m_rail)
    add_cyl("hasselblad_face", 0.0205, 0.0205, 0.0041, segs=44, loc=(-0.011, 0.0063, 0.126), rot=(90, 0, 0), mat=m_lens)
    add_box("horizon_bar", (0.074, 0.0016, 0.0022), loc=(0.0, 0.0052, 0.126), mat=m_rail)
    for idx, (dx, dz) in enumerate([(-0.008, 0.007), (0.008, 0.007), (-0.008, -0.007)]):
        add_cyl(f"op_lens_{idx}", 0.0056, 0.0056, 0.0018, segs=24, loc=(-0.011 + dx, 0.0084, 0.126 + dz), rot=(90, 0, 0), mat=m_rail)
    add_cyl("op_flash", 0.0032, 0.0032, 0.0016, segs=18, loc=(-0.003, 0.0084, 0.119), rot=(90, 0, 0), mat=make_mat("opfl", "#F6F1E6", roughness=0.2))

    # Signature textured Left-Rail 3-Stage Alert Slider + Right Volume & Power
    add_box("alert_slider", (0.0024, 0.0032, 0.0095), loc=(-0.0388, 0, 0.126), bevel=0.0006, mat=m_rail)
    add_box("op_vol", (0.0018, 0.0026, 0.023), loc=(0.0388, 0, 0.114), bevel=0.0005, mat=m_rail)
    add_box("op_pwr", (0.0018, 0.0026, 0.012), loc=(0.0388, 0, 0.090), bevel=0.0005, mat=m_rail)
    add_box("op_usbc", (0.0088, 0.003, 0.0018), loc=(0, 0, 0.0008), mat=m_lens)
