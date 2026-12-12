"""Render the Windworks clearing as an orbit around the same fixed subject mark."""

import bpy, numpy as np, math, random, argparse, sys
from pathlib import Path
from math import sin, cos, pi, exp, hypot, sqrt
from mathutils import Vector

r = random.Random(3302)
sys.path.insert(0, str(Path(__file__).resolve().parent))
from botany import plant_border
from ridge import plant_hedgerows

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument("--frames", type=int, nargs="*", default=[0])
parser.add_argument("--samples", type=int, default=8)
parser.add_argument("--build", type=Path, required=True)
parser.add_argument("--probe", type=Path)
parser.add_argument("--save-master", type=Path)
parser.add_argument("--yaw-offset", type=float, default=0)
parser.add_argument("--prefix", default="view")
parser.add_argument("--width", type=int, default=860)
parser.add_argument("--views", type=int, default=20)
args = parser.parse_args(
    sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
)
bpy.ops.wm.read_factory_settings(use_empty=True)
args.build.mkdir(exist_ok=True, parents=True)
if args.probe:
    probe_path = args.probe.resolve()
else:
    # The world studio light is a real Greg Zaal panorama supplied CC0 with Blender.
    directory = Path(bpy.utils.system_resource("DATAFILES"))
    probe_path = directory / "studiolights" / "world" / "forest.exr"
    if not probe_path.is_file():
        raise FileNotFoundError("Pass --probe path/to/forest-canopy.hdr")
    reduced = bpy.data.images.load(str(probe_path))
    reduced.scale(512, 256)
    reduced.file_format = "HDR"
    probe_path = args.build / "forest-canopy.hdr"
    reduced.filepath_raw = str(probe_path)
    reduced.save()
    bpy.data.images.remove(reduced)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = args.samples
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = 2
scene.cycles.transparent_max_bounces = 3
scene.render.resolution_x = args.width
scene.render.resolution_y = round(args.width / 1.42)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = 0.03
scene.render.use_persistent_data = True


def srgb(c):
    c = tuple(int(c.lstrip("#")[i : i + 2], 16) / 255 for i in (0, 2, 4))
    return tuple(t / 12.92 if t <= 0.04045 else ((t + 0.055) / 1.055) ** 2.4 for t in c)


def mix(a, b, v):
    return tuple(u + (w - u) * v for u, w in zip(a, b))


def shade(c, v):
    return tuple(t * v for t in c)


def aim(obj, pt):
    obj.rotation_euler = (Vector(pt) - obj.location).to_track_quat("-Z", "Y").to_euler()


def link(nt, src, source, dest, input):
    nt.links.new(src.outputs[source], dest.inputs[input])


def mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree.nodes.get("Principled BSDF"), m.node_tree


def coloredmat(name, trans=0.0):
    m, bs, nt = mat(name)
    a = nt.nodes.new("ShaderNodeVertexColor")
    a.layer_name = "Pigment"
    link(nt, a, "Color", bs, "Base Color")
    bs.inputs["Roughness"].default_value = 0.86
    bs.inputs["Specular IOR Level"].default_value = 0.20
    if trans:
        leaf = nt.nodes.new("ShaderNodeBsdfTranslucent")
        link(nt, a, "Color", leaf, "Color")
        mixnode = nt.nodes.new("ShaderNodeMixShader")
        mixnode.inputs[0].default_value = trans
        link(nt, bs, 0, mixnode, 1)
        link(nt, leaf, 0, mixnode, 2)
        link(nt, mixnode, 0, nt.nodes["Material Output"], "Surface")
    return m


mat_grass = coloredmat("Greenery • diffuse & transmitted warm edges", 0.22)
mat_flowers = coloredmat("Corollas • sunlit paper-thin petals", 0.17)


class Batch:
    def __init__(self):
        self.v = []
        self.c = []
        self.f = []

    def patch(self, verts, cols, faces):
        start = len(self.v)
        self.v.extend(verts)
        self.c.extend(cols)
        self.f.extend(tuple(start + n for n in f) for f in faces)

    def object(self, name, material, smooth):
        if not self.v:
            return
        m = bpy.data.meshes.new(name)
        m.from_pydata(self.v, [], self.f)
        m.update()
        ob = bpy.data.objects.new(name, m)
        scene.collection.objects.link(ob)
        m.materials.append(material)
        a = m.color_attributes.new(name="Pigment", type="FLOAT_COLOR", domain="POINT")
        rgb = np.empty((len(self.c), 4), np.float32)
        rgb[:, :3] = self.c
        rgb[:, 3] = 1
        a.data.foreach_set("color", rgb.ravel())
        if smooth:
            m.polygons.foreach_set(
                "use_smooth", np.ones(len(m.polygons), dtype=np.bool_)
            )
        self.v.clear()
        self.c.clear()
        self.f.clear()
        return ob


