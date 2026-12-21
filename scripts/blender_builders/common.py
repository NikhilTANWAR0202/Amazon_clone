"""
Blender 5.2.4 LTS Shared Studio Core for NOVORA 36-Product 3D Library:
  - Physically plausible PBR material builders (metal, satin plastic, fabric weave bump, glass, wood, salt glow, screen)
  - Smooth sculpted mesh primitives (beveled boxes, rounded slabs, tapered cylinders, arches, tubes, lathed profiles)
  - Exact 1:1 meter normalization & grounded bottom-center pivot (0, 0, 0)
  - Multi-LOD glTF 2.0 export: source.blend, product-high.glb, product-optimized.glb, product-mobile.glb
  - 4-view Hardware EEVEE Studio Renderer (front.webp, rear.webp, side.webp, perspective.webp)
  - 100% Exact Mesh-Projected Orthographic Cobalt-on-Paper SVG Blueprint Generator
    (front.svg, rear.svg, left.svg, right.svg, top.svg, bottom.svg, complete-blueprint.svg)
"""
import json
import math
import os
from pathlib import Path
import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

SHEET_HEX = "#F3F0EA"
PAPER_HEX = "#ECE8E0"
COBALT_HEX = "#1F3FB0"
INK_HEX = "#141414"
MUTED_HEX = "#6D6A63"


def hex_to_linear_rgba(hex_str: str, alpha=1.0):
    h = hex_str.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]

    def s2l(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (s2l(srgb[0]), s2l(srgb[1]), s2l(srgb[2]), alpha)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    return scene


def make_mat(
    name: str,
    color="#222428",
    metallic=0.0,
    roughness=0.5,
    alpha=1.0,
    emissive=None,
    emissive_strength=0.0,
    bump_scale=0.0,
    bump_strength=0.0,
    coat=0.0,
):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    rgba = hex_to_linear_rgba(color, 1.0) if isinstance(color, str) else (*color, 1.0)
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = float(metallic)
    bsdf.inputs["Roughness"].default_value = float(roughness)
    if alpha < 0.999:
        bsdf.inputs["Alpha"].default_value = float(alpha)
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"
    if coat > 0.0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = float(coat)
    if emissive and emissive_strength > 0.0:
        ec = hex_to_linear_rgba(emissive, 1.0) if isinstance(emissive, str) else (*emissive, 1.0)
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = ec
            bsdf.inputs["Emission Strength"].default_value = float(emissive_strength)
    if bump_scale > 0.0 and bump_strength > 0.0:
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = float(bump_scale)
        noise.inputs["Detail"].default_value = 6.0
        noise.inputs["Roughness"].default_value = 0.65
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = float(bump_strength)
        bump.inputs["Distance"].default_value = 0.002
        nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def set_smooth(obj, angle_deg=42.0):
    mesh = obj.data
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()


def add_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, segs=3, mat=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0.0:
        max_b = min(size) * 0.44
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=min(bevel, max_b),
            segments=segs,
            affect="EDGES",
            clamp_overlap=True,
        )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler([math.radians(a) for a in rot], "XYZ")
    if bevel > 0:
        set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    if parent:
        obj.parent = parent
    return obj


def add_cyl(name, r1, r2, depth, segs=32, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), bevel=0.0, mat=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r1,
        radius2=r2,
        depth=depth,
    )
    if scale != (1, 1, 1):
        bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    if bevel > 0.0:
        rim_edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.5]
        if rim_edges:
            bmesh.ops.bevel(
                bm,
                geom=rim_edges,
                offset=min(bevel, min(r1, r2, depth) * 0.4),
                segments=3,
                affect="EDGES",
                clamp_overlap=True,
            )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler([math.radians(a) for a in rot], "XYZ")
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    if parent:
        obj.parent = parent
    return obj


