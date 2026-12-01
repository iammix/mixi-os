"""Add a stereo amplifier to the left compartment of the record console in model/Minimal_Reacto_Room.blend.

An old hi-fi amplifier: a dark case with a brushed aluminium front, two backlit level meters, a big
volume knob, a row of tone knobs and a power lamp. Its left end is behind the floor lamp's shade from
the hero camera, so it stands towards the console's middle divider. All parts are parented to one
empty, "Amplifier". The needles have their origins at their pivots and point straight up, and the
meter faces and the power lamp have materials of their own: the site swings and lights them (see
src/components/room/Amplifier.tsx).

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender -b model/Minimal_Reacto_Room.blend \
      --python scripts/build_amplifier.py -- --save
then re-export the room with scripts/export_room.py.
"""
import math
import sys

import bpy

COLLECTION = '04 Vinyl listening'
ROOT_NAME = 'Amplifier'

SHELF = 0.222                # top of the console's base
CENTER_X = 0.895
FRONT_Y = 1.25               # the front plate, a little back from the console's front edge

WIDTH, HEIGHT, DEPTH = 0.46, 0.165, 0.34
FOOT = 0.014
PLATE = 0.010                # thickness of the front plate
METERS = {'left': -0.100, 'right': 0.018}   # x of each meter's middle
METER_W, METER_H, METER_Z = 0.104, 0.066, 0.099
PIVOT_DROP = 0.024           # the needles' pivots, below the middle of the meter
NEEDLE = 0.047
SWING = math.radians(42)     # the scale runs this far either side of straight up