grass = Batch()
flowers = Batch()
hedge = Batch()


def ground(x, y):
    radius = hypot(x, y)
    q = np.clip((radius - 1.65) / 5.8, 0.0, 1.0)
    q = q * q * (3 - 2 * q)
    near = (
        -0.032
        + q
        * (
            0.10 * sin(0.82 * x - 0.32 * y)
            + 0.11 * sin(0.41 * y + 0.77 * x)
            + 0.06 * cos(1.66 * y + 0.45 * x)
        )
        + min(radius / 20, 1) * 0.07 * cos(0.72 * x + 0.25 * y)
    )
    if radius < 6:
        return near
    # One continuous field. Long swells sit under small hedges and pasture folds.
    weight = min(1, (radius - 6) / 9)
    weight = weight * weight * (3 - 2 * weight)
    roll = (
        -0.42
        + 0.26 * sin(x * 0.33 + y * 0.18)
        + 0.29 * cos(y * 0.27 - x * 0.11)
        + 0.16 * sin(y * 0.44 + x * 0.12)
        + 0.033 * min(28, max(0, radius - 10))
    )
    return near * (1 - weight) + roll * weight


def distant(x, y):
    return (
        0.29 * sin(x * 1.3 + y * 0.75)
        + 0.22 * cos(y * 1.78 - x * 0.62)
        + 0.38 * sin(x * 0.62 - y * 0.32)
    )


def blade(x, y, z, height, width, yaw, bend, color, batch=grass, stem=False):
    dx, dy = cos(yaw), sin(yaw)
    vx, vy = -dy * width, dx * width
    root = shade(color, 0.75)
    tip = mix(color, srgb("#b2c48b"), 0.12)
    vs = [
        (x - vx * 0.45, y - vy * 0.45, z),
        (x + vx * 0.45, y + vy * 0.45, z),
        (
            x + dx * bend * 0.26 - vx * 0.52,
            y + dy * bend * 0.26 - vy * 0.52,
            z + height * 0.52,
        ),
        (
            x + dx * bend * 0.26 + vx * 0.52,
            y + dy * bend * 0.26 + vy * 0.52,
            z + height * 0.55,
        ),
        (x + dx * bend * 0.30, y + dy * bend * 0.30, z + height * 0.59),
        (
            x + dx * bend * 0.72 - vx * 0.22,
            y + dy * bend * 0.72 - vy * 0.22,
            z + height * 0.83,
        ),
        (
            x + dx * bend * 0.72 + vx * 0.22,
            y + dy * bend * 0.72 + vy * 0.22,
            z + height * 0.84,
        ),
        (x + dx * bend, y + dy * bend, z + height),
    ]
    batch.patch(
        vs,
        [root, root, color, shade(color, 0.93), shade(color, 1.12), tip, tip, tip],
        [(0, 1, 4), (0, 4, 2), (1, 3, 4), (2, 4, 5), (4, 6, 5), (4, 3, 6), (5, 6, 7)],
    )


def stalk(x, y, z, head, R, c, batch=grass):
    v = np.array(head) - np.array((x, y, z))
    a = np.array([1.0, 0.0, 0.0])
    d = v / max(np.linalg.norm(v), 1e-6)
    s = np.cross(d, a)
    s /= max(np.linalg.norm(s), 1e-6)
    t = np.cross(d, s)
    vs = []
    for o, rad in [(np.array([x, y, z]), R), (np.array(head), R * 0.61)]:
        for i in range(4):
            vs.append(tuple(o + rad * (s * cos(i * pi / 2) + t * sin(i * pi / 2))))
    batch.patch(
        vs,
        [shade(c, 0.72)] * 4 + [c] * 4,
        [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)],
    )


