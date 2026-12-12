"""Reproject the unobstructed sky and ridge from the approved flower-inspection painting."""

from pathlib import Path
import sys
from PIL import Image
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter

dest = Path(sys.argv[2])
im = np.asarray(Image.open(sys.argv[1]).convert("RGB"), dtype=np.float32)
# This strip ends above Shelby and the caption. The main view contains the original windmills.
source = im[19:348, 595:1472]
h, w, _ = source.shape
W, H = 6144, 456
U = np.arange(W)[None, :] / W
V = (np.arange(H)[:, None] + 0.5) / H
delta = U - 0.5
phase = delta * 7.98 + 0.5
tri = 1 - abs(phase % 2 - 1)
warp = 0.086 * np.sin(2 * np.pi * (U * 3.0 + 0.17)) + 0.073 * np.sin(
    2 * np.pi * U * 5.0
)
outer = np.clip((abs(delta) - 0.061) / 0.047, 0, 1)
outer = outer * outer * (3 - 2 * outer)
# Away from the home landmark, turn back into the cloud-and-hill part of the same painting.
X = (1 - outer) * tri + outer * (0.11 + 0.48 * (1 - abs((phase * 0.93 + warp) % 2 - 1)))
V_shift = 0.65 + 0.35 * np.cos(U * 2 * np.pi * 3)
Y = np.clip(
    V
    + outer
    * (0.047 * np.sin(8 * np.pi * U) + 0.027 * np.cos(14 * np.pi * U))
    * np.clip((V - 0.3) / 0.55, 0, 1),
    0,
    1,
)


def field(channel):
    return map_coordinates(
        source[:, :, channel],
        np.broadcast_arrays(Y * (h - 1), X * (w - 1)),
        order=1,
        mode="nearest",
    )


a = np.stack([field(i) for i in range(3)], axis=-1)
# Aerial perspective: the brush marks stay at the far horizon, distant from the creature.
a = gaussian_filter(a, (0.55, 0.60, 0))
a = a * 0.94 + np.array([224.0, 228.0, 211.0]) * 0.06
Image.fromarray(np.uint8(a.clip(0, 255))).save(dest, quality=91)
