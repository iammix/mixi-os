"""Replace the desk chair in model/Minimal_Reacto_Room.blend with an ergonomic office chair.

The old chair's backrest was a draped, solidified sheet that read as a towel hung over the seat.
The new one is built like a task chair: a polished five-star base on twin-wheel casters, a gas
lift and tilt mechanism, a contoured fabric seat with a waterfall front edge, height-adjustable
T-arms, and a curved mesh backrest held in a black frame with a lumbar bar, carried on a spine
that comes up from under the seat.

The chair faces the desk (+y). Every part's name starts with "Office chair".

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender -b model/Minimal_Reacto_Room.blend \
      --python scripts/build_office_chair.py -- --save
then re-export the room with scripts/export_room.py.
"""
import math
import sys

import bpy
from mathutils import Vector

COLLECTION = '02 Workstation'
OLD_PREFIXES = ('Chair ', 'Armrest support', 'Office chair')

FLOOR = 0.021
CX, CY = -0.99, 0.58           # the gas lift's axis
SEAT_Y = 0.60                  # the seat sits a little forward of the lift
SEAT_BOTTOM = 0.452
SEAT_A, SEAT_B = 0.25, 0.235   # seat half width (x) and half depth (y)
SEAT_T = 0.072
BACK_Z = (0.585, 1.135)        # bottom and top of the backrest
ARM_X = 0.285
ARM_PAD_Z = 0.655


def superellipse(a, b, n=4.0, seg=48):
    """Counterclockwise outline of a rounded rectangle-ish superellipse."""
    pts = []
    for i in range(seg):
        t = 2 * math.pi * i / seg
        c, s = math.cos(t), math.sin(t)
        pts.append((a * math.copysign(abs(c) ** (2 / n), c), b * math.copysign(abs(s) ** (2 / n), s)))
    return pts