greens = [
    srgb(s)
    for s in [
        "#68a175",
        "#58916d",
        "#a1b77c",
        "#78a68a",
        "#9eb581",
        "#779f6f",
        "#8da973",
        "#5e8c71",
        "#b7b37b",
        "#9eba8d",
        "#89ad80",
    ]
]
# Damp velvet at the centre, graduated to warm long grass. Keep height small around the subject.
for sprig in range(13000):
    ang = r.random() * 2 * pi
    rad = sqrt(r.random()) * (3.6 if sprig < 3650 else 12.0)
    x = cos(ang) * rad
    y = sin(ang) * rad
    z = ground(x, y)
    clear = (x / 1.25) ** 2 + ((y - 0.28) / 1.9) ** 2
    t = min(1, max(0, (clear - 0.73) * 0.72))
    vigor = 0.55 + 0.38 * r.random() + 0.24 * distant(x, y)
    factor = min(1, rad / 9)
    hh = (0.046 + 0.185 * t) * vigor
    hue = 0.5 + 0.29 * sin(x * 1.38 + y * 0.42) + 0.18 * sin(y * 2.2 - x * 0.87)
    wax = mix(r.choice(greens), mix(srgb("#9ca97a"), srgb("#c0b484"), hue), 0.41)
    for j in range(4 if rad < 6 else 3):
        xx = x + r.uniform(-0.055, 0.055)
        yy = y + r.uniform(-0.055, 0.055)
        a = r.uniform(0, 6.28)
        h = hh * (0.45 + r.random() * 0.88) * (1 + factor * 0.19)
        w = (0.010 + r.random() * 0.027) * (0.75 + 0.6 * t)
        lean = h * (0.24 + 0.64 * r.random())
        blade(xx, yy, z - 0.006, h, w, a, lean, shade(wax, 0.9 + r.random() * 0.2))
grass.object("Bladed tuft & soft central moss", mat_grass, False)


def disk(batch, center, ex, ey, n, r1, r2, rise, base, cap):
    verts = []
    cols = []
    faces = []
    for j in range(12):
        a = j * pi / 6
        u = cos(a)
        v = sin(a)
        verts.extend(
            [
                tuple(center + ex * u * r1 + ey * v * r1),
                tuple(center + ex * u * r2 + ey * v * r2 + n * rise * 0.58),
            ]
        )
        cols.extend([base, mix(base, cap, 0.63)])
    verts.append(tuple(center + n * rise))
    cols.append(cap)
    for j in range(12):
        k = j * 2
        l = (j * 2 + 2) % 24
        faces.extend([(k, l, l + 1, k + 1), (k + 1, l + 1, 24)])
    batch.patch(verts, cols, faces)


def daisy(x, y, z, h, rad, kind, pop, orient):
    tilt = r.uniform(0.14, 1.04) if pop else r.uniform(0.13, 0.94)
    n = np.array([cos(orient) * sin(tilt), sin(orient) * sin(tilt), cos(tilt)])
    ex = np.cross(np.array([0.0, 1.0, 0.0]), n)
    ex /= np.linalg.norm(ex)
    ey = np.cross(n, ex)
    center = np.array(
        [x + 0.062 * cos(orient) * h / 0.5, y + 0.062 * sin(orient) * h / 0.5, z + h]
    )
    stemC = r.choice(greens)
    stalk(x, y, z, center, max(0.002, rad * 0.033), stemC)
    if pop:
        for k in range(3):
            q = 0.18 + k * 0.15
            blade(
                x + (center[0] - x) * q,
                y + (center[1] - y) * q,
                z + h * q,
                h * 0.27,
                rad * 0.22,
                r.uniform(0, 2 * pi),
                h * 0.165,
                stemC,
            )
    count = (
        (r.randint(10, 14) if kind == "cream" else r.randint(5, 7))
        if pop
        else (9 if kind == "cream" else 5)
    )
    rays = (
        srgb("#fff0ce")
        if kind == "cream"
        else srgb("#80abd8")
        if kind == "azure"
        else srgb("#efbd4f")
    )
    core = srgb("#c3832f") if kind == "cream" else srgb("#ae812e")
    tip = (
        srgb("#fff9de")
        if kind == "cream"
        else srgb("#bacdf1")
        if kind == "azure"
        else srgb("#f7d868")
    )
    for i in range(count):
        a = i * 2 * pi / count + r.uniform(-0.05, 0.05)
        dx = ex * cos(a) + ey * sin(a)
        dy = ey * cos(a) - ex * sin(a)
        reach = rad * r.uniform(0.83, 1.13)
        width = rad * (0.174 if kind == "cream" else 0.31)
        sag = rad * r.uniform(-0.26, 0.19)
        specs = [
            (0.12, 0, 0.01),
            (0.46, -0.68, 0.13),
            (0.48, 0.66, 0.08),
            (0.80, -1, 0.05),
            (0.82, 1, 0.07),
            (0.79, 0, 0.18),
            (0.98, -0.54, 0.01),
            (1.00, 0.55, 0.01),
            (1.01, 0, 0),
        ]
        verts = [
            tuple(
                center
                + dx * reach * xx
                + dy * width * yy
                + n * (zz * rad + sag * xx * xx)
            )
            for xx, yy, zz in specs
        ]
        cols = [
            mix(rays, core, 0.51),
            shade(rays, 0.96),
            rays,
            rays,
            tip,
            tip,
            tip,
            tip,
            tip,
        ]
        flowers.patch(
            verts,
            cols,
            [
                (0, 2, 1),
                (1, 2, 5),
                (1, 5, 3),
                (5, 2, 4),
                (3, 5, 6),
                (5, 7, 6),
                (5, 4, 7),
                (6, 7, 8),
            ],
        )
    disk(
        flowers,
        center + n * rad * 0.04,
        ex,
        ey,
        n,
        rad * 0.258,
        rad * 0.198,
        rad * 0.17,
        core,
        srgb("#f1be4d"),
    )
    if pop and rad > 0.07:
        for zt in range(11):
            a = zt * 2.399
            m = rad * 0.16 * sqrt((zt + 0.5) / 11)
            spot = (
                center
                + ex * m * cos(a)
                + ey * m * sin(a)
                + n * (rad * 0.18 - rad * 0.04 * (m / (rad * 0.17)) ** 2)
            )
            size = rad * 0.029
            flowers.patch(
                [
                    tuple(spot - ex * size * 0.8),
                    tuple(spot + ey * size),
                    tuple(spot + ex * size),
                    tuple(spot - ey * size),
                ],
                [srgb("#ffe6a0")] * 4,
                [(0, 1, 2, 3)],
            )


