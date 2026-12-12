# Windworks meadow

The garden is an editable Blender scene. Nodding bluebells and violet flower spikes grow beside field chamomile, buttercups, clover, oat seedheads and articulated low fern fronds. In the foreground, a raised midrib and paired tapered leaflets catch grazing light. Hedges follow the contours of continuous rolling terrain with broad patches of straw and sage pigment. Its home view lines up with Shelby’s 32° vertical lens. The blue clouds, distant ridge and the single cluster of wind turbines come from the upper part of the approved *Important Flower Inspection* painting. The photographed light probe and the visible painted sky can be changed independently.

## Before rebuilding

The browser workshop uses procedural hills. This optional Blender example needs your own art for the distant strip. Supply a 6144 × 456 RGB panorama at `art/windworks-ridge.webp` beside these scripts. Or generate the strip from an unobstructed portion of an illustration you can share. The original example reads x = 595 through 1471 and y = 19 through 347 in a 1536 × 1024 illustration. Change the crop in `repaint_ridge.py` for your framing.

```sh
mkdir -p art
python repaint_ridge.py /path/to/your-painting.png art/windworks-ridge.webp
```

## Rebuild

Use Blender 4.3.2 or a compatible release, Python with NumPy, SciPy and Pillow, FFmpeg with libx264, and the Intel Open Image Denoise 2.3.3 executable. Put `blender`, `ffmpeg` and `oidnDenoise` on PATH. The tool reads the CC0 forest panorama supplied with Blender. Pass `--probe /path/to/forest-canopy.hdr` to select the exact probe used by the character.

From this directory, render and inspect one new camera plate. The optional Blender project includes its textures and geometry.

```sh
python build.py ./proof --hero-only --master ./proof/Windworks.blend
```

To build the four browser assets, give the command a destination directory.

```sh
python build.py ./meadow
```

The output includes a home portrait plate, two 10-view WebP sheets for immediate turns, and a 4-second H.264 orbit containing 120 independently rendered views. The file is silent. The runtime chooses the frame from the pointer-controlled camera yaw. The 20 stills come from every sixth rendered orbit frame. The home plate uses 16 path samples, the orbit six, and all use the same aperture and eye-height focus plane. Keep the 5.4-unit radius, camera height of 2.1, target height of 1.05, and target Z of −0.12 in sync with the character. The home camera faces 0.8 − π/10 radians. The contact shadow under Shelby is drawn with the live character.

To try your four assets, copy them into `dist/study/meadow/` and replace `dist/study/meadow-backdrop.js` with [the orbit adapter](../../examples/windworks/meadow-backdrop.js). Preserve the procedural adapter in version control. The angle above describes the plate camera. The live 3D camera in `meadow.js` has its own lens, zoom and focus compensation. Check alignment at both zoom limits and during orbit. Look for the frame seam at the horizon.

## Production references

- The specimen study folds and tapers each blade around a midrib and plants stems at sampled terrain height. The meadow uses those techniques at sizes that read around Shelby’s face and feet. [Meng To’s forest floor specimen](https://github.com/MengTo/Skills/tree/3a8517e09e9a258a8b8a1dfdb71579abe75f1c22/agent-skills/3d/forest-floor-specimen)
- The lens study uses camera-forward focus distance and physical gate size. This set holds the focus plane on the subject mark while the nearer grasses and far hedge soften naturally. [Camera lenses](https://github.com/MengTo/Skills/tree/3a8517e09e9a258a8b8a1dfdb71579abe75f1c22/agent-skills/3d/control-camera-lenses)
- The ThreeUI bookshelf places a high warm key, cooler fill and shaped reflections in a separately lit environment. A broad directional sun enters the clearing from upper left. A real forest probe fills leaf shadows and a wide sky-colored area fills the facing side. [ThreeUI bookshelf renderer](https://github.com/MengTo/threeui/blob/68802d5428071ada5c20db8094b1649e6bb770ed/src/shaders/bookshelf/bookshelfRenderer.js#L2439)
- Greg Zaal supplied the forest environment under CC0. The study uses a linear 512 × 256 light probe made from Blender’s 1K studio-light copy. [Blender’s HDRI source and license](https://github.com/blender/blender/commit/9600b23eaa9b0f078ee031d2dee055701db15737) · [Open Image Denoise release](https://github.com/OpenImageDenoise/oidn/releases/tag/v2.3.3)
