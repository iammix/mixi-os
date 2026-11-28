"""Replace the generic keyboard on the desk in model/Minimal_Reacto_Room.blend with a NuPhy Air75 V2.

The Air75 V2 is a low-profile 75% board (84 keys, 315.6 x 132.6 mm), here in Basalt Black: a dark
wedge-shaped case, dark grey alphas, lighter grey modifiers, an orange Esc, and the light bar
along its left edge. It sits on the desk mat where the old keyboard was. All parts are parented
to one empty, "NuPhy Air75 V2", and the keycaps are merged into one mesh per colour to keep the
object count down.

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender -b model/Minimal_Reacto_Room.blend \
      --python scripts/build_nuphy_keyboard.py -- --save
then re-export the room with scripts/export_room.py.
"""
import math
import sys

import bpy
import bmesh

COLLECTION = '02 Workstation'
ROOT_NAME = 'NuPhy Air75 V2'
OLD_PREFIXES = ('Keyboard aluminum case', 'Keyboard key', 'Keyboard space bar', ROOT_NAME)

MAT_TOP = 0.787                 # top of the desk mat
CENTER = (-1.0805, 1.1795)      # where the old keyboard sat (world x, y); the front faces -y

WIDTH, DEPTH = 0.3156, 0.1326
FRONT_H, BACK_H = 0.0085, 0.0125   # case height at the front and back edges: the board is a wedge
CORNER = 0.006
U = 0.019                       # key pitch
GAP = 0.0024                    # space between neighbouring keycaps
CAP_H = 0.0038                  # low-profile keycap height
CAP_TAPER = 0.0012              # how much smaller a keycap's top is than its base, per side

# The 84-key 75% layout, back row first. Each key is (width in u, kind): a = alpha,
# m = modifier, e = the orange Esc.
LAYOUT = [
    [(1, 'e')] + [(1, 'm')] * 12 + [(1, 'm')] * 3,
    [(1, 'a')] * 13 + [(2, 'm'), (1, 'm')],
    [(1.5, 'm')] + [(1, 'a')] * 12 + [(1.5, 'm'), (1, 'm')],
    [(1.75, 'm')] + [(1, 'a')] * 11 + [(2.25, 'm'), (1, 'm')],
    [(2.25, 'm')] + [(1, 'a')] * 10 + [(1.75, 'm'), (1, 'm'), (1, 'm')],
    [(1.25, 'm')] * 3 + [(6.25, 'a')] + [(1, 'm')] * 3 + [(1, 'm')] * 3,
]


def material(name, color, metallic, roughness, emission=None, strength=0.0):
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


def case_height(y):
    """Height of the case's top at local y (front edge at -DEPTH/2)."""
    t = (y + DEPTH / 2) / DEPTH
    return FRONT_H + (BACK_H - FRONT_H) * t


def rounded_rect(hw, hd, r, seg=6):
    pts = []
    for cx, cy, a0 in [(1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)]:
        ox, oy = cx * (hw - r), cy * (hd - r)
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((ox + r * math.cos(a), oy + r * math.sin(a)))
    return pts


def case_mesh():
    outline = rounded_rect(WIDTH / 2, DEPTH / 2, CORNER)
    n = len(outline)
    verts = [(x, y, 0.0) for x, y in outline] + [(x, y, case_height(y)) for x, y in outline]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces += [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    return verts, faces


def add_cap(bm, x0, x1, y0, y1):
    """A tapered keycap from x0..x1, y0..y1 standing on the case top."""
    z0 = case_height((y0 + y1) / 2)
    z1 = z0 + CAP_H
    t = CAP_TAPER
    base = [bm.verts.new(v) for v in [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]]
    top = [bm.verts.new(v) for v in [(x0 + t, y0 + t, z1), (x1 - t, y0 + t, z1), (x1 - t, y1 - t, z1), (x0 + t, y1 - t, z1)]]
    bm.faces.new(top)
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((base[i], base[j], top[j], top[i]))


def make_object(name, verts_faces_or_bm, mat, parent, col, bevel=None):
    me = bpy.data.meshes.new(name)
    if isinstance(verts_faces_or_bm, bmesh.types.BMesh):
        verts_faces_or_bm.to_mesh(me)
        verts_faces_or_bm.free()
    else:
        me.from_pydata(*verts_faces_or_bm[:1], [], verts_faces_or_bm[1])
    me.validate()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(35))
    obj = bpy.data.objects.new(name, me)
    col.objects.link(obj)
    obj.parent = parent
    if bevel:
        mod = obj.modifiers.new('Bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        mod.limit_method = 'ANGLE'
    return obj


def clear_old():
    for obj in [o for o in bpy.data.objects if o.name.startswith(OLD_PREFIXES)]:
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if isinstance(data, bpy.types.Mesh) and data.users == 0:
            bpy.data.meshes.remove(data)


def main():
    clear_old()
    col = bpy.data.collections[COLLECTION]

    case_mat = material('NuPhy case basalt', (0.045, 0.046, 0.05, 1), 0.6, 0.42)
    mats = {
        'a': material('NuPhy keycap dark', (0.028, 0.028, 0.031, 1), 0.0, 0.55),
        'm': material('NuPhy keycap grey', (0.11, 0.112, 0.118, 1), 0.0, 0.55),
        'e': material('NuPhy keycap orange', (0.85, 0.22, 0.04, 1), 0.0, 0.5),
    }
    light = material('NuPhy light bar', (0.9, 0.95, 1, 1), 0.0, 0.3, emission=(0.55, 0.8, 1, 1), strength=2.0)

    root = bpy.data.objects.new(ROOT_NAME, None)
    col.objects.link(root)
    root.location = (CENTER[0], CENTER[1], MAT_TOP)

    make_object('NuPhy Air75 V2 case', case_mesh(), case_mat, root, col, bevel=0.0012)

    # Keycaps, laid out from the top-left corner of the key area.
    margin_x = (WIDTH - 16 * U) / 2
    margin_y = (DEPTH - 6 * U) / 2
    caps = {k: bmesh.new() for k in mats}
    for r, row in enumerate(LAYOUT):
        y1 = DEPTH / 2 - margin_y - r * U
        x = -WIDTH / 2 + margin_x
        for w, kind in row:
            add_cap(caps[kind], x + GAP / 2, x + w * U - GAP / 2, y1 - U + GAP / 2, y1 - GAP / 2)
            x += w * U
    names = {'a': 'NuPhy Air75 V2 keycaps', 'm': 'NuPhy Air75 V2 modifiers', 'e': 'NuPhy Air75 V2 esc'}
    for kind, bm in caps.items():
        make_object(names[kind], bm, mats[kind], root, col)

    # The light bar: a thin glowing strip along the left side of the case.
    x = -WIDTH / 2 - 0.0002
    y0, y1 = -DEPTH / 2 + 0.025, DEPTH / 2 - 0.025
    z0, z1 = 0.0035, 0.0055
    bar = [(x, y0, z0), (x, y0, z1), (x, y1, z1), (x, y1, z0)]
    make_object('NuPhy Air75 V2 light bar', (bar, [(0, 1, 2, 3)]), light, root, col)

    print(f'NUPHY built: {len([o for o in col.objects if o.name.startswith("NuPhy")])} objects')
    if '--save' in sys.argv:
        bpy.ops.wm.save_mainfile()


main()
