"""Replace the plain wireless mouse on the desk mat in model/Minimal_Reacto_Room.blend with an
MX Master 3S style mouse (graphite): a sculpted right-handed body about 125 x 84 x 51 mm, high
at the back and sloping down to the right, with a wide thumb rest on the left; a knurled steel
scroll wheel in a slot between the buttons, the mode-shift button behind it, a thumb wheel and
back/forward buttons on the left side.

All parts are parented to one empty, "MX Master 3S", which rides on the standing desk's lift
(it's in build_standing_desk.RIDERS, so it follows the top up and down).

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender -b model/Minimal_Reacto_Room.blend \
      --python scripts/build_mx_master.py -- --save
then re-export the room with scripts/export_room.py.
"""
import math
import sys

import bpy
from mathutils import Vector

COLLECTION = '02 Workstation'
OLD = ('Wireless mouse', 'MX Master 3S')
ROOT_NAME = 'MX Master 3S'
LIFT_NAME = 'Standing desk lift'

MAT_TOP = 0.787              # the desk mat's surface
CENTER = (-0.640, 1.170)     # on the mat, right of the keyboard
YAW = math.radians(7)        # nose turned a little towards the keyboard

LENGTH = 0.125
HEIGHT = 0.051
GLIDE = 0.0015               # the feet lift the body off the mat
N_SIDE = 2.6                 # superellipse exponent of the cross-section


def smooth_env(t, p):
    return max(0.0, 1 - abs(2 * t - 1) ** p) ** (1 / p)


def height(t):
    return HEIGHT * smooth_env(t, 3.5) * (0.50 + 0.50 * math.exp(-((t - 0.36) / 0.36) ** 2))


def half_widths(t):
    env = smooth_env(t, 2.6)
    right = 0.031 * env * (1 - 0.18 * t)
    left = 0.031 * env * (1 - 0.10 * t)
    flange = 0.015 * math.exp(-((t - 0.40) / 0.20) ** 2) * env
    return right, left, flange


def body_point(t, phi):
    """The body's surface: t from the back (0) to the nose (1), phi round the cross-section."""
    y = -LENGTH / 2 + t * LENGTH
    h = height(t)
    right, left, flange = half_widths(t)
    c, s = math.cos(phi), math.sin(phi)
    if s >= 0:
        zf = abs(s) ** (2 / N_SIDE)
        xc = math.copysign(abs(c) ** (2 / N_SIDE), c)
    else:
        zf = 0.0
        xc = math.copysign(abs(c) ** 0.25, c)
    if xc >= 0:
        x = xc * right
    else:
        x = xc * left
        x -= flange * (1 - zf) ** 2.5 * abs(xc)                      # thumb rest
        x += 0.004 * math.exp(-((zf - 0.55) / 0.16) ** 2) * math.exp(-((t - 0.5) / 0.18) ** 2) * abs(xc)   # thumb groove
    # The top falls away to the right.
    z = h * zf * (1 - 0.16 * max(-1.0, min(1.0, x / 0.03)))
    return Vector((x, y, z + GLIDE))


def material(name, color, metallic, roughness):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    return mat


class Mesh:
    def __init__(self):
        self.verts, self.faces = [], []

    def add(self, verts, faces):
        off = len(self.verts)
        self.verts.extend(tuple(v) for v in verts)
        self.faces.extend(tuple(i + off for i in f) for f in faces)

    def loft(self, sections):
        n = len(sections[0])
        verts = [p for s in sections for p in s]
        faces = []
        for k in range(len(sections) - 1):
            a, b = k * n, (k + 1) * n
            faces += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]
        for s, base in ((sections[0], 0), (sections[-1], (len(sections) - 1) * n)):
            c = len(verts)
            verts.append(tuple(sum(p[i] for p in s) / n for i in range(3)))
            faces += [(base + j, base + (j + 1) % n, c) for j in range(n)]
        self.add(verts, faces)

    def wheel(self, center, axis, radius, width, teeth=0, seg=48):
        axis = Vector(axis).normalized()
        u = axis.orthogonal().normalized()
        v = axis.cross(u)
        c = Vector(center)
        rings = []
        for h, shrink in ((-width / 2, 0.92), (-width / 2 * 0.7, 1.0), (width / 2 * 0.7, 1.0), (width / 2, 0.92)):
            ring = []
            for i in range(seg):
                a = 2 * math.pi * i / seg
                r = radius * shrink * (0.965 if teeth and i % 2 else 1.0)
                ring.append(tuple(c + axis * h + (u * math.cos(a) + v * math.sin(a)) * r))
            rings.append(ring)
        self.loft(rings)

    def patch(self, t0, t1, hw, lift=0.0003, steps=12):
        """A thin strip on the top centre line, from t0 to t1 and hw either side."""
        sections = []
        for i in range(steps + 1):
            t = t0 + (t1 - t0) * i / steps
            top = body_point(t, math.pi / 2)
            w = hw * math.sin(math.pi * (0.08 + 0.84 * i / steps)) ** 0.25
            sections.append([(top.x - w, top.y, top.z + lift), (top.x + w, top.y, top.z + lift),
                             (top.x + w, top.y, top.z + lift - 0.0006), (top.x - w, top.y, top.z + lift - 0.0006)])
        self.loft(sections)


