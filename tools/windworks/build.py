"""Build the 20-angle inspection set and the browser-scrubbable 120-camera meadow."""

from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
import shutil
import subprocess
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parent


def develop(png, oidn, scratch, threads):
    with Image.open(png) as image:
        pixels = np.asarray(image.convert("RGB"), dtype=np.float32) / 255
    height, width, _ = pixels.shape
    source = scratch / "sample.pfm"
    target = scratch / "clean.pfm"
    with source.open("wb") as stream:
        stream.write(f"PF\n{width} {height}\n-1.0\n".encode("ascii"))
        stream.write(pixels[::-1].astype("<f4").tobytes())
    subprocess.run(
        [
            oidn,
            "--ldr",
            str(source),
            "--srgb",
            "--threads",
            str(threads),
            "-q",
            "high",
            "-o",
            str(target),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
    )
    with target.open("rb") as stream:
        for _ in range(3):
            stream.readline()
        clean = (
            np.frombuffer(stream.read(), dtype="<f4")
            .reshape(height, width, 3)[::-1]
            .clip(0, 1)
        )
    luma = clean @ np.float32([0.2126, 0.7152, 0.0722])
    paint = luma[:, :, None] + (clean - luma[:, :, None]) * 1.11
    paint += 0.095 * (paint - gaussian_filter(paint, (1, 1, 0)))
    return Image.fromarray(np.uint8((paint * 255 + 0.5).clip(0, 255)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "output",
        type=Path,
        help="Directory receiving clearing.webp, views-0/1.webp and orbit.mp4",
    )
    parser.add_argument(
        "--probe",
        type=Path,
        help="Optional linear forest HDR, otherwise use Blender’s built-in forest probe",
    )
    parser.add_argument(
        "--master", type=Path, help="Also save an editable, packed Blender scene"
    )
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument(
        "--hero-only",
        action="store_true",
        help="Render just the default camera, for visual development",
    )
    args = parser.parse_args()
    for binary in ["blender", "oidnDenoise", "ffmpeg"]:
        if not shutil.which(binary):
            parser.error("Missing executable " + binary)
    output = args.output.resolve()
    output.mkdir(exist_ok=True, parents=True)
    with TemporaryDirectory(prefix="windworks-") as directory:
        work = Path(directory)
        subprocess.run(
            [sys.executable, str(ROOT / "sky.py"), str(work / "painted-sky.png")],
            check=True,
        )

        def render(frames, views, prefix, width, samples, master=None):
            command = [
                "blender",
                "-b",
                "-noaudio",
                "-t",
                str(args.threads),
                "-P",
                str(ROOT / "garden.py"),
                "--",
                "--build",
                str(work),
                "--views",
                str(views),
                "--frames",
                *map(str, frames),
                "--prefix",
                prefix,
                "--width",
                str(width),
                "--samples",
                str(samples),
            ]
            if args.probe:
                command += ["--probe", str(args.probe.resolve())]
            if master:
                command += ["--save-master", str(master.resolve())]
            subprocess.run(command, check=True)

        # The 20 fast-drag frames are photographically identical to every sixth
        # orbit frame. Downsample those renders rather than shading a second orbit.
        master = args.master or work / "Windworks.blend"
        render([19], 20, "view", 860, 16, master)
        home = develop(work / "view-19.png", "oidnDenoise", work, args.threads)
        home.save(output / "clearing.webp", quality=89, method=6)
        if args.hero_only:
            return
        sheets = [Image.new("RGB", (2130, 600)) for _ in range(2)]
        subprocess.run(
            [
                "blender",
                "-b",
                str(master),
                "-t",
                str(args.threads),
                "-P",
                str(ROOT / "orbit.py"),
                "--",
                "--output",
                str(work),
                "--views",
                "120",
                "--frames",
                *map(str, range(120)),
                "--width",
                "716",
                "--samples",
                "6",
            ],
            check=True,
        )
        target = work / "orbit.mp4"
        command = [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            "716x504",
            "-r",
            "30",
            "-i",
            "-",
            "-an",
            "-c:v",
            "libx264",
            "-threads",
            str(args.threads),
            "-preset",
            "fast",
            "-crf",
            "22",
            "-g",
            "6",
            "-keyint_min",
            "6",
            "-sc_threshold",
            "0",
            "-bf",
            "0",
            "-pix_fmt",
            "yuv420p",
            "-profile:v",
            "main",
            "-movflags",
            "+faststart",
            str(target),
        ]
        with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
            for index in range(120):
                frame = develop(
                    work / f"film-{index:02}.png", "oidnDenoise", work, args.threads
                )
                encoder.stdin.write(frame.tobytes())
                if index % 6 == 0:
                    key = index // 6
                    slot = key % 10
                    card = home if key == 19 else frame
                    sheets[key // 10].paste(
                        card.resize((426, 300), Image.Resampling.LANCZOS),
                        ((slot % 5) * 426, (slot // 5) * 300),
                    )
            encoder.stdin.close()
            if encoder.wait():
                raise RuntimeError("Orbit encode failed")
        shutil.copyfile(target, output / "orbit.mp4")
        for index, sheet in enumerate(sheets):
            sheet.save(output / f"views-{index}.webp", quality=84, method=6)


if __name__ == "__main__":
    main()