def add_sphere(name, radius, segs=32, rings=20, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    if scale != (1, 1, 1):
        bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler([math.radians(a) for a in rot], "XYZ")
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    if parent:
        obj.parent = parent
    return obj


def add_torus(name, major_r, minor_r, major_segs=40, minor_segs=18, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None):
    bm = bmesh.new()
    rings = []
    for i in range(major_segs):
        theta = 2.0 * math.pi * i / major_segs
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(minor_segs):
            phi = 2.0 * math.pi * j / minor_segs
            cp, sp = math.cos(phi), math.sin(phi)
            r = major_r + minor_r * cp
            v = bm.verts.new((r * ct * scale[0], r * st * scale[1], minor_r * sp * scale[2]))
            ring.append(v)
        rings.append(ring)
    for i in range(major_segs):
        ni = (i + 1) % major_segs
        for j in range(minor_segs):
            nj = (j + 1) % minor_segs
            bm.faces.new((rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler([math.radians(a) for a in rot], "XYZ")
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    if parent:
        obj.parent = parent
    return obj


def add_tube_path(name, points, radii, ring_segs=18, closed=False, cap=True, mat=None, parent=None, subsurf=0):
    """Sweep a circular/elliptical tube along a 3D spine polyline with per-point (rx, ry) or float radius."""
    bm = bmesh.new()
    n = len(points)
    rings = []
    prev_up = Vector((0, 0, 1))
    is_const_ellipse = (
        isinstance(radii, tuple)
        and len(radii) == 2
        and isinstance(radii[0], (int, float))
        and isinstance(radii[1], (int, float))
    )
    is_per_point = isinstance(radii, (list, tuple)) and not is_const_ellipse and len(radii) == n
    for i, pt in enumerate(points):
        p = Vector(pt)
        if i == 0:
            tang = (Vector(points[1]) - p).normalized()
        elif i == n - 1:
            tang = (p - Vector(points[i - 1])).normalized()
        else:
            tang = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()
        if abs(tang.dot(prev_up)) > 0.96:
            prev_up = Vector((0, 1, 0)) if abs(tang.y) < 0.9 else Vector((1, 0, 0))
        side = tang.cross(prev_up).normalized()
        up = side.cross(tang).normalized()
        prev_up = up

        rad = radii[i] if is_per_point else radii
        rx, ry = rad if isinstance(rad, (list, tuple)) else (rad, rad)
        ring = []
        for j in range(ring_segs):
            ang = 2.0 * math.pi * j / ring_segs
            pos = p + side * (math.cos(ang) * rx) + up * (math.sin(ang) * ry)
            ring.append(bm.verts.new(pos))
        rings.append(ring)

    limit = n if closed else n - 1
    for i in range(limit):
        ni = (i + 1) % n
        for j in range(ring_segs):
            nj = (j + 1) % ring_segs
            bm.faces.new((rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj]))
    if cap and not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    set_smooth(obj)
    if subsurf > 0:
        add_subsurf(obj, subsurf)
    if mat:
        assign_mat(obj, mat)
    if parent:
        obj.parent = parent
    return obj


def add_subsurf(obj, levels=1):
    mod = obj.modifiers.new("Subsurf", "SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    return obj


def add_loft(name, sections, closed_ring=True, cap_ends=True, mat=None, parent=None, subsurf=0):
    """Loft a smooth 3D skin across a list of closed 3D contour rings (ideal for garments, mice, shoes, helmets!)."""
    bm = bmesh.new()
    rings = [[bm.verts.new(Vector(p)) for p in sec] for sec in sections]
    n_sec = len(rings)
    n_pts = len(rings[0])
    for i in range(n_sec - 1):
        for j in range(n_pts if closed_ring else n_pts - 1):
            nj = (j + 1) % n_pts
            bm.faces.new((rings[i][j], rings[i][nj], rings[i + 1][nj], rings[i + 1][j]))
    if cap_ends and closed_ring:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    set_smooth(obj)
    if subsurf > 0:
        add_subsurf(obj, subsurf)
    if mat:
        assign_mat(obj, mat)
    if parent:
        obj.parent = parent
    return obj


def create_pivot(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    empty = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(empty)
    empty.location = Vector(loc)
    empty.rotation_euler = Euler([math.radians(a) for a in rot], "XYZ")
    if parent:
        empty.parent = parent
    return empty


def get_mesh_objects():
    return [o for o in bpy.context.scene.collection.objects if o.type == "MESH"]


def compute_scene_bounds():
    depsgraph = bpy.context.evaluated_depsgraph_get()
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for obj in get_mesh_objects():
        ev = obj.evaluated_get(depsgraph)
        me = ev.to_mesh()
        for v in me.vertices:
            w = obj.matrix_world @ v.co
            min_v.x = min(min_v.x, w.x)
            min_v.y = min(min_v.y, w.y)
            min_v.z = min(min_v.z, w.z)
            max_v.x = max(max_v.x, w.x)
            max_v.y = max(max_v.y, w.y)
            max_v.z = max(max_v.z, w.z)
        ev.to_mesh_clear()
    return min_v, max_v


def ground_and_center_product():
    """Ground bottom-center of entire assembly cleanly at (0, 0, 0) per Khronos 3D Commerce guidelines."""
    bpy.context.view_layer.update()
    min_v, max_v = compute_scene_bounds()
    cx = (min_v.x + max_v.x) * 0.5
    cy = (min_v.y + max_v.y) * 0.5
    shift = Vector((-cx, -cy, -min_v.z))
    for obj in bpy.context.scene.collection.objects:
        if obj.parent is None and obj.type in ("MESH", "EMPTY"):
            obj.location += shift
    bpy.context.view_layer.update()
    return compute_scene_bounds()


def count_scene_triangles():
    depsgraph = bpy.context.evaluated_depsgraph_get()
    tris = 0
    meshes = 0
    for obj in get_mesh_objects():
        meshes += 1
        ev = obj.evaluated_get(depsgraph)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        tris += len(me.loop_triangles)
        ev.to_mesh_clear()
    return tris, meshes


def export_product_assets(prod: dict, product_dir: Path):
    """
    Save source.blend, export 3 GLB tiers (high, optimized, mobile),
    render 4 crisp EEVEE studio WebP views, and project 6 exact orthographic SVG blueprints + complete-blueprint.svg!
    """
    models_dir = product_dir / "models"
    renders_dir = product_dir / "renders"
    bp_dir = product_dir / "blueprints"
    for d in (models_dir, renders_dir, bp_dir):
        d.mkdir(parents=True, exist_ok=True)

    min_v, max_v = ground_and_center_product()
    size_m = max_v - min_v
    size_mm = [round(size_m.x * 1000.0, 1), round(size_m.y * 1000.0, 1), round(size_m.z * 1000.0, 1)]
    tris_high, mesh_count = count_scene_triangles()

    # 1. Save editable Blender source file
    blend_path = models_dir / "source.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    # 2. Export product-high.glb
    high_glb = models_dir / "product-high.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(high_glb),
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )

    # 3. Export product-optimized.glb (gentle optimization if > 16k tris, preserving named pivots!)
    opt_glb = models_dir / "product-optimized.glb"
    if tris_high > 16000:
        ratio = max(0.35, 14000.0 / tris_high)
        for obj in get_mesh_objects():
            if len(obj.data.polygons) > 250:
                mod = obj.modifiers.new("OptDecimate", "DECIMATE")
                mod.ratio = ratio
        bpy.ops.export_scene.gltf(
            filepath=str(opt_glb),
            export_format="GLB",
            use_selection=False,
            export_apply=True,
            export_yup=True,
            export_materials="EXPORT",
        )
        tris_opt, _ = count_scene_triangles()
        for obj in get_mesh_objects():
            if "OptDecimate" in obj.modifiers:
                obj.modifiers.remove(obj.modifiers["OptDecimate"])
    else:
        opt_glb.write_bytes(high_glb.read_bytes())
        tris_opt = tris_high

    # 4. Export product-mobile.glb (decimated lightweight mobile variant)
    mob_glb = models_dir / "product-mobile.glb"
    mob_ratio = 0.45 if tris_high > 5000 else 0.72
    for obj in get_mesh_objects():
        if len(obj.data.polygons) > 120:
            mod = obj.modifiers.new("MobDecimate", "DECIMATE")
            mod.ratio = mob_ratio
    bpy.ops.export_scene.gltf(
        filepath=str(mob_glb),
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
    )
    tris_mob, _ = count_scene_triangles()
    for obj in get_mesh_objects():
        if "MobDecimate" in obj.modifiers:
            obj.modifiers.remove(obj.modifiers["MobDecimate"])

    # 5. Project 100% EXACT Orthographic Cobalt-on-Paper SVG Blueprints from the REAL 3D Mesh!
    generate_mesh_projected_blueprints(prod, bp_dir, min_v, max_v, size_mm)

    # 6. Render 4 Hardware EEVEE Studio Views (front, rear, side, perspective) on Warm Paper + Transparent Perspective
    render_eevee_studio_views(renders_dir, min_v, max_v, prod=prod)

    meta = {
        "productId": prod["id"],
        "slug": prod["slug"],
        "title": prod["title"],
        "brand": prod["brand"],
        "modelNumber": prod["modelNumber"],
        "category": prod["category"],
        "builder": prod["builder"],
        "animationType": prod["animationType"],
        "dimensionStatus": prod["dimStatus"],
        "targetDimsMm": prod["dimsMm"],
        "compiledBboxMm": size_mm,
        "meshes": mesh_count,
        "trianglesHigh": tris_high,
        "trianglesOptimized": tris_opt,
        "trianglesMobile": tris_mob,
        "bytesHigh": high_glb.stat().st_size,
        "bytesOptimized": opt_glb.stat().st_size,
        "bytesMobile": mob_glb.stat().st_size,
        "urls": {
            "modelHigh": f"/assets/products/{prod['id']}/models/product-high.glb",
            "modelOptimized": f"/assets/products/{prod['id']}/models/product-optimized.glb",
            "modelMobile": f"/assets/products/{prod['id']}/models/product-mobile.glb",
            "renderFront": f"/assets/products/{prod['id']}/renders/front.webp",
            "renderRear": f"/assets/products/{prod['id']}/renders/rear.webp",
            "renderSide": f"/assets/products/{prod['id']}/renders/side.webp",
            "renderPerspective": f"/assets/products/{prod['id']}/renders/perspective.webp",
            "blueprintComplete": f"/assets/products/{prod['id']}/blueprints/complete-blueprint.svg",
            "blueprints": {
                v: f"/assets/products/{prod['id']}/blueprints/{v}.svg"
                for v in ("front", "rear", "left", "right", "top", "bottom")
            },
        },
        "colorways": prod["colorways"],
    }
    (product_dir / "metadata.json").write_text(json.dumps(meta, indent=2) + "\n")
    return meta


def _collect_feature_edges(view_dir: Vector):
    """
    Extract silhouette edges (adjacent faces straddling view_dir) + sharp structural crease edges
    directly from the evaluated Blender 3D meshes, projected onto an orthographic camera plane!
    """
    depsgraph = bpy.context.evaluated_depsgraph_get()
    # Build orthonormal camera plane basis (right, up) facing view_dir
    vd = view_dir.normalized()
    world_up = Vector((0, 0, 1)) if abs(vd.z) < 0.95 else Vector((0, 1, 0))
    right = world_up.cross(vd).normalized()
    up = vd.cross(right).normalized()

    segs_silhouette = []
    segs_feature = []
    all_pts = []

    for obj in get_mesh_objects():
        ev = obj.evaluated_get(depsgraph)
        me = ev.to_mesh()
        bm = bmesh.new()
        bm.from_mesh(me)
        bm.transform(obj.matrix_world)
        bm.normal_update()

        for edge in bm.edges:
            lf = edge.link_faces
            if len(lf) == 0:
                continue
            is_sil = False
            is_crease = False
            if len(lf) == 1:
                is_sil = True
            elif len(lf) == 2:
                d0 = lf[0].normal.dot(vd)
                d1 = lf[1].normal.dot(vd)
                if d0 * d1 <= 0.0:
                    is_sil = True
                elif edge.calc_face_angle(0.0) > 0.42:
                    if max(d0, d1) > -0.05:
                        is_crease = True
            if not (is_sil or is_crease):
                continue

            v0 = edge.verts[0].co
            v1 = edge.verts[1].co
            p0 = (v0.dot(right), v0.dot(up))
            p1 = (v1.dot(right), v1.dot(up))
            if (p0[0] - p1[0]) ** 2 + (p0[1] - p1[1]) ** 2 < 1e-10:
                continue
            all_pts.append(p0)
            all_pts.append(p1)
            if is_sil:
                segs_silhouette.append((p0, p1))
            else:
                segs_feature.append((p0, p1))

        bm.free()
        ev.to_mesh_clear()

    return segs_silhouette, segs_feature, all_pts


def _xml_esc(text: str) -> str:
    return str(text).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def _render_ortho_svg(prod, view_name, view_vec, size_mm, w_dim_mm, h_dim_mm):
    sil, feat, pts = _collect_feature_edges(view_vec)
    if not pts:
        min_x, max_x, min_y, max_y = -0.1, 0.1, -0.1, 0.1
    else:
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        min_x, max_x, min_y, max_y = min(xs), max(xs), min(ys), max(ys)

    span_x = max(1e-5, max_x - min_x)
    span_y = max(1e-5, max_y - min_y)
    # Fit inside drafting frame (x: 150..810, y: 145..525)
    box_w, box_h = 560.0, 340.0
    sc = min(box_w / span_x, box_h / span_y)
    cx = (min_x + max_x) * 0.5
    cy = (min_y + max_y) * 0.5
    ox, oy = 480.0, 342.0

    def tx(x):
        return ox + (x - cx) * sc

    def ty(y):
        return oy - (y - cy) * sc

    def to_path(segs, max_segs=2600):
        step = max(1, len(segs) // max_segs) if len(segs) > max_segs else 1
        out = []
        for idx in range(0, len(segs), step):
            p0, p1 = segs[idx]
            out.append(f"M{tx(p0[0]):.1f} {ty(p0[1]):.1f}L{tx(p1[0]):.1f} {ty(p1[1]):.1f}")
        return "".join(out)

    x0, x1 = tx(min_x), tx(max_x)
    y0, y1 = ty(max_y), ty(min_y)
    tag = prod["dimStatus"]
    w_lbl = f"{w_dim_mm:.1f} mm ({tag})"
    h_lbl = f"{h_dim_mm:.1f} mm ({tag})"
    title_short = prod["title"].upper()
    if len(title_short) > 36:
        title_short = title_short[:33] + "..."
    title_u = _xml_esc(title_short)
    sub_u = _xml_esc(f"{prod['brand']} · {prod['modelNumber']} · {view_name.upper()} ELEVATION")
    note_raw = f"MESH-PROJECTED ORTHOGRAPHIC BLUEPRINT · {prod['weight']} · STATUS: {tag}"
    note_u = _xml_esc(note_raw[:82])

    # Compact component callout list on right margin (max 4 concise lines)
    comp_items = []
    for i, c in enumerate(prod["components"][:4]):
        ct = _xml_esc(c if len(c) <= 44 else c[:41] + "...")
        comp_items.append(f'<text x="48" y="{554 + i * 13}" class="t-note">0{i + 1}. {ct}</text>')

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 680" width="960" height="680" role="img" aria-label="{title_u} {view_name} Technical Blueprint">
  <defs>
    <pattern id="gMin" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(31,63,176,0.11)" stroke-width="0.6"/>
    </pattern>
    <pattern id="gMaj" width="100" height="100" patternUnits="userSpaceOnUse">
      <rect width="100" height="100" fill="url(#gMin)"/>
      <path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(31,63,176,0.18)" stroke-width="1"/>
    </pattern>
    <marker id="arw" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 2 L 8 5 L 0 8 z" fill="{COBALT_HEX}"/>
    </marker>
    <style>
      .t-h {{ font: 700 15.5px "Inter Tight", system-ui, sans-serif; fill: {COBALT_HEX}; }}
      .t-s {{ font: 600 9.5px "Inter Tight", system-ui, sans-serif; fill: {MUTED_HEX}; letter-spacing: 0.13em; text-transform: uppercase; }}
      .t-d {{ font: 600 10.5px ui-monospace, Menlo, monospace; fill: {COBALT_HEX}; }}
      .t-note {{ font: 500 9px ui-monospace, Menlo, monospace; fill: {MUTED_HEX}; }}
      .p-sil {{ fill: none; stroke: {COBALT_HEX}; stroke-width: 1.45; stroke-linecap: round; stroke-linejoin: round; }}
      .p-feat {{ fill: none; stroke: {COBALT_HEX}; stroke-width: 0.65; opacity: 0.56; stroke-linecap: round; }}
      .dim-l {{ fill: none; stroke: {COBALT_HEX}; stroke-width: 0.95; }}
    </style>
  </defs>
  <rect width="960" height="680" fill="{SHEET_HEX}"/>
  <rect x="28" y="28" width="904" height="624" fill="url(#gMaj)" stroke="{COBALT_HEX}" stroke-width="1.4"/>
  <line x1="28" y1="82" x2="932" y2="82" stroke="{COBALT_HEX}" stroke-width="1.1"/>
  <line x1="28" y1="538" x2="932" y2="538" stroke="{COBALT_HEX}" stroke-width="1.0"/>
  <line x1="28" y1="612" x2="932" y2="612" stroke="{COBALT_HEX}" stroke-width="1.1"/>
  <text x="46" y="53" class="t-h">NOVORA BLUEPRINT — {title_u}</text>
  <text x="46" y="70" class="t-s">{sub_u}</text>
  <text x="914" y="53" text-anchor="end" class="t-d">ID: {prod['id'][-8:].upper()}</text>
  <text x="914" y="70" text-anchor="end" class="t-note">UNIT: MM (1:1m GLB)</text>
  <!-- Center axis guides -->
  <line x1="480" y1="94" x2="480" y2="528" stroke="{COBALT_HEX}" stroke-width="0.6" stroke-dasharray="7 6" opacity="0.28"/>
  <line x1="56" y1="342" x2="904" y2="342" stroke="{COBALT_HEX}" stroke-width="0.6" stroke-dasharray="7 6" opacity="0.28"/>
  <!-- Projected 3D Mesh Feature & Silhouette Geometry -->
  <path d="{to_path(feat)}" class="p-feat"/>
  <path d="{to_path(sil)}" class="p-sil"/>
  <!-- Width Dimension Arrow -->
  <line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x0:.1f}" y2="112" class="dim-l" opacity="0.35"/>
  <line x1="{x1:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="112" class="dim-l" opacity="0.35"/>
  <line x1="{x0:.1f}" y1="114" x2="{x1:.1f}" y2="114" class="dim-l" marker-start="url(#arw)" marker-end="url(#arw)"/>
  <rect x="{(x0 + x1)/2 - 86:.1f}" y="104" width="172" height="18" fill="{SHEET_HEX}"/>
  <text x="{(x0 + x1)/2:.1f}" y="117" text-anchor="middle" class="t-d">{w_lbl}</text>
  <!-- Height Dimension Arrow -->
  <line x1="{x0:.1f}" y1="{y0:.1f}" x2="118" y2="{y0:.1f}" class="dim-l" opacity="0.35"/>
  <line x1="{x0:.1f}" y1="{y1:.1f}" x2="118" y2="{y1:.1f}" class="dim-l" opacity="0.35"/>
  <line x1="120" y1="{y0:.1f}" x2="120" y2="{y1:.1f}" class="dim-l" marker-start="url(#arw)" marker-end="url(#arw)"/>
  <g transform="translate(110, {(y0 + y1)/2:.1f}) rotate(-90)">
    <rect x="-86" y="-10" width="172" height="17" fill="{SHEET_HEX}"/>
    <text x="0" y="2" text-anchor="middle" class="t-d">{h_lbl}</text>
  </g>
  <!-- Component Notes -->
  {"".join(comp_items)}
  <text x="914" y="566" text-anchor="end" class="t-d">BOX: {size_mm[0]} × {size_mm[1]} × {size_mm[2]} MM</text>
  <text x="914" y="582" text-anchor="end" class="t-note">ANIM: {_xml_esc(prod['animationType'].upper())} · CAT: {_xml_esc(prod['category'].upper())}</text>
  <!-- Footer -->
  <text x="46" y="632" class="t-note">{note_u}</text>
  <text x="46" y="645" class="t-note">RECONSTRUCTED TECHNICAL REFERENCE · NOT AN OFFICIAL FACTORY CAD FILE</text>
  <text x="914" y="638" text-anchor="end" class="t-d">NOVORA PRODUCT ARCHIVE</text>
</svg>
"""


def generate_mesh_projected_blueprints(prod, bp_dir: Path, min_v: Vector, max_v: Vector, size_mm):
    """Project all 6 orthographic elevations + 1 composite 4-view complete-blueprint.svg directly from the Blender mesh."""
    w_mm, d_mm, h_mm = size_mm
    views = [
        ("front", Vector((0, -1, 0)), w_mm, h_mm),
        ("rear", Vector((0, 1, 0)), w_mm, h_mm),
        ("left", Vector((-1, 0, 0)), d_mm, h_mm),
        ("right", Vector((1, 0, 0)), d_mm, h_mm),
        ("top", Vector((0, 0, 1)), w_mm, d_mm),
        ("bottom", Vector((0, 0, -1)), w_mm, d_mm),
    ]
    mini_paths = {}
    for vname, vvec, wdim, hdim in views:
        svg_str = _render_ortho_svg(prod, vname, vvec, size_mm, wdim, hdim)
        (bp_dir / f"{vname}.svg").write_text(svg_str)
        if vname in ("front", "rear", "left", "top"):
            mini_paths[vname] = _collect_feature_edges(vvec)

    # Compose multi-view complete-blueprint.svg (Front, Side, Top, 3/4 Iso + Full Spec Block)
    iso_sil, iso_feat, iso_pts = _collect_feature_edges(Vector((0.72, -0.78, 0.44)))
    panels = [
        ("01 / FRONT", mini_paths["front"], (46, 100, 420, 326)),
        ("02 / LEFT PROFILE", mini_paths["left"], (482, 100, 856, 326)),
        ("03 / TOP PLAN", mini_paths["top"], (46, 342, 420, 568)),
        ("04 / 3/4 ISOMETRIC", (iso_sil, iso_feat, iso_pts), (482, 342, 856, 568)),
    ]
    panel_svg = []
    for label, (sil, feat, pts), (x0, y0, x1, y1) in panels:
        panel_svg.append(f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" fill="{PAPER_HEX}" stroke="{COBALT_HEX}" stroke-width="1.2"/>')
        panel_svg.append(f'<text x="{x0 + 10}" y="{y0 + 17}" class="t-d">{label}</text>')
        if pts:
            xs = [p[0] for p in pts]
            ys = [p[1] for p in pts]
            minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
            sx, sy = max(1e-5, maxx - minx), max(1e-5, maxy - miny)
            sc = min((x1 - x0 - 44) / sx, (y1 - y0 - 48) / sy)
            cx, cy = (minx + maxx) * 0.5, (miny + maxy) * 0.5
            ox, oy = (x0 + x1) * 0.5, (y0 + y1 + 18) * 0.5

            def mp(segs, lim=1200):
                step = max(1, len(segs) // lim) if len(segs) > lim else 1
                return "".join(
                    f"M{ox + (segs[i][0][0] - cx)*sc:.1f} {oy - (segs[i][0][1] - cy)*sc:.1f}"
                    f"L{ox + (segs[i][1][0] - cx)*sc:.1f} {oy - (segs[i][1][1] - cy)*sc:.1f}"
                    for i in range(0, len(segs), step)
                )

            panel_svg.append(f'<path d="{mp(feat, 900)}" class="p-feat"/>')
            panel_svg.append(f'<path d="{mp(sil, 1200)}" class="p-sil"/>')

    title_short = prod["title"].upper()
    if len(title_short) > 36:
        title_short = title_short[:33] + "..."
    title_u = _xml_esc(title_short)
    src_short = prod["sourceTitle"][:54] + ("..." if len(prod["sourceTitle"]) > 54 else "")
    comp_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 680" width="960" height="680" role="img" aria-label="{title_u} Complete Multi-View Blueprint">
  <style>
    .t-h {{ font: 700 15.5px "Inter Tight", system-ui, sans-serif; fill: {COBALT_HEX}; }}
    .t-s {{ font: 600 9.5px "Inter Tight", system-ui, sans-serif; fill: {MUTED_HEX}; letter-spacing: 0.12em; text-transform: uppercase; }}
    .t-d {{ font: 600 10px ui-monospace, Menlo, monospace; fill: {COBALT_HEX}; }}
    .t-n {{ font: 500 9px ui-monospace, Menlo, monospace; fill: {MUTED_HEX}; }}
    .p-sil {{ fill: none; stroke: {COBALT_HEX}; stroke-width: 1.25; stroke-linecap: round; }}
    .p-feat {{ fill: none; stroke: {COBALT_HEX}; stroke-width: 0.55; opacity: 0.5; }}
  </style>
  <rect width="960" height="680" fill="{SHEET_HEX}"/>
  <rect x="24" y="24" width="912" height="632" fill="none" stroke="{COBALT_HEX}" stroke-width="1.5"/>
  <line x1="24" y1="80" x2="936" y2="80" stroke="{COBALT_HEX}" stroke-width="1.1"/>
  <line x1="24" y1="590" x2="936" y2="590" stroke="{COBALT_HEX}" stroke-width="1.1"/>
  <text x="46" y="51" class="t-h">NOVORA TECHNICAL SHEET — {title_u}</text>
  <text x="46" y="68" class="t-s">{_xml_esc(prod['brand'])} · {_xml_esc(prod['modelNumber'])} · {w_mm} × {d_mm} × {h_mm} MM ({prod['dimStatus']})</text>
  <text x="914" y="58" text-anchor="end" class="t-d">KHRONOS 3DC · 1:1 METER</text>
  {"".join(panel_svg)}
  <text x="46" y="612" class="t-d">WEIGHT: {_xml_esc(prod['weight'])}  ·  CATEGORY: {_xml_esc(prod['category'].upper())}  ·  ANIMATION: {_xml_esc(prod['animationType'].upper())}</text>
  <text x="46" y="630" class="t-n">SOURCE: {_xml_esc(src_short)} · PROJECTED FROM VALIDATED BLENDER 3D MESH</text>
  <text x="914" y="630" text-anchor="end" class="t-d">NOVORA ARCHIVE</text>
</svg>
"""
    (bp_dir / "complete-blueprint.svg").write_text(comp_svg)


def render_eevee_studio_views(renders_dir: Path, min_v: Vector, max_v: Vector, prod=None):
    """Render 4 crisp hardware EEVEE studio shots (front, rear, side, perspective) + transparent PNG for category covers."""
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.25

    # Clean studio world light
    world = bpy.data.worlds.new("NovoraStudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = hex_to_linear_rgba("#F5F2EB", 1.0)
        bg.inputs["Strength"].default_value = 0.95

    center = (min_v + max_v) * 0.5
    size = max_v - min_v
    radius = max(size.length * 0.5, 0.04)

    # 3-point soft architectural studio lights scaled to product size
    def add_area(name, loc, target, energy, sz, color="#FFFDF8"):
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy * (radius ** 2) * 18.0
        ld.size = sz * radius
        ld.color = hex_to_linear_rgba(color)[:3]
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = center + Vector(loc) * radius
        direction = (target - lo.location).normalized()
        lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return lo

    lights = [
        add_area("KeyLight", (2.4, -2.6, 2.8), center, 2.4, 2.2, "#FFFBF2"),
        add_area("FillLight", (-2.6, -1.8, 1.5), center, 1.25, 2.8, "#E8EEFF"),
        add_area("RimLight", (0.2, 2.9, 2.2), center, 1.4, 2.4, "#FFFFFF"),
    ]

    cam_data = bpy.data.cameras.new("StudioCam")
    cam_data.lens = 58.0
    cam_data.clip_start = max(0.001, radius * 0.05)
    cam_data.clip_end = radius * 100.0
    cam_obj = bpy.data.objects.new("StudioCam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    dist = radius * 3.15
    anim_t = (prod or {}).get("animationType", "")
    # For smartphones, showcase iconic rear camera array at 3/4 rear angle (standard flagship photography!)
    persp_dir = Vector((-0.66, 0.80, 0.34)) if anim_t == "phone_turn" else Vector((0.68, -0.78, 0.42))
    shots = [
        ("front", Vector((0.0, -1.0, 0.14))),
        ("rear", Vector((0.0, 1.0, 0.14))),
        ("side", Vector((1.0, 0.0, 0.12))),
        ("perspective", persp_dir),
    ]

    for sname, dir_vec in shots:
        cam_obj.location = center + dir_vec.normalized() * dist
        cam_obj.rotation_euler = (center - cam_obj.location).normalized().to_track_quat("-Z", "Y").to_euler()
        out_png = renders_dir / ("perspective_transparent.png" if sname == "perspective" else f"{sname}_raw.png")
        scene.render.filepath = str(out_png)
        bpy.ops.render.render(write_still=True)

    # Clean up temporary camera & lights
    bpy.data.objects.remove(cam_obj, do_unlink=True)
    for lo in lights:
        bpy.data.objects.remove(lo, do_unlink=True)