def clover(x, y, z, h, a, cl):
    leaf_len = 0.056 + r.random() * 0.048
    top = np.array((x + 0.03 * cos(a), y + 0.03 * sin(a), z + h))
    stalk(x, y, z, top, 0.0018, cl)
    for j in range(3):
        t = a + 2.094 * j
        u = np.array([cos(t), sin(t), 0.28])
        vv = np.array([-sin(t), cos(t), 0.02])

        def pt(q, s, h):
            return tuple(top + leaf_len * (u * q + vv * s + np.array((0, 0, h))))

        verts = [
            pt(0, 0, 0),
            pt(0.44, -0.38, 0.13),
            pt(0.88, -0.34, 0.16),
            pt(1.07, -0.17, 0.1),
            pt(0.89, 0, 0.10),
            pt(1.08, 0.18, 0.1),
            pt(0.88, 0.35, 0.15),
            pt(0.44, 0.36, 0.12),
            pt(0.53, 0, 0.08),
        ]
        lime = mix(cl, srgb("#d6dd95"), 0.25)
        flowers.patch(
            verts,
            [shade(cl, 0.8), cl, cl, cl, lime, cl, cl, cl, lime],
            [
                (0, 1, 8),
                (1, 2, 8),
                (2, 3, 8),
                (3, 4, 8),
                (4, 5, 8),
                (5, 6, 8),
                (6, 7, 8),
                (7, 0, 8),
            ],
        )


def lavender(x, y, z, h, a, cluster=True):
    head = (x + cos(a) * h * 0.16, y + sin(a) * h * 0.16, z + h)
    c = srgb("#708156")
    stalk(x, y, z, head, 0.004, c)
    for j in range(7):
        t = j / 7
        rad = 0.018 * (1.1 - t * 0.7) * (h / 0.57) ** 0.6
        xx = x + (head[0] - x) * (0.65 + t * 0.35)
        yy = y + (head[1] - y) * (0.65 + t * 0.35)
        zz = z + h * (0.64 + 0.32 * t)
        for k in range(3):
            phase = k * 2.094 + j * 1.6
            px = xx + cos(phase) * rad * 0.9
            py = yy + sin(phase) * rad * 0.9
            lavender_color = mix(srgb("#8a7491"), srgb("#c0aed5"), r.random())
            flowers.patch(
                [
                    (px - rad * 0.50, py - rad * 0.21, zz),
                    (px + rad * 0.53, py - rad * 0.3, zz + rad * 0.23),
                    (px + rad * 0.35, py + rad * 0.44, zz + rad * 0.71),
                    (px - rad * 0.36, py + rad * 0.18, zz + rad * 1.5),
                    (px + rad * 0.07, py - rad * 0.08, zz + rad * 1.75),
                ],
                [
                    shade(lavender_color, 0.6),
                    lavender_color,
                    lavender_color,
                    mix(lavender_color, srgb("#ede0de"), 0.26),
                    lavender_color,
                ],
                [(0, 1, 3), (1, 2, 4), (1, 4, 3), (2, 0, 3, 4)],
            )


