"""Bake a continuous rose-pigment and grain volume for Shelby’s native and CPU materials."""

from pathlib import Path
import argparse
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

# Each image tile is an XY slice. Texel centers correspond to the grid points.
NX, NY, NZ = 116, 118, 112
COLUMNS = 14
MINIMUM = [-1.12, -0.08, -1.53]
MAXIMUM = [1.12, 2.37, 1.63]


def bake(path):
    axes = [
        np.linspace(lo, hi, count, dtype="float32")
        for lo, hi, count in zip(MINIMUM, MAXIMUM, (NX, NY, NZ))
    ]
    z, y, x = np.meshgrid(axes[2], axes[1], axes[0], indexing="ij")
    positions = np.stack([x, y, z])
    rng = np.random.default_rng(4108)

    def wash(frequency):
        lattice = rng.normal(0, 1, (48, 48, 48)).astype("f4")
        return map_coordinates(
            lattice, positions * frequency, order=3, mode="grid-wrap"
        )

    large, middle, grain = (wash(f) for f in (2.65, 6.7, 19.0))
    tooth = wash(38.0)
    density = 0.60 * large + 0.32 * middle + 0.16 * grain
    edge = np.exp(-(((density - 0.24) / 0.21) ** 2))
    lifted = np.clip((-density - 0.20) / 0.79, 0, 1) ** 1.25
    cheek = np.exp(
        -(((np.abs(x) - 0.52) / 0.24) ** 2)
        - ((y - 0.62) / 0.20) ** 2
        - ((z - 1.04) / 0.35) ** 2
    )
    crest = np.clip((y - 1.43) / 0.50, 0, 1)
    roots = np.exp(-(((y - 1.64) / 0.14) ** 2)) * np.clip((z + 0.1) / 0.46, 0, 1)
    # A tinted, dilute middle wash. Capillary edges hold more pigment, while
    # lifted centers keep the warmth of the paper. Rose deepens at the lobe roots.
    stain = 0.86 * density + 0.20 * edge + 0.09 * tooth
    red = (
        0.952
        - 0.015 * crest
        - 0.022 * roots
        - 0.051 * stain
        + 0.028 * lifted
        - 0.017 * cheek
    )
    green = (
        0.690
        - 0.076 * crest
        - 0.069 * roots
        - 0.123 * stain
        + 0.053 * lifted
        - 0.076 * cheek
    )
    blue = (
        0.628
        - 0.045 * crest
        - 0.040 * roots
        - 0.091 * stain
        + 0.061 * lifted
        - 0.023 * cheek
    )
    # Lift four unequal pools of color on the front-facing crown curves,
    # as on the watercolor turnaround. Retain a soft broken edge; the glassy
    # light on the eyes remains a separate optical response.
    lift = np.zeros_like(x)
    for cx, cy, cz, sx, sy, sz, amount in [
        (-0.72, 1.885, 0.46, 0.084, 0.062, 0.17, 0.40),
        (-0.30, 2.120, 0.64, 0.100, 0.086, 0.18, 0.68),
        (0.32, 2.059, 0.64, 0.092, 0.064, 0.16, 0.60),
        (0.73, 1.857, 0.44, 0.077, 0.065, 0.15, 0.42),
    ]:
        dx = (x - cx) / sx + 0.12 * middle
        dy = (y - cy) / sy + 0.18 * dx
        dz = (z - cz) / sz
        lift = np.maximum(lift, amount * np.exp(-(dx * dx + dy * dy + dz * dz) * 0.89))
    lifted_color = [0.994, 0.863, 0.759]
    rgb = np.stack(
        [c + (paper - c) * lift for c, paper in zip((red, green, blue), lifted_color)],
        axis=-1,
    )
    data = np.uint8(255 * np.clip(rgb, 0, 1))
    # Pack losslessly ordered slices in a single, natively decodable WebP.
    atlas = data.reshape(NZ // COLUMNS, COLUMNS, NY, NX, 3).transpose(0, 2, 1, 3, 4)
    Image.fromarray(atlas.reshape(NZ // COLUMNS * NY, COLUMNS * NX, 3)).save(
        path, quality=96, method=6
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    bake(parser.parse_args().output)