class Mesh:
    def __init__(self):
        self.verts, self.faces = [], []

    def add(self, verts, faces):
        off = len(self.verts)
        self.verts.extend(tuple(v) for v in verts)
        self.faces.extend(tuple(i + off for i in f) for f in faces)

    def loft(self, sections, cap_start=True, cap_end=True):
        """Join closed rings of equal length; cap the ends with fans to their centres."""
        n = len(sections[0])
        verts = [p for s in sections for p in s]
        faces = []
        for k in range(len(sections) - 1):
            a, b = k * n, (k + 1) * n
            faces += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]
        for flag, s, base in ((cap_start, sections[0], 0), (cap_end, sections[-1], (len(sections) - 1) * n)):
            if flag:
                c = len(verts)
                verts.append(tuple(sum(p[i] for p in s) / n for i in range(3)))
                faces += [(base + j, base + (j + 1) % n, c) for j in range(n)]
        self.add(verts, faces)

    def cylinder(self, center, axis, radius, length, seg=24):
        axis = Vector(axis).normalized()
        u = axis.orthogonal().normalized()
        v = axis.cross(u)
        c = Vector(center)
        rings = []
        for h in (-length / 2, length / 2):
            rings.append([tuple(c + axis * h + (u * math.cos(2 * math.pi * i / seg) + v * math.sin(2 * math.pi * i / seg)) * radius)
                          for i in range(seg)])
        self.loft(rings)

    def box(self, lo, hi):
        x0, y0, z0 = lo
        x1, y1, z1 = hi
        self.add([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                  (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
                 [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])

    def slab(self, cx, cy, z0, a, b, t, r, n=4.0, seg=48, contour=None):
        """A cushion: a superellipse slab with rolled edges; contour(xl, yl) lifts the top."""
        sections = []
        for i in range(9):
            th = math.radians(-90 + 180 * i / 8)
            d = r * (math.cos(th) - 1)
            z = z0 + t / 2 + (t / 2) * math.sin(th)
            sections.append([(x, y, z) for x, y in superellipse(a + d, b + d, n, seg)])
        for s in (0.85, 0.65, 0.45, 0.25, 0.08):
            sections.append([(x, y, z0 + t) for x, y in superellipse((a - r) * s, (b - r) * s, n, seg)])
        out = []
        for sec in sections:
            ring = []
            for x, y, z in sec:
                w = max(0.0, min(1.0, (z - z0 - t / 2) / (t / 2)))
                if contour:
                    z += contour(x / a, y / b) * w
                ring.append((cx + x, cy + y, z))
            out.append(ring)
        self.loft(out)


def material(name, color, metallic, roughness):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    return mat


def build(name, mesh, mat, col, bevel=None, smooth_angle=40):
    import bmesh
    me = bpy.data.meshes.new(name)
    me.from_pydata(mesh.verts, [], mesh.faces)
    me.validate()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(smooth_angle))
    obj = bpy.data.objects.new(name, me)
    col.objects.link(obj)
    if bevel:
        mod = obj.modifiers.new('Bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = 'ANGLE'
        mod.angle_limit = math.radians(50)
    return obj


def tube(name, pts, radius, mat, col, cyclic=False):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 4
    cu.resolution_u = 10
    cu.use_fill_caps = True
    sp = cu.splines.new('NURBS')
    sp.points.add(len(pts) - 1)
    for p, co in zip(sp.points, pts):
        p.co = (*co, 1.0)
    sp.use_cyclic_u = cyclic
    sp.use_endpoint_u = not cyclic
    sp.order_u = 4
    sp.use_smooth = True
    cu.materials.append(mat)
    obj = bpy.data.objects.new(name, cu)
    col.objects.link(obj)
    return obj


# --- the backrest's surface: u across (-1 left .. 1 right), v up (0 bottom .. 1 top) ------------

def back_half_width(v):
    w = 0.200 + 0.040 * math.sin(math.pi / 2 * min(v / 0.72, 1.0))
    if v > 0.78:
        k = (v - 0.78) / 0.22
        w *= math.sqrt(max(0.0, 1 - 0.6 * k * k))
    return w


def back_point(u, v, inset=0.0):
    """A point on the backrest's front face; inset moves it back (-y), away from the sitter."""
    z = BACK_Z[0] + (BACK_Z[1] - BACK_Z[0]) * v
    # Reclined about 10 degrees, pushed forward at the lumbar, wrapped round the sitter's back.
    y = 0.405 - 0.085 * v ** 1.4 + 0.022 * math.exp(-((v - 0.27) / 0.14) ** 2) + 0.075 * u * u
    return (CX + u * back_half_width(v), y - inset, z)


def main():
    for obj in [o for o in bpy.data.objects if o.name.startswith(OLD_PREFIXES)]:
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if data is not None and data.users == 0:
            (bpy.data.meshes if isinstance(data, bpy.types.Mesh) else bpy.data.curves).remove(data)

    col = bpy.data.collections[COLLECTION]
    black = bpy.data.materials['Satin black anodized']
    rubber = bpy.data.materials['Rubber']
    alu = material('Office chair polished aluminium', (0.80, 0.80, 0.82, 1), 1.0, 0.22)
    chrome = bpy.data.materials.get('Brushed aluminum') or alu
    fabric = material('Office chair fabric', (0.028, 0.029, 0.032, 1), 0.0, 0.95)
    mesh_mat = material('Office chair mesh', (0.045, 0.047, 0.052, 1), 0.0, 0.85)
    plastic = material('Office chair plastic', (0.012, 0.012, 0.013, 1), 0.0, 0.45)

    # --- five-star base and casters ------------------------------------------------------------
    base, casters, hoods = Mesh(), Mesh(), Mesh()
    hub = Mesh()
    hub.slab(CX, CY, 0.072, 0.052, 0.052, 0.058, 0.012, n=2.0, seg=32)
    for k in range(5):
        ang = math.radians(90 + 72 * k)       # one spoke straight back, under the backrest
        d = Vector((math.cos(ang), math.sin(ang), 0))
        t = Vector((-d.y, d.x, 0))
        sections = []
        steps = 10
        for i in range(steps + 1):
            f = i / steps
            r = 0.035 + f * 0.26
            hw = 0.027 - 0.010 * f
            hh = 0.021 - 0.007 * f
            zc = 0.103 - 0.020 * f
            sections.append([tuple(Vector((CX, CY, zc)) + d * r + t * x + Vector((0, 0, z)))
                             for x, z in superellipse(hw, hh, 3.0, 16)])
        # A rounded tip.
        for th in (30, 60, 80):
            s = math.cos(math.radians(th))
            r = 0.295 + 0.016 * math.sin(math.radians(th))
            sections.append([tuple(Vector((CX, CY, 0.083)) + d * r + t * x * s + Vector((0, 0, z * s)))
                             for x, z in superellipse(0.017, 0.014, 3.0, 16)])
        base.loft(sections)
        tip = Vector((CX, CY, 0)) + d * 0.285
        base.cylinder((tip.x, tip.y, 0.072), (0, 0, 1), 0.007, 0.02, 12)
        # Twin wheels either side of a hood, rolling along the spoke.
        wc = Vector((tip.x, tip.y, FLOOR + 0.027)) - d * 0.012
        hoods.cylinder(tuple(wc + Vector((0, 0, 0.006))), t, 0.026, 0.016, 24)
        for side in (-1, 1):
            casters.cylinder(tuple(wc + t * side * 0.0165), t, 0.027, 0.015, 28)
    build('Office chair base', base, alu, col)
    build('Office chair hub', hub, plastic, col)
    build('Office chair caster hoods', hoods, plastic, col)
    build('Office chair casters', casters, rubber, col)

    # --- gas lift and tilt mechanism -----------------------------------------------------------
    shroud = Mesh()
    shroud.loft([[(CX + r * math.cos(2 * math.pi * i / 28), CY + r * math.sin(2 * math.pi * i / 28), z) for i in range(28)]
                 for r, z in ((0.036, 0.125), (0.032, 0.15), (0.030, 0.30), (0.024, 0.31))])
    build('Office chair gas lift shroud', shroud, plastic, col)
    piston = Mesh()
    piston.cylinder((CX, CY, 0.36), (0, 0, 1), 0.0145, 0.11, 24)
    build('Office chair gas lift', piston, chrome, col)

    mech = Mesh()
    mech.box((CX - 0.095, CY - 0.07, 0.405), (CX + 0.095, CY + 0.11, 0.437))
    mech.box((CX - 0.15, SEAT_Y - 0.03, 0.418), (CX + 0.15, SEAT_Y + 0.03, 0.437))   # arm brackets
    mech.box((CX - ARM_X - 0.02, SEAT_Y - 0.03, 0.418), (CX - 0.15, SEAT_Y + 0.03, 0.437))
    mech.box((CX + 0.15, SEAT_Y - 0.03, 0.418), (CX + ARM_X + 0.02, SEAT_Y + 0.03, 0.437))
    mech.cylinder((CX, CY + 0.135, 0.418), (0, 1, 0), 0.022, 0.05, 24)          # tension knob
    build('Office chair mechanism', mech, black, col, bevel=0.003)
    tube('Office chair height lever', [(CX + 0.09, CY + 0.05, 0.42), (CX + 0.16, CY + 0.06, 0.418),
                                        (CX + 0.215, CY + 0.08, 0.412), (CX + 0.235, CY + 0.10, 0.405)], 0.005, plastic, col)
    paddle = Mesh()
    paddle.slab(CX + 0.236, CY + 0.105, 0.398, 0.012, 0.024, 0.012, 0.005, seg=24)
    build('Office chair lever paddle', paddle, plastic, col)

    # --- seat ------------------------------------------------------------------------------------
    pan = Mesh()
    pan.slab(CX, SEAT_Y, 0.436, SEAT_A - 0.015, SEAT_B - 0.015, 0.02, 0.008)
    build('Office chair seat pan', pan, plastic, col)

    def seat_contour(xl, yl):
        z = 0.012 * xl ** 4                                    # side bolsters
        if yl > 0.45:
            z -= 0.026 * ((yl - 0.45) / 0.55) ** 2             # waterfall front edge
        if yl < -0.55:
            z += 0.008 * ((-yl - 0.55) / 0.45)                 # raised rear
        z -= 0.006 * math.exp(-(xl * xl + (yl + 0.15) ** 2) / 0.18)   # a gentle dish where you sit
        return z

    seat = Mesh()
    seat.slab(CX, SEAT_Y, SEAT_BOTTOM, SEAT_A, SEAT_B, SEAT_T, 0.03, n=3.2, seg=64, contour=seat_contour)
    build('Office chair seat cushion', seat, fabric, col, smooth_angle=70)

    # --- T-arms ----------------------------------------------------------------------------------
    posts, pads = Mesh(), Mesh()
    for side in (-1, 1):
        x = CX + side * ARM_X
        posts.box((x - 0.016, SEAT_Y - 0.03, 0.42), (x + 0.016, SEAT_Y + 0.025, ARM_PAD_Z))
        posts.box((x - 0.012, SEAT_Y + 0.025, 0.58), (x + 0.012, SEAT_Y + 0.036, 0.605))  # height button
        pads.slab(x, SEAT_Y + 0.005, ARM_PAD_Z, 0.042, 0.125, 0.028, 0.012, n=3.0, seg=40)
    build('Office chair arm posts', posts, black, col, bevel=0.005)
    build('Office chair arm pads', pads, plastic, col, smooth_angle=70)

    # --- backrest --------------------------------------------------------------------------------
    nu, nv = 28, 24
    panel = Mesh()
    grid = [[back_point(-1 + 2 * i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)]
    verts = [p for row in grid for p in row]
    faces = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i)
             for j in range(nv) for i in range(nu)]
    panel.add(verts, faces)
    obj = build('Office chair mesh back', panel, mesh_mat, col, smooth_angle=80)
    solid = obj.modifiers.new('Solidify', 'SOLIDIFY')
    solid.thickness = 0.005
    solid.offset = 0.0

    # The frame round the mesh, a little behind its edge.
    loop = []
    for j in range(0, 13):                      # right side, up
        loop.append(back_point(1.0, j / 12, 0.006))
    for i in range(1, 12):                      # top edge, right to left
        loop.append(back_point(1 - 2 * i / 12, 1.0, 0.006))
    for j in range(12, -1, -1):                 # left side, down
        loop.append(back_point(-1.0, j / 12, 0.006))
    for i in range(1, 12):                      # bottom edge, left to right
        loop.append(back_point(-1 + 2 * i / 12, 0.0, 0.006))
    tube('Office chair back frame', loop, 0.014, black, col, cyclic=True)

    # A lumbar bar across the back, and the spine from under the seat up to it.
    lumbar_v = 0.27
    tube('Office chair lumbar bar', [back_point(-1 + 2 * i / 10, lumbar_v, 0.03) for i in range(11)], 0.011, black, col)
    lp = back_point(0, lumbar_v, 0.03)
    bp = back_point(0, 0.0, 0.02)
    tube('Office chair spine', [(CX, CY - 0.02, 0.42), (CX, CY - 0.12, 0.42), (CX, bp[1] - 0.05, 0.47),
                               (CX, bp[1] - 0.035, bp[2]), (CX, lp[1], lp[2])], 0.022, black, col)

    print('OFFICE CHAIR built:', sorted(o.name for o in col.objects if o.name.startswith('Office chair')))
    if '--save' in sys.argv:
        bpy.ops.wm.save_mainfile()


main()
