"""Add a pair of reading glasses on the side table by the books, and a pull-cord on the floor lamp, to
the reading corner in model/Minimal_Reacto_Room.blend.

A throw blanket over the lounge chair's arm used to be added too (blanket(), draped by a cloth
simulation over the chair's arm and seat); it has been taken off, and running this removes it if
it's still there. The cord is parented to an empty, "Lamp pull cord", whose origin is where it
leaves the shade: the site tugs it and switches the lamp (see src/components/room/LampCord.tsx).

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender -b model/Minimal_Reacto_Room.blend \
      --python scripts/build_reading_corner.py -- --save
then re-export the room with scripts/export_room.py.
"""
import math
import sys

import bpy
from mathutils import Matrix, Vector

COLLECTION = '05 Lounge'
BLANKET, GLASSES, CORD = 'Lounge throw blanket', 'Reading spectacles', 'Lamp pull cord'

# The arm it's over, and what it falls on. In the arm's own axes +x is away from the seat and +y is
# the front of the chair.
ARM = 'Lounge leather arm pad.001'
FALLS_ON = [ARM, 'Lounge walnut arm shell.001', 'Lounge leather seat', 'Lounge plywood seat shell', 'Lounge padded leather back']
BLANKET_X = (-0.27, 0.235)
BLANKET_Y = (-0.12, 0.47)
CELL = 0.012
ABOVE = 0.010
FRAMES = 90
WOOL = 0.007
# Rows from each end: the fringe, then a stripe, a gap and a thinner stripe.
FRINGE, STRIPES = 2, {4, 5, 6, 8}

GLASSES_AT = (1.335, -0.700, 0.4905)
GLASSES_TURN = math.radians(30)

# Where the cord hangs from, just inside the shade on the side facing the hero camera.
CORD_AT = (1.975, -0.825, 1.325)
CORD_LENGTH = 0.20


def material(name, color, metallic, roughness, alpha=1.0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Alpha'].default_value = alpha
    return mat


def make_object(name, mesh, mat, parent, col):
    me = bpy.data.meshes.new(name)
    me.from_pydata(mesh[0], [], mesh[1])
    me.validate()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(50))
    obj = bpy.data.objects.new(name, me)
    col.objects.link(obj)
    obj.parent = parent
    return obj


def join(*parts):
    verts, faces = [], []
    for v, f in parts:
        off = len(verts)
        verts += v
        faces += [tuple(i + off for i in face) for face in f]
    return verts, faces


def tube(points, r, closed=False, seg=10):
    """A round tube through 3D points."""
    pts = [Vector(p) for p in points]
    n = len(pts)
    verts, faces = [], []
    for i, p in enumerate(pts):
        before = pts[(i - 1) % n] if closed or i else pts[0]
        after = pts[(i + 1) % n] if closed or i < n - 1 else pts[-1]
        d = (after - before).normalized()
        side = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0))).normalized()
        up = side.cross(d)
        for k in range(seg):
            a = 2 * math.pi * k / seg
            verts.append(tuple(p + side * (r * math.cos(a)) + up * (r * math.sin(a))))
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        for k in range(seg):
            m = (k + 1) % seg
            faces.append((i * seg + k, j * seg + k, j * seg + m, i * seg + m))
    if not closed:
        faces += [tuple(range(seg)), tuple(reversed(range((n - 1) * seg, n * seg)))]
    return verts, faces


def lathe(profile, seg=24):
    """A solid turned round z from (radius, z) rings, top to bottom."""
    verts = [(r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z) for r, z in profile for i in range(seg)]
    faces = [(k * seg + i, (k + 1) * seg + i, (k + 1) * seg + (i + 1) % seg, k * seg + (i + 1) % seg)
             for k in range(len(profile) - 1) for i in range(seg)]
    last = (len(profile) - 1) * seg
    return verts, faces + [tuple(range(seg)), tuple(reversed(range(last, last + seg)))]


def clear_old(col):
    for obj in [o for o in bpy.data.objects if o.name.startswith((BLANKET, GLASSES, CORD))]:
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if isinstance(data, bpy.types.Mesh) and data.users == 0:
            bpy.data.meshes.remove(data)


