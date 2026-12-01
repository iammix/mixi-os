"""Add two small things to the record console in model/Minimal_Reacto_Room.blend: a pair of
headphones lying on the amplifier (scripts/build_amplifier.py), and a brass bookend at the end of
the records.

The headphones lie on their pads with the band flat behind them, all parented to one empty,
"Headphones". The bookend is an open arch on a foot, so the last record's cover shows through it. It's
parented to an empty, "Record bookend", whose origin is where the last record touches it: the site
slides that along as the records fan out (see src/components/room/RecordRack.tsx).

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender -b model/Minimal_Reacto_Room.blend \
      --python scripts/build_console_extras.py -- --save
then re-export the room with scripts/export_room.py.
"""
import math
import sys

import bpy

COLLECTION = '04 Vinyl listening'
HEADPHONES, BOOKEND = 'Headphones', 'Record bookend'

# World x, y, z of the headphones on the amplifier's top, and which way they're turned.
HEADPHONES_AT = (0.835, 1.395, 0.3975)
HEADPHONES_TURN = math.radians(-28)
BAND_A, BAND_B = 0.078, 0.118     # half the band's width, and how far it reaches behind the cups
CUP_RX, CUP_RY = 0.037, 0.045
CUP_X, CUP_Y = 0.074, -0.018
BAND_Z = 0.020                    # height of the band's middle

# Where the stack of nine records ends; the site moves it.
BOOKEND_AT = (1.3065, 1.40, 0.222)
ARCH_DEPTH, ARCH_H, ROD = 0.15, 0.15, 0.0042
FOOT_W, FOOT_T = 0.075, 0.006


def material(name, color, metallic, roughness):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    return mat