def left_surface(t, zf_target):
    """The point on the left side at a fraction of the local height, and its outward normal."""
    best = min((abs(body_point(t, math.pi / 2 + k * (math.pi / 2) / 200).z - GLIDE - zf_target * height(t)), k)
               for k in range(201))
    phi = math.pi / 2 + best[1] * (math.pi / 2) / 200
    p = body_point(t, phi)
    tangent_phi = body_point(t, phi + 0.01) - body_point(t, phi - 0.01)
    tangent_t = body_point(t + 0.01, phi) - body_point(t - 0.01, phi)
    n = tangent_t.cross(tangent_phi).normalized()
    if n.x > 0:
        n = -n
    return p, n


def build(name, mesh, mat, col, parent, smooth_angle=60):
    import bmesh
    me = bpy.data.meshes.new(name)
    me.from_pydata(mesh.verts, [], mesh.faces)
    me.validate()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(smooth_angle))
    obj = bpy.data.objects.new(name, me)
    col.objects.link(obj)
    obj.parent = parent
    return obj


def main():
    for obj in [o for o in bpy.data.objects if o.name.startswith(OLD)]:
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if isinstance(data, bpy.types.Mesh) and data.users == 0:
            bpy.data.meshes.remove(data)

    col = bpy.data.collections[COLLECTION]
    graphite = material('MX Master graphite', (0.040, 0.042, 0.046, 1), 0.0, 0.55)
    detail = material('MX Master detail grey', (0.13, 0.135, 0.14, 1), 0.0, 0.5)
    groove = material('MX Master groove', (0.004, 0.004, 0.005, 1), 0.0, 0.7)
    steel = material('MX Master steel wheel', (0.62, 0.62, 0.64, 1), 1.0, 0.28)

    root = bpy.data.objects.new(ROOT_NAME, None)
    col.objects.link(root)
    root.location = (CENTER[0], CENTER[1], MAT_TOP)
    root.rotation_euler = (0, 0, YAW)
    root.parent = bpy.data.objects.get(LIFT_NAME)    # at the origin, so this moves nothing

    body = Mesh()
    ts = [0.5 - 0.5 * math.cos(math.pi * (0.012 + 0.976 * i / 47)) for i in range(48)]
    body.loft([[body_point(t, 2 * math.pi * j / 64) for j in range(64)] for t in ts])
    build('MX Master 3S body', body, graphite, col, root, smooth_angle=85)

    # The split between the two buttons, the wheel's slot and the mode-shift button behind it.
    lines = Mesh()
    lines.patch(0.86, 0.995, 0.0005)
    lines.patch(0.66, 0.86, 0.0068)
    build('MX Master 3S slot', lines, groove, col, root)
    shift = Mesh()
    shift.patch(0.585, 0.635, 0.0042, lift=0.0006)
    build('MX Master 3S shift button', shift, detail, col, root)

    t_wheel = 0.76
    top = body_point(t_wheel, math.pi / 2)
    wheel = Mesh()
    wheel.wheel((top.x, top.y, top.z - 0.0062), (1, 0, 0), 0.0105, 0.0075, teeth=1, seg=72)
    build('MX Master 3S scroll wheel', wheel, steel, col, root, smooth_angle=30)

    # The thumb wheel and the back/forward buttons on the left side.
    p, n = left_surface(0.60, 0.58)
    thumb = Mesh()
    axis = Vector((0.0, 0.0, 1.0)) - n * 0.35
    thumb.wheel(tuple(p - n * 0.0055), tuple(axis), 0.0085, 0.0045, teeth=1, seg=40)
    build('MX Master 3S thumb wheel', thumb, detail, col, root, smooth_angle=30)
    buttons = Mesh()
    for t in (0.40, 0.49):
        q, m = left_surface(t, 0.40)
        along = Vector((0, 1, 0))
        up = m.cross(along).normalized()
        if up.z < 0:
            up = -up
        sections = []
        for depth in (-0.002, 0.0006):
            c = q + m * depth
            sections.append([tuple(c + along * dx + up * dz) for dx, dz in
                             ((-0.0055, -0.0022), (0.0055, -0.0022), (0.0055, 0.0022), (-0.0055, 0.0022))])
        buttons.loft(sections)
    build('MX Master 3S side buttons', buttons, detail, col, root, smooth_angle=40)

    print('MX MASTER built at', tuple(round(c, 3) for c in root.location))
    if '--save' in sys.argv:
        bpy.ops.wm.save_mainfile()


main()
