"""Plant distant hedgerows on the same rolling terrain as the foreground."""

import random
from math import sin, cos, tau


def plant_hedgerows(hedge, ground, srgb, mix, shade, oval):
    rng = random.Random(2790)
    for row, radius in enumerate((10.8, 14.4, 18.4, 23.4, 29.2)):
        # A continuous hedge would divide the painting into strips. Skip sections
        # in coherent groups and leave windows onto the light pasture behind.
        count = int(radius * 12)
        for j in range(count):
            t = (j + rng.uniform(-0.18, 0.18)) * tau / count
            growth = (
                sin(3 * t + 0.82 * row)
                + 0.56 * cos(9 * t - 1.2 * row)
                + 0.29 * sin(19 * t + row)
            )
            if growth < -0.58:
                continue
            depth = radius + sin(4 * t + 0.66 * row) * 1.15 + 0.62 * cos(8 * t)
            x, y = cos(t) * depth, sin(t) * depth
            width = rng.uniform(0.22, 0.62) * (1 + 0.14 * growth)
            height = width * rng.uniform(0.29, 0.54)
            base = ground(x, y)
            color = mix(srgb("#7b946f"), srgb("#a0a781"), rng.random())
            color = mix(color, srgb("#b3c0aa"), 0.10 + 0.12 * row)
            oval(
                hedge,
                x,
                y,
                base + 0.018,
                width,
                width * 0.70,
                height,
                color,
                9,
                5,
                0.16,
            )
            if j % 11 == 0 and growth > 0.85:
                for _ in range(5):
                    tx, ty = x + rng.uniform(-0.53, 0.53), y + rng.uniform(-0.53, 0.53)
                    w = rng.uniform(0.18, 0.34)
                    oval(
                        hedge,
                        tx,
                        ty,
                        ground(tx, ty) + height * 0.75,
                        w,
                        w * 0.80,
                        w * rng.uniform(0.62, 0.95),
                        shade(color, rng.uniform(0.94, 1.03)),
                        9,
                        5,
                        0.14,
                    )
