"""Turn the desk in model/Minimal_Reacto_Room.blend into an electric standing desk.

The oak countertop stays as it is; its four fixed legs and rear crossbar are replaced by a
satin black two-column frame: T-feet, three-stage telescoping columns, motor housings, rails
under the top and a handset under the front edge (up, down and a height display).

The website moves it (src/components/room/StandingDesk.tsx), so the model is split by how far
each part travels:
  - "Standing desk feet": the feet and the columns' outer tubes. They stay put.
  - "Standing desk middle": the columns' middle tubes, which travel half as far as the top.
  - "Standing desk lift": an empty carrying the top, the rest of the frame and everything on the
    desk.

If one of the scripts that builds something on the desk (build_monitor_arm, build_mac_mini,
build_nuphy_keyboard) is run again, run this again after it so the new object rides along too.

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender -b model/Minimal_Reacto_Room.blend \
      --python scripts/build_standing_desk.py -- --save
then re-export the room with scripts/export_room.py.
"""
import math
import sys

import bpy

COLLECTION = '02 Workstation'
OLD_PREFIXES = ('Desk steel leg', 'Desk rear crossbar', 'Standing desk')
LIFT_NAME = 'Standing desk lift'
# Everything that goes up and down with the top (by the start of its name; children follow).
RIDERS = (
    'Solid oak desk', 'Desk mat', 'Desk cable tray', 'Desk lamp', 'Desk plant pot', 'Soil',
    'Rubber plant', 'Coffee cup', 'Coffee surface', 'Cup handle', 'Mac mini', 'NuPhy Air75 V2',
    'Wireless mouse', 'Monitor', 'Code editor line', 'Editor sidebar',
)

FLOOR = 0.021
TOP_UNDERSIDE = 0.729
LEG_X = (-1.62, -0.36)
COLUMN_Y = 1.40
FOOT_Y = (1.05, 1.71)
FOOT_TOP = 0.062

# The columns' tubes at sitting height: (width x, depth y, bottom z, top z). The top travels
# -0.06..0.40 m and the middle half that, which leaves over 10 cm of overlap at full height.
OUTER = (0.060, 0.092, FOOT_TOP, 0.46)
MIDDLE = (0.049, 0.081, 0.14, 0.58)
INNER = (0.038, 0.070, 0.25, TOP_UNDERSIDE - 0.02)

# The handset, under the front edge on the right: its face leans back a little.
HANDSET_X = (-0.47, -0.33)
HANDSET_FRONT = 0.992
HANDSET_BACK = 1.07
HANDSET_BOTTOM = 0.699


