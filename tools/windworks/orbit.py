"""Photograph a finished, packed Windworks meadow from the existing camera orbit."""

from pathlib import Path
import argparse
import math
import sys
import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument("--output", type=Path, required=True)
parser.add_argument("--frames", type=int, nargs="+", required=True)
parser.add_argument("--views", type=int, required=True)
parser.add_argument("--prefix", default="film")
parser.add_argument("--width", type=int, required=True)
parser.add_argument("--samples", type=int, required=True)
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
args.output.mkdir(exist_ok=True, parents=True)

scene = bpy.context.scene
camera = scene.camera
scene.cycles.samples = args.samples
scene.render.resolution_x = args.width
scene.render.resolution_y = round(args.width / 1.42)
target = Vector((0.0, 0.12, 1.05))
for index in args.frames:
    yaw = 0.8 + math.tau * index / args.views
    camera.location = (5.4 * math.sin(yaw), 0.12 - 5.4 * math.cos(yaw), 2.10)
    camera.rotation_euler = (
        (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    scene.render.filepath = str(
        (args.output / f"{args.prefix}-{index:02}.png").resolve()
    )
    bpy.ops.render.render(write_still=True)
