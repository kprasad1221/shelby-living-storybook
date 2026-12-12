"""Paint a continuous Floaroma cloud field on a latitude-longitude sphere."""

from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter

dest = Path(sys.argv[1])
rng = np.random.default_rng(7113)
w, h = 1680, 840
lat = (0.5 - (np.arange(h) + 0.5) / h) * np.pi
lon = ((np.arange(w) + 0.5) / w - 0.5) * np.pi * 2
sx = np.cos(lon)[None, :] * np.cos(lat[:, None])
sy = np.sin(lon)[None, :] * np.cos(lat[:, None])
sz = np.broadcast_to(np.sin(lat)[:, None], (h, w))
den = np.maximum(0.10, sz + 0.104)
x = sx / den * 0.90
y = sy / den * 1.2


def noise(x, y, s):
    src = rng.standard_normal((66, 66)).astype(np.float32)
    return map_coordinates(
        src, [(y * s + 30) % 64, (x * s + 30) % 64], order=3, mode="wrap"
    )


def mix(a, b, v):
    return a + (b - a) * np.clip(v, 0, 1)[:, :, None]


lo = np.array([183.0, 207.0, 223.0])
hi = np.array([100.0, 157.0, 201.0])
upper = np.array([82.0, 144.0, 195.0])
sky = mix(lo, hi, (sz + 0.045) / 0.28)
sky = mix(sky, upper, (sz - 0.21) / 0.38)
field = (
    noise(x, y, 0.58) * 0.47
    + noise(x, y, 1.26) * 0.26
    + noise(x, y, 2.9) * 0.15
    + noise(x, y, 6.7) * 0.09
    + noise(x, y, 16.8) * 0.04
)
rough = noise(x, y, 14) * 0.7 + noise(x, y, 35) * 0.36
c = np.clip((field - 0.015) * 3.1, 0, 1)
c = c * c * (3 - 2 * c)
light = np.clip(
    0.65 + field * 0.27 + rough * 0.037 - 0.35 * noise(x + 0.08, y - 0.10, 1.6), 0.15, 1
)
cloud = mix(np.array([213.0, 215.0, 192.0]), np.array([255.0, 245.0, 216.0]), light)
sky = mix(sky, cloud, c * np.clip((sz + 0.052) / 0.14, 0, 1))
# Fine, low-contrast granulation on distant cloud washes.
wash = gaussian_filter(rng.standard_normal((h, w)).astype("f"), 0.75)
sky += wash[:, :, None] * 1.5
Image.fromarray(np.uint8(sky.clip(0, 255))).save(dest)
