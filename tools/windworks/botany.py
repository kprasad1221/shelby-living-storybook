"""Low-growing wet meadow plants, built as folded, pigmented surfaces."""

import math
import random
import numpy as np


def plant_border(
    grass, flowers, ground, stalk, srgb, mix, shade, home, lavender, daisy
):
    rng = random.Random(56701)
    right = np.array([math.cos(home), math.sin(home), 0])
    near = np.array([math.sin(home), -math.cos(home), 0])
    up = np.array([0.0, 0.0, 1.0])
    sap, rib, tip = map(srgb, ("#70865b", "#acc18a", "#91b578"))
    silver, indigo, sky = map(srgb, ("#e2ddea", "#8b82a7", "#bebbdc"))

    def foot(side, depth):
        p = right * side + near * depth
        p[2] = ground(*p[:2])
        return p

    def stem(a, b, radius, color):
        stalk(*a, b, radius, color, batch=grass)

    def folded_leaf(p, axis, length, width, rise, hue):
        # Each section has two blade margins and a raised, brighter midrib.
        axis = axis / np.linalg.norm(axis)
        side = np.array([-axis[1], axis[0], 0])
        verts, colors, faces = [], [], []
        for i in range(8):
            t = i / 7
            spread = (0.012 + math.sin(math.pi * t) ** 0.82) * width
            mid = p + axis * length * t + up * rise * (t + 0.68 * math.sin(math.pi * t))
            tint = mix(hue, tip, 0.27 * t)
            verts.extend(
                [mid - side * spread, mid + up * 0.14 * spread, mid + side * spread]
            )
            colors.extend([shade(tint, 0.93), mix(tint, rib, 0.38), tint])
            if i:
                j = 3 * i
                faces.extend([(j - 3, j - 2, j + 1, j), (j - 2, j - 1, j + 2, j + 1)])
        grass.patch(verts, colors, faces)

    def fern(p, yaw, length):
        axis = np.array([math.cos(yaw), math.sin(yaw), 0])
        cross = np.array([-axis[1], axis[0], 0])
        hue = mix(srgb("#4a8667"), srgb("#80a65d"), rng.random())

        def node(t):
            return p + length * (
                axis * (0.63 * t + 0.24 * t * t) + up * (0.99 * t - 0.57 * t * t)
            )

        for a, b in zip(np.linspace(0, 0.88, 7), np.linspace(0.12, 1, 7)):
            stem(node(a), node(b), length * 0.0065 * (1 - 0.62 * a), rib)
        for i in range(9):
            t = 0.12 + i * 0.093
            w = length * (0.015 + 0.19 * math.sin(math.pi * (t**0.82)) ** 0.8)
            m = node(t)
            for sign in (-1, 1):
                direction = axis * (0.31 + 0.63 * t) + sign * cross
                folded_leaf(m, direction, w, 0.19 * w, 0.06 * w, hue)
        folded_leaf(
            node(0.90), axis, 0.105 * length, 0.024 * length, -0.01 * length, hue
        )

    def bell(center, size, yaw):
        # Fluted handbell with a rolled five-pointed lip and a warm pale interior.
        axis = up * 0.96 + np.array([math.cos(yaw), math.sin(yaw), 0]) * 0.28
        across = np.array([-math.sin(yaw), math.cos(yaw), 0])
        side = np.cross(axis, across)
        pts = []
        colors = []
        faces = []
        for row, (rad, drop) in enumerate(
            (
                (0.14, 0),
                (0.49, 0.18),
                (0.52, 0.45),
                (0.56, 0.77),
                (0.84, 0.98),
                (0.76, 0.94),
            )
        ):
            for i in range(15):
                a = math.tau * i / 15
                lobe = (1 + math.cos(5 * a)) * 0.5
                radius = size * rad * (1 + 0.07 * lobe)
                depth = size * (drop + (0.27 * lobe if row in (4, 5) else 0))
                pts.append(
                    center
                    + (across * math.cos(a) + side * math.sin(a)) * radius
                    - axis * depth
                )
                color = mix(indigo, sky, 0.15 + 0.53 * row / 5 + 0.09 * math.cos(a))
                colors.append(mix(color, silver, 0.32 * lobe if row >= 4 else 0))
                if row:
                    k = (row - 1) * 15 + i
                    kn = (row - 1) * 15 + (i + 1) % 15
                    faces.append((k, kn, kn + 15, k + 15))
        flowers.patch(pts, colors, faces)
        stem(
            center - axis * size * 0.31,
            center - axis * size * 1.08,
            size * 0.053,
            srgb("#e4bf66"),
        )

    def bluebell(p, h, yaw):
        axis = np.array([math.cos(yaw), math.sin(yaw), 0])
        side = np.array([-axis[1], axis[0], 0])

        def node(t):
            return p + up * h * (t - 0.13 * t**5) + axis * h * 0.32 * t**3

        for j in range(6):
            stem(node(j / 6), node((j + 1) / 6), h * 0.008, sap)
        for k in range(5):
            t = 0.51 + k * 0.103
            shoot = axis * (0.09 - 0.048 * k / 5) + side * (-1) ** k * 0.07
            root = node(t)
            bent = root + h * (shoot + up * 0.045)
            head = bent + h * (shoot * 0.35 - up * 0.024)
            stem(root, bent, h * 0.0048, sap)
            stem(bent, head, h * 0.004, sap)
            bell(head, h * (0.114 - 0.008 * k), yaw + (-1) ** k * 0.72)
        for j in range(3):
            a = yaw + j * 2.35
            folded_leaf(
                p,
                np.array([math.cos(a), math.sin(a), 0]),
                h * 0.39,
                h * 0.056,
                h * 0.30,
                sap,
            )

    # Loose families rather than one evenly scattered field. Keep the center and
    # direct berry path clear. Ferns cover the bottom margin from several angles.
    groups = [
        (-1.27, 0.81, 0.68),
        (1.32, 0.49, 0.76),
        (1.85, -0.16, 0.84),
        (-1.72, -0.83, 0.76),
        (-0.94, -2.3, 0.60),
        (0.64, -1.99, 0.66),
    ]
    for sx, depth, height in groups:
        for j in range(4):
            p = foot(sx + rng.uniform(-0.15, 0.15), depth + rng.uniform(-0.24, 0.24))
            if j == 0:
                bluebell(p, height * rng.uniform(0.70, 0.86), rng.uniform(0, math.tau))
            else:
                base_yaw = rng.uniform(0, math.tau)
                for shoot in range(3):
                    yy = base_yaw + shoot * 2.34
                    offset = 0.047 + shoot * 0.037
                    pt = p + offset * (right * math.cos(yy) + near * math.sin(yy))
                    lavender(*pt, height * rng.uniform(0.64, 1.15), yy)
    for sx, depth, scale in [
        (-1.14, 1.22, 1.12),
        (1.42, 0.91, 0.95),
        (-1.68, -0.98, 1.12),
        (0.84, -1.84, 0.8),
        (1.80, -0.78, 0.88),
        (-0.54, 2.43, 0.84),
    ]:
        p = foot(sx, depth)
        for j in range(6):
            fern(
                p,
                j * math.tau / 6 + rng.uniform(-0.32, 0.32),
                scale * rng.uniform(0.47, 0.84),
            )

    for side, depth, heads, hue in [
        (1.17, 0.32, 3, "cream"),
        (-1.66, -0.12, 5, "azure"),
        (1.74, -0.65, 6, "azure"),
        (-1.02, 1.51, 3, "gold"),
    ]:
        for j in range(heads):
            p = foot(side + rng.gauss(0, 0.12), depth + rng.gauss(0, 0.13))
            daisy(
                *p,
                rng.uniform(0.19, 0.42),
                rng.uniform(0.055, 0.104),
                hue,
                True,
                home - math.pi / 2 + rng.uniform(-0.9, 0.9),
            )