def oat(x, y, z, h, a):
    head = np.array((x + cos(a) * h * 0.22, y + sin(a) * h * 0.22, z + h))
    stalk(x, y, z, head, 0.0028, srgb("#a4a26a"))
    for k in range(19):
        t = k / 19
        edge = 0.026 * (0.3 + sin(pi * t) ** 0.55)
        yaw = a + k * 2.399
        p0 = np.array([x, y, z]) * (1 - (0.64 + t * 0.34)) + head * (0.64 + t * 0.34)
        d = np.array([cos(yaw), sin(yaw), 0])
        side = np.array([-sin(yaw), cos(yaw), 0])
        high = np.array([0, 0, 1])
        pts = [
            p0,
            p0 + d * edge * 0.50 + side * 0.004 + high * edge * 0.55,
            p0 + d * edge + high * edge * 1.2,
            p0 + d * edge * 0.58 - side * 0.004 + high * edge * 0.51,
            p0 + d * edge * 1.5 + high * edge * 2,
        ]
        c = mix(srgb("#a5a36a"), srgb("#edd69a"), t * 0.64 + 0.16)
        flowers.patch(
            [tuple(u) for u in pts],
            [shade(c, 0.78), c, c, shade(c, 0.87), c],
            [(0, 1, 2, 3), (1, 4, 2)],
        )


hero = 0.80 - pi / 10
camdir = np.array([sin(hero), -cos(hero)])
right = np.array([cos(hero), sin(hero)])
# Plant specific bunches rather than uniform decorations. A sheltered central oval stays open.
groups = [
    (-1.65, 0.33, 5, "cream"),
    (1.49, 1.00, 3, "cream"),
    (1.63, 0.71, 3, "gold"),
    (-2.05, -0.53, 5, "lav"),
    (2.00, -0.25, 6, "lav"),
    (-2.04, 1.3, 3, "oat"),
    (1.74, -0.61, 3, "oat"),
    (-1.42, 1.28, 8, "gold"),
    (1.33, 1.48, 6, "clover"),
    (-1.55, 0.2, 6, "clover"),
]
for side, d, ch, kind in groups:
    center = right * side + camdir * d
    for j in range(ch):
        x, y = center + [r.uniform(-0.24, 0.24), r.uniform(-0.2, 0.2)]
        h = r.uniform(0.24, 0.53) * (0.70 if kind == "gold" else 1.0)
        z = ground(x, y) - 0.003
        a = r.uniform(0, 2 * pi)
        if kind in ["cream", "gold"]:
            daisy(
                x,
                y,
                z,
                h,
                r.uniform(0.065, 0.118) * (1 if kind == "cream" else 0.68),
                kind,
                True,
                hero - pi / 2 + r.uniform(-1.3, 1.3),
            )
        elif kind == "lav":
            lavender(x, y, z, h * 1.5, a)
        elif kind == "oat":
            oat(x, y, z, h * 1.5, a)
        else:
            clover(x, y, z, h * 0.28, a, r.choice(greens))
# One placed hero chamomile at the right, a much smaller bent companion at the left.
for side, depth, h, rad, kind in [
    (1.41, 0.47, 0.64, 0.166, "cream"),
    (1.57, 0.57, 0.41, 0.099, "cream"),
    (-1.37, 0.32, 0.36, 0.098, "gold"),
]:
    xx, yy = right * side + camdir * depth
    daisy(xx, yy, ground(xx, yy), h, rad, kind, True, hero - pi / 2 - 0.24)
for side, depth in [
    (-1.39, 1.13),
    (-1.19, 1.46),
    (1.76, 0.45),
    (-2.19, 0.53),
    (1.44, 1.21),
]:
    cc = right * side + camdir * depth
    for j in range(5):
        x, y = cc + [r.gauss(0, 0.09), r.gauss(0, 0.075)]
        daisy(
            x,
            y,
            ground(x, y),
            r.uniform(0.11, 0.26),
            r.uniform(0.033, 0.056),
            "azure",
            True,
            hero - pi / 2 + r.uniform(-0.8, 0.8),
        )