class Mesh:
    """Collects shapes into one mesh."""

    def __init__(self):
        self.verts, self.faces = [], []

    def add(self, verts, faces):
        off = len(self.verts)
        self.verts.extend(verts)
        self.faces.extend(tuple(i + off for i in f) for f in faces)

    def box(self, lo, hi):
        self.hull([(lo[0], lo[1]), (hi[0], lo[1]), (hi[0], hi[1]), (lo[0], hi[1])], lo[2], hi[2])

    def hull(self, outline, z0, z1):
        """An upright prism over a counterclockwise outline."""
        n = len(outline)
        v = [(x, y, z0) for x, y in outline] + [(x, y, z1) for x, y in outline]
        f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        f += [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
        self.add(v, f)

    def tube(self, cx, cy, size, r=0.012):
        w, d, z0, z1 = size
        self.hull(rounded(cx, cy, w / 2, d / 2, r), z0, z1)

    def foot(self, cx, hw, y0, y1):
        """A foot: rounded ends, sloping down from the column to thin tips."""
        z0, tip, top = FLOOR + 0.012, FLOOR + 0.024, FOOT_TOP
        ys = [(y0, tip), (COLUMN_Y - 0.09, top), (COLUMN_Y + 0.09, top), (y1, tip)]
        v = []
        for y, z in ys:
            v += [(cx - hw, y, z0), (cx + hw, y, z0), (cx + hw, y, z), (cx - hw, y, z)]
        f = [(0, 1, 2, 3), (15, 14, 13, 12)]
        for i in range(3):
            a, b = 4 * i, 4 * i + 4
            f += [(a + j, b + j, b + (j + 1) % 4, a + (j + 1) % 4) for j in range(4)]
        # Faces wound consistently; normals are recalculated in build().
        self.add(v, f)


def rounded(cx, cy, hw, hd, r, seg=5):
    pts = []
    for sx, sy, a0 in [(1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)]:
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((cx + sx * (hw - r) + r * math.cos(a), cy + sy * (hd - r) + r * math.sin(a)))
    return pts


def circle(cx, cy, r, seg=20):
    return [(cx + r * math.cos(2 * math.pi * i / seg), cy + r * math.sin(2 * math.pi * i / seg)) for i in range(seg)]


def material(name, color, metallic, roughness):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    return mat


def build(name, mesh, mat, col, parent=None, bevel=None, uvs=None):
    import bmesh
    me = bpy.data.meshes.new(name)
    me.from_pydata(mesh.verts, [], mesh.faces)
    me.validate()
    if uvs is None:
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
    else:
        layer = me.uv_layers.new(name='UVMap')
        for loop in me.loops:
            layer.data[loop.index].uv = uvs[loop.vertex_index]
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
        mod.segments = 2
        mod.limit_method = 'ANGLE'
        mod.angle_limit = math.radians(50)
    return obj


def on_face(u, h):
    """A point on the handset's front face, for x = u and height h above its bottom edge."""
    return (u, HANDSET_FRONT - 0.0006 + 0.25 * h, HANDSET_BOTTOM + h)


def face_patch(outline):
    """A flat patch lying just in front of the handset's face."""
    m = Mesh()
    m.add([on_face(u, h) for u, h in outline], [tuple(range(len(outline)))])
    return m


def clear_old():
    lift = bpy.data.objects.get(LIFT_NAME)
    if lift:
        for child in list(lift.children):
            child.parent = None
    for obj in [o for o in bpy.data.objects if o.name.startswith(OLD_PREFIXES)]:
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if isinstance(data, bpy.types.Mesh) and data.users == 0:
            bpy.data.meshes.remove(data)


def main():
    clear_old()
    col = bpy.data.collections[COLLECTION]
    black = bpy.data.materials['Satin black anodized']
    button = material('Standing desk button', (0.55, 0.55, 0.56, 1), 0.0, 0.5)
    display = material('Standing desk display', (0.01, 0.01, 0.012, 1), 0.0, 0.3)

    # The empty sits at the origin, so parenting to it moves nothing.
    lift = bpy.data.objects.new(LIFT_NAME, None)
    col.objects.link(lift)
    for obj in bpy.data.objects:
        if obj.parent is None and obj.name.startswith(RIDERS):
            obj.parent = lift

    feet, middle, frame = Mesh(), Mesh(), Mesh()
    for x in LEG_X:
        feet.foot(x, 0.038, *FOOT_Y)
        for y in (FOOT_Y[0] + 0.045, FOOT_Y[1] - 0.045):
            feet.hull(circle(x, y, 0.016), FLOOR, FLOOR + 0.013)
        feet.tube(x, COLUMN_Y, OUTER)
        middle.tube(x, COLUMN_Y, MIDDLE, 0.010)
        frame.tube(x, COLUMN_Y, INNER, 0.008)
        # The motor at the top of the column, and the bracket carrying the top.
        inward = 1 if x < -1 else -1
        xs = sorted((x - inward * 0.036, x + inward * 0.085))
        frame.box((xs[0], COLUMN_Y - 0.052, 0.628), (xs[1], COLUMN_Y + 0.052, TOP_UNDERSIDE - 0.006))
        frame.box((x - 0.03, 1.09, TOP_UNDERSIDE - 0.016), (x + 0.03, 1.67, TOP_UNDERSIDE))
    for y in (COLUMN_Y - 0.05, COLUMN_Y + 0.02):
        frame.box((LEG_X[0], y, TOP_UNDERSIDE - 0.032), (LEG_X[1], y + 0.03, TOP_UNDERSIDE - 0.002))

    # The handset: a wedge whose front leans back.
    x0, x1 = HANDSET_X
    f0, f1 = HANDSET_FRONT, HANDSET_FRONT + 0.25 * (TOP_UNDERSIDE - HANDSET_BOTTOM)
    handset = Mesh()
    handset.add(
        [(x0, f0, HANDSET_BOTTOM), (x1, f0, HANDSET_BOTTOM), (x1, HANDSET_BACK, HANDSET_BOTTOM), (x0, HANDSET_BACK, HANDSET_BOTTOM),
         (x0, f1, TOP_UNDERSIDE), (x1, f1, TOP_UNDERSIDE), (x1, HANDSET_BACK, TOP_UNDERSIDE), (x0, HANDSET_BACK, TOP_UNDERSIDE)],
        [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])

    build('Standing desk feet', feet, black, col, bevel=0.002)
    build('Standing desk middle', middle, black, col, bevel=0.0015)
    build('Standing desk frame', frame, black, col, lift, bevel=0.002)
    build('Standing desk handset', handset, black, col, lift)
    # Down and up arrows, and the display between them and the corner.
    cx, w, h0, h1 = -0.446, 0.008, 0.009, 0.021
    build('Standing desk button down', face_patch([(cx - w, h1), (cx, h0), (cx + w, h1)]), button, col, lift, uvs=[(0, 0)] * 3)
    cx += 0.028
    build('Standing desk button up', face_patch([(cx - w, h0), (cx + w, h0), (cx, h1)]), button, col, lift, uvs=[(0, 0)] * 3)
    build('Standing desk display', face_patch([(-0.394, 0.005), (-0.342, 0.005), (-0.342, 0.025), (-0.394, 0.025)]), display, col, lift,
          uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])

    print(f'STANDING DESK built; riding on it: {sorted(o.name for o in lift.children)}')
    if '--save' in sys.argv:
        bpy.ops.wm.save_mainfile()


main()