def material(name, color, metallic, roughness, emission=None, strength=1.0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    if emission:
        bsdf.inputs['Emission Color'].default_value = emission
        bsdf.inputs['Emission Strength'].default_value = strength
    return mat


def make_object(name, verts, faces, mat, parent, col, bevel=None, location=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(35))
    obj = bpy.data.objects.new(name, me)
    col.objects.link(obj)
    obj.parent = parent
    obj.location = location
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


def front_rect(cx, cz, w, h, y):
    """A rectangle facing the room (-y)."""
    return [(cx - w / 2, y, cz - h / 2), (cx + w / 2, y, cz - h / 2), (cx + w / 2, y, cz + h / 2), (cx - w / 2, y, cz + h / 2)], [(0, 1, 2, 3)]


def front_quad(points, y):
    return [(x, y, z) for x, z in points], [tuple(range(len(points)))]


def knob(cx, cz, r, length, seg=40):
    """A knob sticking out of the front plate, its rim turned over a little."""
    rings = [(r, 0.001), (r, -length + r * 0.08), (r * 0.92, -length)]
    verts, faces = [], []
    for radius, y in rings:
        verts += [(cx + radius * math.cos(2 * math.pi * i / seg), y, cz + radius * math.sin(2 * math.pi * i / seg)) for i in range(seg)]
    for k in range(len(rings) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            faces.append((k * seg + i, k * seg + j, (k + 1) * seg + j, (k + 1) * seg + i))
    faces.append(tuple(range(2 * seg, 3 * seg)))
    # Wound for -y to be outside.
    return verts, faces


def foot(cx, cy, r=0.018, seg=24):
    verts = [(cx + r * math.cos(2 * math.pi * i / seg), cy + r * math.sin(2 * math.pi * i / seg), z) for z in (0, FOOT + 0.001) for i in range(seg)]
    faces = [(i, (i + 1) % seg, seg + (i + 1) % seg, seg + i) for i in range(seg)]
    return verts, faces + [tuple(reversed(range(seg))), tuple(range(seg, 2 * seg))]


def tick(cx, pivot_z, angle, r0, r1, w, y):
    """A mark on a meter's scale, `angle` clockwise from straight up."""
    s, c = math.sin(angle), math.cos(angle)
    pts = [(r0, -w), (r0, w), (r1, w), (r1, -w)]
    return front_quad([(cx + r * s + o * c, pivot_z + r * c - o * s) for r, o in pts], y)


def arc(cx, pivot_z, a0, a1, r, w, y, seg=16):
    parts = []
    for i in range(seg):
        b0, b1 = a0 + (a1 - a0) * i / seg, a0 + (a1 - a0) * (i + 1) / seg
        parts.append(front_quad([
            (cx + rr * math.sin(b), pivot_z + rr * math.cos(b)) for rr, b in ((r - w, b0), (r - w, b1), (r + w, b1), (r + w, b0))
        ], y))
    return join(*parts)


def clear_old(col):
    for obj in [o for o in col.all_objects if o.name.startswith(ROOT_NAME)]:
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if isinstance(data, bpy.types.Mesh) and data.users == 0:
            bpy.data.meshes.remove(data)


def main():
    col = bpy.data.collections[COLLECTION]
    clear_old(col)

    silver = material('Amplifier brushed aluminum', (0.74, 0.73, 0.70, 1), 0.85, 0.38)
    case = material('Amplifier case', (0.035, 0.035, 0.037, 1), 0.3, 0.55)
    dark = material('Amplifier black', (0.008, 0.008, 0.009, 1), 0.0, 0.6)
    face = material('Amplifier meter face', (0.36, 0.30, 0.20, 1), 0.0, 0.6, emission=(1.0, 0.50, 0.12, 1))
    ink = material('Amplifier meter ink', (0.02, 0.018, 0.016, 1), 0.0, 0.8)
    red = material('Amplifier meter red', (0.55, 0.03, 0.02, 1), 0.0, 0.7)
    lamp = material('Amplifier power lamp', (0.16, 0.04, 0.015, 1), 0.0, 0.4, emission=(1.0, 0.22, 0.03, 1))

    root = bpy.data.objects.new(ROOT_NAME, None)
    col.objects.link(root)
    root.location = (CENTER_X, FRONT_Y, SHELF)

    w, top = WIDTH / 2, FOOT + HEIGHT
    make_object('Amplifier case', *box(-w + 0.006, w - 0.006, PLATE, DEPTH, FOOT, top - 0.004), case, root, col, bevel=0.004)
    make_object('Amplifier front', *box(-w, w, 0, PLATE, FOOT, top), silver, root, col, bevel=0.002)
    # Feet, and cooling slots in the top.
    feet = [foot(sx * (w - 0.05), y) for sx in (-1, 1) for y in (0.05, DEPTH - 0.05)]
    z = top - 0.0036
    slots = [([(x, y0, z), (x + 0.006, y0, z), (x + 0.006, y0 + 0.16, z), (x, y0 + 0.16, z)], [(0, 1, 2, 3)])
             for y0 in (0.10,) for x in [-0.15 + 0.014 * i for i in range(22)]]
    make_object('Amplifier feet and vents', *join(*feet, *slots), dark, root, col)

    # The meters: a black surround, a backlit face with a scale on it, and a needle.
    surrounds, scales, reds = [], [], []
    pivot_z = FOOT + METER_Z - PIVOT_DROP
    for side, cx in METERS.items():
        cz = FOOT + METER_Z
        surrounds.append(front_rect(cx, cz, METER_W + 0.008, METER_H + 0.008, -0.0006))
        make_object(f'Amplifier meter {side}', *front_rect(cx, cz, METER_W, METER_H, -0.0012), face, root, col)
        y = -0.0017
        redline = SWING * 0.4
        scales.append(arc(cx, pivot_z, -SWING, redline, 0.041, 0.0006, y))
        reds.append(arc(cx, pivot_z, redline, SWING, 0.041, 0.0013, y, seg=8))
        for i in range(9):
            a = -SWING + 2 * SWING * i / 8
            (reds if a > redline else scales).append(tick(cx, pivot_z, a, 0.041, 0.046 if i % 2 else 0.0485, 0.0007, y))
        # The needle points straight up from its pivot; a plate covers the pivot itself.
        blade = front_quad([(-0.0011, 0), (0.0011, 0), (0.0005, NEEDLE), (-0.0005, NEEDLE)], 0)
        make_object(f'Amplifier needle {side}', *blade, ink, root, col, location=(cx, -0.0024, pivot_z))
        surrounds.append(front_rect(cx, cz - METER_H / 2 + 0.0065, METER_W, 0.013, -0.0030))
    make_object('Amplifier meter surrounds', *join(*surrounds), dark, root, col)
    make_object('Amplifier meter scales', *join(*scales), ink, root, col)
    make_object('Amplifier meter redlines', *join(*reds), red, root, col)

    # The volume, the tone knobs, and a line on each to show where it's set.
    knobs, marks = [], []
    settings = [(0.152, FOOT + 0.098, 0.037, 0.028, 20)] + [
        (x, FOOT + 0.033, 0.0135, 0.016, a) for x, a in ((-0.128, -35), (-0.084, 10), (-0.040, -10), (0.004, 25))
    ]
    for x, z, r, length, degrees in settings:
        knobs.append(knob(x, z, r, length))
        marks.append(tick(x, z, math.radians(degrees), r * 0.45, r * 0.85, r * 0.045, -length - 0.0005))
    make_object('Amplifier knobs', *join(*knobs), silver, root, col)
    # A dark ring round each knob, so they stand out from the plate they're the same metal as.
    rings = [front_quad([(x + r * 1.13 * math.cos(2 * math.pi * i / 40), z + r * 1.13 * math.sin(2 * math.pi * i / 40)) for i in range(40)], -0.0005)
             for x, z, r, _, _ in settings]
    switches = [front_rect(x, FOOT + 0.033, 0.011, 0.018, -0.0006) for x in (0.130, 0.152, 0.174)]
    make_object('Amplifier markings', *join(*marks, *rings, *switches), dark, root, col)

    make_object('Amplifier power lamp', *front_quad(
        [(-0.195 + 0.0075 * math.cos(2 * math.pi * i / 24), FOOT + METER_Z + 0.0075 * math.sin(2 * math.pi * i / 24)) for i in range(24)],
        -0.0012), lamp, root, col)
    make_object('Amplifier power switch', *join(
        front_rect(-0.195, FOOT + 0.033, 0.026, 0.026, -0.0006)), dark, root, col)
    make_object('Amplifier power button', *box(-0.204, -0.186, -0.008, 0.0, FOOT + 0.024, FOOT + 0.042), silver, root, col, bevel=0.0015)

    for obj in root.children:
        if obj.type == 'MESH':
            obj.data.update()


main()
if '--save' in sys.argv:
    bpy.ops.wm.save_mainfile()