def blanket(col):
    wool = material('Throw blanket ochre wool', (0.50, 0.245, 0.055, 1), 0.0, 0.95)
    cream = material('Throw blanket cream wool', (0.80, 0.72, 0.58, 1), 0.0, 0.95)
    arm = bpy.data.objects[ARM]
    top = max(c[2] for c in arm.bound_box) + ABOVE

    nx = round((BLANKET_X[1] - BLANKET_X[0]) / CELL)
    ny = round((BLANKET_Y[1] - BLANKET_Y[0]) / CELL)
    at = lambda i, j: (BLANKET_X[0] + i * CELL, BLANKET_Y[0] + j * CELL)
    verts = [(*at(i, j), top) for j in range(ny + 1) for i in range(nx + 1)]
    faces, stripe = [], []
    for j in range(ny):
        row = min(j, ny - 1 - j)
        for i in range(nx):
            faces.append(tuple(a + b * (nx + 1) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))))
            stripe.append(row in STRIPES or row < FRINGE)
    me = bpy.data.meshes.new(BLANKET)
    me.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(BLANKET, me)
    col.objects.link(obj)
    obj.matrix_world = arm.matrix_world.copy()

    # It rests on the middle of the arm; the rest falls.
    rests = obj.vertex_groups.new(name='Rests')
    rests.add([k for k, (x, y, _) in enumerate(verts) if abs(x) < 0.045 and y < 0.165], 1.0, 'REPLACE')

    scene = bpy.context.scene
    frame = scene.frame_current
    colliders = [bpy.data.objects[n] for n in FALLS_ON]
    for c in colliders:
        c.modifiers.new('Draping', 'COLLISION')
        c.collision.thickness_outer = 0.004
        c.collision.cloth_friction = 30
    cloth = obj.modifiers.new('Draping', 'CLOTH')
    s = cloth.settings
    s.quality = 10
    s.mass = 0.25
    s.tension_stiffness = s.compression_stiffness = 20
    s.shear_stiffness = 8
    s.bending_stiffness = 0.35
    s.air_damping = 2
    s.vertex_group_mass = 'Rests'
    cloth.collision_settings.distance_min = 0.004
    cloth.collision_settings.collision_quality = 4
    cloth.collision_settings.use_self_collision = True
    cloth.collision_settings.self_distance_min = 0.004
    cloth.point_cache.frame_start, cloth.point_cache.frame_end = 1, FRAMES
    for f in range(1, FRAMES + 1):
        scene.frame_set(f)
    graph = bpy.context.evaluated_depsgraph_get()
    draped = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
    obj.modifiers.clear()
    for c in colliders:
        c.modifiers.remove(c.modifiers['Draping'])
    scene.frame_set(frame)

    # Cut the ends into a fringe: every other cell of the last rows goes.
    points = [tuple(v.co) for v in draped.vertices]
    kept = [k for k in range(len(faces)) if not (min(k // nx, ny - 1 - k // nx) < FRINGE and (k % nx) % 2)]
    final = bpy.data.meshes.new(BLANKET)
    final.from_pydata(points, [], [faces[k] for k in kept])
    final.materials.append(wool)
    final.materials.append(cream)
    for p, k in zip(final.polygons, kept):
        p.material_index = 1 if stripe[k] else 0
        p.use_smooth = True
    obj.vertex_groups.clear()
    obj.data = final
    for old in (me, draped):
        bpy.data.meshes.remove(old)
    thick = obj.modifiers.new('Wool', 'SOLIDIFY')
    thick.thickness, thick.offset = WOOL, 1
    lo = min((obj.matrix_world @ Vector(p)).z for p in points)
    print(f'Blanket: {len(points)} points, hangs to {lo:.3f}')


def glasses(col):
    gold = material('Spectacles gold', (0.72, 0.47, 0.16, 1), 0.9, 0.3)
    lens = material('Spectacles lens', (0.85, 0.92, 0.95, 1), 0.0, 0.05, alpha=0.22)
    root = bpy.data.objects.new(GLASSES, None)
    col.objects.link(root)
    root.location = GLASSES_AT
    root.rotation_euler = (0, 0, GLASSES_TURN)

    # Folded, standing on the rims and leaning back on the temples. -y is the front.
    rim, wire, gap = 0.0225, 0.0019, 0.034
    lean = Matrix.Translation((0, -0.010, wire)) @ Matrix.Rotation(math.radians(-24), 4, 'X')
    turn = lambda pts: [tuple(lean @ Vector(p)) for p in pts]
    parts, lenses = [], []
    for side in (-1, 1):
        ring = [(side * gap + rim * 1.08 * math.cos(2 * math.pi * i / 40), 0, rim + rim * math.sin(2 * math.pi * i / 40)) for i in range(40)]
        parts.append(tube(turn(ring), wire, closed=True))
        lenses.append((turn(ring), [tuple(range(40))]))
        # A temple folded behind, from its hinge across to past the other rim, its tip bent down.
        x = side * (gap + rim * 1.08 + 0.004)
        y = 0.009 + (0.005 if side > 0 else 0)
        hinge = [(side * (gap + rim * 1.06), 0, rim * 1.3), (x, 0.001, rim * 1.3), (x, y, rim * 1.3)]
        arm = [(x - side * 0.095, y, rim * 1.15), (x - side * 0.112, y, rim * 0.85), (x - side * 0.120, y, rim * 0.35)]
        parts.append(tube(turn(hinge + arm), wire * 0.9))
    bridge = [(0.0105 * math.cos(a), 0, rim * 1.25 + 0.006 * math.sin(a)) for a in [math.pi * i / 12 for i in range(13)]]
    parts.append(tube(turn(bridge), wire))
    make_object('Reading spectacles frame', join(*parts), gold, root, col)
    make_object('Reading spectacles lens glass', join(*lenses), lens, root, col)


def cord(col):
    thread = material('Pull cord thread', (0.75, 0.68, 0.55, 1), 0.0, 0.9)
    brass = material('Pull cord brass', (0.62, 0.40, 0.14, 1), 0.9, 0.35)
    root = bpy.data.objects.new(CORD, None)
    col.objects.link(root)
    root.location = CORD_AT
    make_object('Lamp pull cord thread', tube([(0, 0, 0), (0, 0, -CORD_LENGTH)], 0.0028), thread, root, col)
    z = -CORD_LENGTH
    bell = [(0.004, z + 0.012), (0.006, z + 0.006), (0.010, z - 0.004), (0.0145, z - 0.020), (0.0155, z - 0.028), (0.012, z - 0.034)]
    make_object('Lamp pull cord bell', lathe(bell), brass, root, col)


def main():
    col = bpy.data.collections[COLLECTION]
    clear_old(col)
    # The blanket is gone from the chair (December 2026); blanket() is kept should it come back.
    glasses(col)
    cord(col)


main()
if '--save' in sys.argv:
    bpy.ops.wm.save_mainfile()
