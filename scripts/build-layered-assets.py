"""Build the paint washes and pack the photo cut-outs for the layered pages.

Usage: build-layered-assets.py [directory of cut-out PNG files]

The washes are procedural, so they always rebuild. The cut-outs come from
`cut-out-photos.swift`, which lifts the subject from a photograph the website
already uses. Leave the directory out to rebuild only the washes.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, zoom

ROOT = Path(__file__).resolve().parents[1] / "frontend"
ASSETS = ROOT / "public/assets"
MANIFEST = ROOT / "src/lib/cutouts.json"
CUTOUT_WIDTHS = (480, 960)

# name: top and bottom of the cropped side, depth of the curve
CROPPED_LEFT = {
    "coffee-cup": (0.5, 0.84, 0.028),
    "coffee-table": (0.5, 0.84, 0.028),
}

# name: areas that the cut-out keeps by mistake. Points are 0 to 1.
# "coffee-cup" is a copy of "coffee-table" without the plate of sandwiches.
UNWANTED = {
    "coffee-cup": [
        [
            (0.5469, 0.0000),
            (0.5469, 0.3411),
            (0.5523, 0.3431),
            (0.5585, 0.3485),
            (0.5625, 0.3596),
            (0.5625, 0.3706),
            (0.5580, 0.3834),
            (0.5492, 0.3971),
            (0.5369, 0.4172),
            (0.5415, 0.4226),
            (0.5585, 0.4418),
            (0.5708, 0.4810),
            (0.5892, 0.5154),
            (0.6231, 0.5375),
            (0.6231, 1.0000),
            (1.0000, 1.0000),
            (1.0000, 0.0000),
        ],
    ],
    "loaded-fries": [
        [
            (0.8486, 0.2528),
            (0.8472, 0.2667),
            (0.8439, 0.2819),
            (0.8378, 0.3000),
            (0.8389, 0.3139),
            (0.8500, 0.3139),
            (0.8542, 0.3028),
            (0.8750, 0.2833),
            (0.8931, 0.2653),
            (0.9028, 0.2681),
            (0.9111, 0.2806),
            (0.9250, 0.2792),
            (0.9389, 0.2889),
            (0.9389, 0.3028),
            (0.9222, 0.3250),
            (0.8972, 0.3458),
            (0.8861, 0.3667),
            (0.8792, 0.3792),
            (0.8889, 0.3764),
            (0.9111, 0.3833),
            (0.9361, 0.3639),
            (0.9667, 0.3625),
            (0.9883, 0.3667),
            (0.9903, 0.3833),
            (0.9917, 0.4000),
            (1.0000, 0.4000),
            (1.0000, 0.2528),
        ],
        [
            (0.0986, 0.7028),
            (0.1097, 0.7167),
            (0.1278, 0.7347),
            (0.1417, 0.7458),
            (0.1597, 0.7625),
            (0.1417, 0.7722),
            (0.0861, 0.7583),
            (0.0861, 0.7028),
        ],
    ],
}

# name: seed, width, height, pigment, darker pigment at the edges, opacity
WASHES = {
    "sage": (3, 1500, 1100, (96, 133, 116), (130, 170, 146), 0.95),
    "cream": (8, 1600, 1100, (255, 248, 230), (214, 160, 84), 1),
    "gold": (8, 1600, 1100, (236, 178, 96), (186, 124, 46), 0.9),
    "pine": (12, 1500, 1100, (21, 54, 46), (10, 34, 28), 1),
    "honey": (21, 1500, 1100, (249, 210, 144), (222, 164, 84), 1),
    "leaf": (33, 1300, 1000, (125, 156, 136), (70, 112, 92), 0.95),
}


def noise(random, height, width, octaves=7, base=3):
    total = np.zeros((height, width))
    strength = 1
    for octave in range(octaves):
        cells = base * 2**octave
        grid = random.random((cells + 2, int(cells * width / height) + 2))
        scale = (
            height / (grid.shape[0] - 1) + 0.01,
            width / (grid.shape[1] - 1) + 0.01,
        )
        total += strength * (zoom(grid, scale, order=3)[:height, :width] - 0.5)
        strength *= 0.55
    return total


def wash(seed, width, height, pigment, edge_pigment, opacity):
    random = np.random.default_rng(seed)
    y, x = np.mgrid[0:height, 0:width]
    alpha = np.zeros((height, width))
    edges = np.zeros((height, width))
    for _ in range(4):
        center_x = 0.5 + random.uniform(-0.1, 0.1)
        center_y = 0.5 + random.uniform(-0.08, 0.08)
        radius_x = random.uniform(0.3, 0.37)
        radius_y = random.uniform(0.27, 0.35)
        distance = np.sqrt(
            ((x / width - center_x) / radius_x) ** 2
            + ((y / height - center_y) / radius_y) ** 2
        )
        depth = 1 - distance + noise(random, height, width) * 0.95
        shape = np.clip(depth * width / 70, 0, 1)
        rim = np.exp(-np.clip(depth, 0, 9) * width / 28) * shape
        pooled = 0.24 + 0.16 * noise(random, height, width, 5, 2)
        alpha = 1 - (1 - alpha) * (1 - shape * pooled)
        alpha = 1 - (1 - alpha) * (1 - rim * 0.34)
        edges += rim * 0.4
    grain = gaussian_filter(random.standard_normal((height, width)), 1.1)
    alpha *= 1 + 0.1 * grain / grain.std()
    margin = np.minimum.reduce([x, y, width - 1 - x, height - 1 - y]) / 60
    alpha *= np.clip(margin, 0, 1)
    for _ in range(46):
        drop_x = random.uniform(0.04, 0.96) * width
        drop_y = random.uniform(0.05, 0.95) * height
        radius = random.exponential(5) + 2
        distance = np.hypot(x - drop_x, (y - drop_y) * 1.1)
        alpha = np.maximum(alpha, np.clip(radius - distance, 0, 1) * 0.6)
    edges = np.clip(edges, 0, 1)[..., None]
    color = np.array(pigment) * (1 - edges) + np.array(edge_pigment) * edges
    pixels = np.dstack([color, np.clip(alpha * opacity, 0, 1) * 255])
    return Image.fromarray(pixels.astype("uint8"), "RGBA")


def build_washes():
    output = ASSETS / "washes"
    output.mkdir(parents=True, exist_ok=True)
    for name, recipe in WASHES.items():
        image = wash(*recipe)
        size = (1200, round(1200 * image.height / image.width))
        image.resize(size, Image.LANCZOS).save(
            output / f"{name}.webp", quality=68, alpha_quality=62, method=6
        )
        print(f"washes/{name}.webp")


def round_left_edge(image, top, bottom, depth):
    """Curve a left side that the photograph crops straight. Values are 0 to 1."""
    alpha = np.asarray(image.getchannel("A"), dtype=float)
    rows = np.arange(image.height) / image.height
    offset = (rows - (top + bottom) / 2) / ((bottom - top) / 2)
    inset = np.where(np.abs(offset) <= 1, depth * image.width * offset**2, 0)
    columns = np.arange(image.width)[None, :]
    alpha *= np.clip(columns - inset[:, None] + 1, 0, 1)
    image.putalpha(Image.fromarray(alpha.round().astype("uint8")))


def erase_areas(image, areas):
    """Clear each area, then trim the empty border."""
    mask = Image.new("L", image.size, 255)
    draw = ImageDraw.Draw(mask)
    for area in areas:
        draw.polygon([(x * image.width, y * image.height) for x, y in area], fill=0)
    mask = np.asarray(mask, dtype=float)
    alpha = np.asarray(image.getchannel("A"), dtype=float)
    alpha = np.minimum(alpha, gaussian_filter(mask, 1.2))
    alpha[alpha < 8] = 0
    image.putalpha(Image.fromarray(alpha.round().astype("uint8")))
    return image.crop(image.getchannel("A").getbbox())


def pack_cutouts(directory):
    output = ASSETS / "cutouts"
    output.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for source in sorted(directory.glob("*.png")):
        image = Image.open(source).convert("RGBA")
        if source.stem in CROPPED_LEFT:
            round_left_edge(image, *CROPPED_LEFT[source.stem])
        if source.stem in UNWANTED:
            image = erase_areas(image, UNWANTED[source.stem])
        widths = [width for width in CUTOUT_WIDTHS if width < image.width * 0.9]
        variants = []
        for width in [*widths, image.width]:
            name = f"{source.stem}-{width}.webp"
            height = round(width * image.height / image.width)
            image.resize((width, height), Image.LANCZOS).save(
                output / name, quality=84, alpha_quality=92, method=6
            )
            variants.append({"src": f"/assets/cutouts/{name}", "width": width})
        manifest[source.stem] = {
            "width": image.width,
            "height": image.height,
            "variants": variants,
        }
        print(f"cutouts/{source.stem}")
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("cutouts", type=Path, nargs="?")
    args = parser.parse_args()
    build_washes()
    if args.cutouts:
        pack_cutouts(args.cutouts)


if __name__ == "__main__":
    main()