def make_object(name, mesh, mat, parent, col, bevel=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(mesh[0], [], mesh[1])
    me.validate()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(40))
    obj = bpy.data.objects.new(name, me)
    col.objects.link(obj)
    obj.parent = parent
    if bevel:
        mod = obj.modifiers.new('Bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        mod.limit_method = 'ANGLE'
    return obj


def join(*parts):
    verts, faces = [], []
    for v, f in parts:
        off = len(verts)
        verts += v
        faces += [tuple(i + off for i in face) for face in f]
    return verts, faces


def box(x0, x1, y0, y1, z0, z1):
    v = [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    return v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def lathe(cx, cy, profile, seg=40):
    """An oval solid from (scale, z) rings, bottom to top, capped at both ends."""
    verts = [(cx + CUP_RX * s * math.cos(2 * math.pi * i / seg), cy + CUP_RY * s * math.sin(2 * math.pi * i / seg), z)
             for s, z in profile for i in range(seg)]
    faces = [(k * seg + i, k * seg + (i + 1) % seg, (k + 1) * seg + (i + 1) % seg, (k + 1) * seg + i)
             for k in range(len(profile) - 1) for i in range(seg)]
    last = (len(profile) - 1) * seg
    return verts, faces + [tuple(reversed(range(seg))), tuple(range(last, last + seg))]


def band(a0, a1, thick, width, seg=48, inset=0.0):
    """A strip standing on edge round the band's arc, from angle a0 to a1."""
    verts = []
    for i in range(seg + 1):
        a = a0 + (a1 - a0) * i / seg
        for off, z in ((-thick / 2 - inset, -width / 2), (thick / 2 - inset, -width / 2), (thick / 2 - inset, width / 2), (-thick / 2 - inset, width / 2)):
            verts.append(((BAND_A + off) * math.cos(a), (BAND_B + off) * math.sin(a), BAND_Z + z))
    faces = [(4 * i + k, 4 * i + (k + 1) % 4, 4 * i + 4 + (k + 1) % 4, 4 * i + 4 + k) for i in range(seg) for k in range(4)]
    return verts, [tuple(reversed(f)) for f in faces] + [(0, 1, 2, 3), tuple(4 * seg + k for k in (3, 2, 1, 0))]


def rod_along(points, r, seg=12):
    """A round rod through points in the plane x = r (so it just touches x = 0)."""
    verts, n = [], len(points)
    for i, (y, z) in enumerate(points):
        (ya, za), (yb, zb) = points[max(0, i - 1)], points[min(n - 1, i + 1)]
        d = math.hypot(yb - ya, zb - za)
        ny, nz = -(zb - za) / d, (yb - ya) / d
        for k in range(seg):
            t = 2 * math.pi * k / seg
            verts.append((r + r * math.cos(t), y + r * math.sin(t) * ny, z + r * math.sin(t) * nz))
    faces = [(i * seg + k, (i + 1) * seg + k, (i + 1) * seg + (k + 1) % seg, i * seg + (k + 1) % seg) for i in range(n - 1) for k in range(seg)]
    return verts, faces


def clear_old(col):
    for obj in [o for o in col.all_objects if o.name.startswith((HEADPHONES, BOOKEND))]:
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if isinstance(data, bpy.types.Mesh) and data.users == 0:
            bpy.data.meshes.remove(data)


def empty(name, location, turn, col):
    root = bpy.data.objects.new(name, None)
    col.objects.link(root)
    root.location = location
    root.rotation_euler = (0, 0, turn)
    return root


def headphones(col):
    leather = material('Headphones tan leather', (0.36, 0.15, 0.055, 1), 0.0, 0.6)
    shell = material('Headphones shell', (0.03, 0.03, 0.032, 1), 0.2, 0.45)
    metal = material('Headphones metal', (0.75, 0.74, 0.72, 1), 0.9, 0.35)
    root = empty(HEADPHONES, HEADPHONES_AT, HEADPHONES_TURN, col)

    pads, shells, caps, yokes = [], [], [], []
    for side in (-1, 1):
        x = side * CUP_X
        pads.append(lathe(x, CUP_Y, [(0.82, 0), (0.95, 0.003), (1.0, 0.008), (0.95, 0.014), (0.85, 0.016)]))
        shells.append(lathe(x, CUP_Y, [(0.90, 0.015), (0.97, 0.018), (0.97, 0.027), (0.90, 0.033), (0.70, 0.036)]))
        caps.append(lathe(x, CUP_Y, [(0.56, 0.0355), (0.56, 0.0375), (0.50, 0.0385)]))
        # The metal slider from the band down to the cup.
        x0, x1 = sorted((x - 0.005, x + 0.005))
        yokes.append(box(x0, x1, CUP_Y + CUP_RY * 0.70, 0.045, BAND_Z + 0.004, BAND_Z + 0.010))
    make_object('Headphones pads', join(*pads), leather, root, col)
    make_object('Headphones shells', join(*shells), shell, root, col)
    make_object('Headphones metal', join(*caps, *yokes), metal, root, col)
    make_object('Headphones band', band(math.radians(12), math.radians(168), 0.005, 0.024), shell, root, col, bevel=0.001)
    make_object('Headphones band pad', band(math.radians(38), math.radians(142), 0.012, 0.028, inset=0.004), leather, root, col, bevel=0.003)


def bookend(col):
    brass = material('Bookend brass', (0.62, 0.40, 0.14, 1), 0.9, 0.35)
    root = empty(BOOKEND, BOOKEND_AT, 0, col)
    half, r = ARCH_DEPTH / 2, ARCH_DEPTH / 2
    # Up, round the top and down again.
    path = [(-half, 0), (-half, ARCH_H - r)]
    path += [(-r * math.cos(math.pi * i / 24), ARCH_H - r + r * math.sin(math.pi * i / 24)) for i in range(1, 24)]
    path += [(half, ARCH_H - r), (half, 0)]
    make_object('Record bookend arch', rod_along(path, ROD), brass, root, col)
    make_object('Record bookend foot', box(0, FOOT_W, -half - 0.012, half + 0.012, 0, FOOT_T), brass, root, col, bevel=0.0015)


def main():
    col = bpy.data.collections[COLLECTION]
    clear_old(col)
    headphones(col)
    bookend(col)


main()
if '--save' in sys.argv:
    bpy.ops.wm.save_mainfile()