for k in range(260):
    a = r.random() * 2 * pi
    rr = sqrt(r.random()) * 3.08
    if rr < 0.68:
        continue
    x = cos(a) * rr
    y = sin(a) * rr
    clover(
        x,
        y,
        ground(x, y),
        r.uniform(0.039, 0.088),
        a + r.random(),
        mix(r.choice(greens), srgb("#5c8752"), 0.30),
    )
for j in range(880):
    a = r.uniform(0, pi * 2)
    rad = 2.27 + r.random() * 10.3
    xx = cos(a) * rad
    yy = sin(a) * rad
    kind = r.choices(["cream", "gold", "lav", "oat", "clover"], [24, 24, 12, 23, 17])[0]
    for i in range(r.randint(2, 6)):
        x = xx + r.gauss(0, 0.28)
        y = yy + r.gauss(0, 0.28)
        z = ground(x, y)
        h = r.uniform(0.21, 0.55) * (1 if rad < 7 else 0.83)
        if kind in ["cream", "gold"]:
            daisy(
                x,
                y,
                z,
                h,
                r.uniform(0.058, 0.112) * (1 if kind == "cream" else 0.71),
                kind,
                rad < 5,
                r.uniform(0, 2 * pi),
            )
        elif kind == "lav":
            lavender(x, y, z, h * 1.16, r.random() * 6.28)
        elif kind == "oat":
            oat(x, y, z, h * 1.45, r.random() * 6.28)
        else:
            clover(x, y, z, h * 0.33, r.random() * 6.28, r.choice(greens))
plant_border(grass, flowers, ground, stalk, srgb, mix, shade, hero, lavender, daisy)
grass.object("Folded leaves and stems", mat_grass, True)
flowers.object(
    "Chamomile, buttercup, lavender, oat and clover pigments", mat_flowers, True
)
# Terrain carries coherent broken colour through the middle and foreground.
m, bs, nt = mat("Floaroma • moss and sun patches")
tc = nt.nodes.new("ShaderNodeTexCoord")
tex = nt.nodes.new("ShaderNodeTexNoise")
tex.inputs["Scale"].default_value = 0.70
tex.inputs["Detail"].default_value = 4
tex.inputs["Roughness"].default_value = 0.68
link(nt, tc, "Object", tex, "Vector")
cr = nt.nodes.new("ShaderNodeValToRGB")
cr.color_ramp.elements.remove(cr.color_ramp.elements[1])
e = cr.color_ramp.elements[0]
e.position = 0.22
e.color = (*srgb("#929877"), 1)
for val, col in [(0.43, "#a3a87c"), (0.61, "#b5b58b"), (0.78, "#c7b58c")]:
    cr.color_ramp.elements.new(val).color = (*srgb(col), 1)
link(nt, tex, "Fac", cr, "Fac")
tiny = nt.nodes.new("ShaderNodeTexNoise")
tiny.inputs["Scale"].default_value = 21
tiny.inputs["Detail"].default_value = 3.6
link(nt, tc, "Object", tiny, "Vector")
speck = nt.nodes.new("ShaderNodeValToRGB")
a = speck.color_ramp.elements[0]
a.position = 0.20
a.color = (0.48, 0.53, 0.34, 1)
a = speck.color_ramp.elements[1]
a.position = 0.66
a.color = (1, 0.97, 0.75, 1)
link(nt, tiny, "Fac", speck, "Fac")
st = nt.nodes.new("ShaderNodeMixRGB")
st.blend_type = "MULTIPLY"
st.inputs[0].default_value = 0.36
link(nt, cr, "Color", st, 1)
link(nt, speck, "Color", st, 2)
# Distant sunlit pastures keep spatial pigment variation even at shallow angles.
broad = nt.nodes.new("ShaderNodeTexNoise")
broad.inputs["Scale"].default_value = 0.34
broad.inputs["Detail"].default_value = 3.2
broad.inputs["Roughness"].default_value = 0.61
link(nt, tc, "Object", broad, "Vector")
pasture = nt.nodes.new("ShaderNodeValToRGB")
for stop, rgb in [(0, "#849670"), (1, "#bcb477")]:
    pasture.color_ramp.elements[stop].color = (*srgb(rgb), 1)
pasture.color_ramp.elements[0].position = 0.25
pasture.color_ramp.elements[1].position = 0.70
pasture.color_ramp.elements.new(0.47).color = (*srgb("#a3af84"), 1)
link(nt, broad, "Fac", pasture, "Fac")
range_attr = nt.nodes.new("ShaderNodeAttribute")
range_attr.attribute_name = "Distance to clearing"
fade = nt.nodes.new("ShaderNodeMixRGB")
link(nt, range_attr, "Fac", fade, 0)
link(nt, st, "Color", fade, 1)
link(nt, pasture, "Color", fade, 2)
link(nt, fade, "Color", bs, "Base Color")

bp = nt.nodes.new("ShaderNodeBump")
bp.inputs["Strength"].default_value = 0.23
bp.inputs["Distance"].default_value = 0.022
link(nt, tiny, "Fac", bp, "Height")
link(nt, bp, "Normal", bs, "Normal")
bs.inputs["Roughness"].default_value = 0.94
bs.inputs["Specular IOR Level"].default_value = 0.16
gverts = []
gfaces = []
n = 187
for y in range(n):
    for x in range(n):
        xx = (x - (n - 1) / 2) * 0.37
        yy = (y - (n - 1) / 2) * 0.37
        gverts.append((xx, yy, ground(xx, yy)))
        ix = y * n + x
        if x and y:
            gfaces.append((ix - n - 1, ix - n, ix, ix - 1))
gm = bpy.data.meshes.new("Broad meadow slopes")
gm.from_pydata(gverts, [], gfaces)
gm.update()
distance = gm.attributes.new(name="Distance to clearing", type="FLOAT", domain="POINT")
distance.data.foreach_set(
    "value", [min(0.96, max(0, (hypot(x, y) - 6) / 6)) for x, y, z in gverts]
)
go = bpy.data.objects.new("Meadow surface", gm)
scene.collection.objects.link(go)
gm.materials.append(m)


# Distant overlapping, leaf-grained hedge crowns; their aerial colour merges with the sky.
def oval(batch, x, y, z, wx, wy, wz, col, segments=11, latitudes=7, rnd=0.04):
    vv = []
    cc = []
    ff = []
    for i in range(latitudes + 1):
        b = -pi / 2 + i * pi / latitudes
        for j in range(segments):
            a = j * 2 * pi / segments
            d = 1 + rnd * r.uniform(-1, 1)
            vv.append(
                (
                    x + wx * cos(a) * cos(b) * d,
                    y + wy * sin(a) * cos(b) * d,
                    z + wz * sin(b) * d,
                )
            )
            cc.append(
                shade(
                    col,
                    0.86
                    + 0.16 * r.random()
                    + 0.22 * sin(b)
                    + 0.08 * cos(a + 2.2) * cos(b),
                )
            )
    for i in range(latitudes):
        for j in range(segments):
            k = i * segments + j
            l = i * segments + (j + 1) % segments
            ff.append((k, l, l + segments, k + segments))
    batch.patch(vv, cc, ff)


plant_hedgerows(hedge, ground, srgb, mix, shade, oval)
# The watercolor cyclorama supplies the three wind turbines at the home landmark.
hm, hbs, ht = mat("Hedge silhouette & distant air")
ha = ht.nodes.new("ShaderNodeVertexColor")
ha.layer_name = "Pigment"
link(ht, ha, "Color", hbs, "Base Color")
hbs.inputs["Roughness"].default_value = 0.97
he = ht.nodes.new("ShaderNodeEmission")
link(ht, ha, "Color", he, "Color")
he.inputs["Strength"].default_value = 1.05
air = ht.nodes.new("ShaderNodeMixShader")
air.inputs[0].default_value = 0.38
link(ht, hbs, 0, air, 1)
link(ht, he, 0, air, 2)
link(ht, air, 0, ht.nodes.get("Material Output"), "Surface")
hedge.object("Soft rows of wooded hills and Windworks towers", hm, True)
# A distant stage cyclorama carries the hand painted Windworks ridge. The
# original sky and turbines are registered to the first view, while the
# adjoining sections use only its open hills. This really turns with the orbit.
verts = []
faces = []
uvals = []
segments = 180
rad = 33.9
for i in range(segments + 1):
    u = i / segments
    t = 0.8 + (0.50 - u) * 2 * pi
    xx = -sin(t) * rad
    yy = 0.12 + cos(t) * rad
    for z, v in [(-5, -0.52), (-1.20, 0), (5.95, 1), (14, 2.08)]:
        verts.append((xx, yy, z))
        uvals.append((u, v))
for i in range(segments):
    for j in range(3):
        q = i * 4 + j
        faces.append((q, q + 4, q + 5, q + 1))
cm = bpy.data.meshes.new("Painted horizon cylinder")
cm.from_pydata(verts, [], faces)
cm.update()
co = bpy.data.objects.new("The actual flower inspection ridge", cm)
scene.collection.objects.link(co)
matte, orig, ht = mat("Far watercolor film")
# The matte is camera-visible only. Keep real HDR light for all grass and leaves.
co.rotation_euler.z = -0.24
co.visible_shadow = False
co.visible_diffuse = False
co.visible_glossy = False
co.visible_transmission = False
uv = cm.uv_layers.new(name="Windworks ridge")
li = np.zeros(len(cm.loops), np.int32)
cm.loops.foreach_get("vertex_index", li)
uv.data.foreach_set("uv", np.array(uvals, dtype=np.float32)[li].ravel())
ht.nodes.remove(orig)
art = ht.nodes.new("ShaderNodeTexImage")
art.image = bpy.data.images.load(str(root / "art/windworks-ridge.webp"))
art.extension = "EXTEND"
em = ht.nodes.new("ShaderNodeEmission")
em.inputs["Strength"].default_value = 1.26
link(ht, art, "Color", em, "Color")
link(ht, em, 0, ht.nodes["Material Output"], "Surface")
cm.materials.append(matte)
# Two worlds share the same sun side. Visible watercolor clouds have no impact
# on measured forest illumination, which remains scene-linear for the flowers.
world = bpy.data.worlds.new("Canopy light & painted sky")
scene.world = world
world.use_nodes = True
nt = world.node_tree
base = nt.nodes.get("Background")
probe = nt.nodes.new("ShaderNodeTexEnvironment")
probe.image = bpy.data.images.load(str(probe_path))
link(nt, probe, "Color", base, "Color")
base.inputs["Strength"].default_value = 0.64
# Separate sky for camera only. It passes through the view transform once.
canvas = nt.nodes.new("ShaderNodeBackground")
sky = nt.nodes.new("ShaderNodeTexEnvironment")
sky.image = bpy.data.images.load(str(args.build / "painted-sky.png"))
link(nt, sky, "Color", canvas, "Color")
canvas.inputs["Strength"].default_value = 1.22
path = nt.nodes.new("ShaderNodeLightPath")
mixn = nt.nodes.new("ShaderNodeMixShader")
link(nt, path, "Is Camera Ray", mixn, 0)
link(nt, base, 0, mixn, 1)
link(nt, canvas, 0, mixn, 2)
link(nt, mixn, 0, nt.nodes.get("World Output"), "Surface")
sun = bpy.data.lights.new("Soft left afternoon key", "SUN")
sun.color = (1, 0.90, 0.72)
sun.energy = 2.15
sun.angle = math.radians(5.2)
sol = bpy.data.objects.new("Soft left afternoon key", sun)
scene.collection.objects.link(sol)
sol.location = (-4, -3, 5)
aim(sol, (0, 0, 0))
fill = bpy.data.lights.new("Large blue-sky bounce", "AREA")
fill.energy = 110
fill.color = (0.83, 0.92, 1)
fill.shape = "DISK"
fill.size = 5.2
fil = bpy.data.objects.new("Large blue-sky bounce", fill)
scene.collection.objects.link(fil)
fil.location = (3, -3, 5)
aim(fil, (0, 0, 0))
# Grounded preview uses the community bookshelf's high-left, counter-fill and
# focus-depth separation from Meng's camera-lens study. Film frame points
# exactly at the interactive eye height. Blender's world is Three (X,-Z,Y).
bpy.ops.object.camera_add()
cam = bpy.context.object
scene.camera = cam
cam.data.lens_unit = "FOV"
cam.data.sensor_fit = "VERTICAL"
cam.data.angle = math.radians(32)
cam.data.clip_end = 160
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 4.4
cam.data.dof.aperture_blades = 8
cam.data.dof.aperture_ratio = 1
# Equivalent close-focus miniature lens: long focal length on large sensor for deeper separation.
cam.data.sensor_height = 66
cam.data.lens = cam.data.sensor_height / (2 * math.tan(math.radians(16)))
cam.data.dof.focus_distance = math.hypot(5.4, 1.05)


def camera_at(yaw):
    cam.location = (sin(yaw) * 5.4, 0.12 - cos(yaw) * 5.4, 2.1)
    aim(cam, (0, 0.12, 1.05))


camera_at(0.8 - 2 * pi / 20)
if args.save_master:
    args.save_master.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(args.save_master.resolve()))
for k in args.frames:
    camera_at(0.8 + args.yaw_offset + 2 * pi * k / args.views)
    scene.render.filepath = str(args.build / f"{args.prefix}-{k:02}.png")
    bpy.ops.render.render(write_still=True)
