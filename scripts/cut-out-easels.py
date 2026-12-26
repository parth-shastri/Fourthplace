"""Cut the canvases and their wooden stands out of the art table photograph.

Usage: cut-out-easels.py <output directory>

Pass the same directory to `build-layered-assets.py` to write the WebP files.
The stands have thin legs with gaps between them, so the outlines are traced
by hand. Each outline uses its own crop of the photograph: the points are
pixels in that crop after it is enlarged.
"""

import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ASSETS = Path(__file__).resolve().parents[1] / "frontend/public/assets"
PHOTO = ASSETS / "mood/art-table-warm.webp"
SCALE = 4

# name: left and top of the crop in the photograph, enlargement, outlines
EASELS = {
    "abstract": (
        (112, 540, 5),
        [
            [(450, 60), (540, 48), (545, 68), (570, 68), (604, 140), (445, 110)],
            [
                (450, 60),
                (470, 70),
                (492, 240),
                (492, 310),
                (440, 535),
                (357, 540),
                (442, 110),
            ],
            [(470, 95), (540, 95), (597, 525), (520, 528), (490, 260)],
            [(540, 66), (568, 69), (763, 516), (682, 520), (572, 300), (545, 110)],
            [(44, 551), (786, 511), (841, 1172), (143, 1231)],
            [(192, 1222), (841, 1168), (841, 1180), (192, 1246)],
            [(216, 1298), (291, 1294), (262, 1450), (192, 1439)],
        ],
    ),
    "tree": (
        (266, 560, 5),
        [
            [(457, 60), (476, 46), (558, 49), (578, 60), (588, 100), (450, 120)],
            [(457, 60), (475, 100), (475, 285), (408, 530), (324, 524), (437, 120)],
            [
                (470, 95),
                (558, 95),
                (572, 380),
                (618, 550),
                (533, 540),
                (505, 390),
                (481, 285),
            ],
            [(558, 62), (577, 59), (728, 552), (615, 550), (570, 370)],
            [(119, 511), (853, 551), (861, 562), (854, 1262), (142, 1220)],
            [(134, 1140), (142, 1220), (108, 1212)],
            [
                (40, 1222),
                (58, 1207),
                (142, 1212),
                (855, 1254),
                (963, 1261),
                (967, 1270),
                (963, 1338),
                (42, 1291),
            ],
            [
                (858, 956),
                (1020, 1470),
                (1016, 1488),
                (947, 1508),
                (882, 1330),
                (856, 1258),
            ],
            [(86, 1290), (166, 1296), (124, 1461), (46, 1438)],
        ],
    ),
    "plant": (
        (430, 745, 4),
        [
            [(427, 44), (540, 39), (558, 75), (545, 105), (468, 112), (428, 90)],
            [
                (427, 44),
                (457, 62),
                (468, 110),
                (465, 300),
                (402, 540),
                (294, 555),
                (412, 120),
            ],
            [
                (457, 62),
                (548, 95),
                (545, 220),
                (530, 278),
                (486, 526),
                (408, 540),
                (465, 300),
            ],
            [(540, 40), (720, 505), (626, 518), (530, 280), (545, 100)],
            [(148, 571), (916, 479), (927, 487), (942, 1194), (196, 1304)],
            [(179, 1016), (198, 1302), (97, 1312)],
            [
                (77, 1311),
                (196, 1297),
                (940, 1188),
                (1038, 1173),
                (1046, 1190),
                (1044, 1249),
                (91, 1400),
                (79, 1389),
            ],
            [(80, 1392), (177, 1382), (121, 1566), (44, 1547), (42, 1520)],
            [(922, 1266), (1006, 1254), (1054, 1391), (991, 1423)],
        ],
    ),
    # The stand of the large canvas continues behind the plant canvas.
    "woman": (
        (470, 520, 4),
        [
            [
                (30, 84),
                (1068, 31),
                (1079, 41),
                (1055, 1295),
                (1003, 1306),
                (90, 1357),
                (79, 1348),
            ],
            [(330, 1338), (1003, 1304), (1003, 1367), (330, 1400)],
            [(922, 1368), (984, 1364), (1022, 1488), (966, 1513)],
        ],
    ),
}
CUTOUTS = {
    "tree-easel": ["tree"],
    "abstract-easel": ["abstract"],
    "plant-easel": ["plant"],
    "easel-pair": ["woman", "plant"],
}


def enlarge(name):
    """Return the outlines of an easel in pixels of the enlarged photograph."""
    (left, top, zoom), outlines = EASELS[name]
    return [
        [((left + x / zoom) * SCALE, (top + y / zoom) * SCALE) for x, y in outline]
        for outline in outlines
    ]


def outline_mask(size, outlines):
    mask = Image.new("L", size)
    draw = ImageDraw.Draw(mask)
    for outline in outlines:
        draw.polygon(outline, fill=255)
    return mask


def complete_abstract(photo):
    """Rebuild the end of the stand that the tree canvas hides.

    The leg is the visible part above the canvas, longer. The ledge is the
    visible part below the canvas, longer.
    """
    left, top, zoom = EASELS["abstract"][0]
    parts = [
        (
            [(672, 300), (755, 497), (672, 500), (572, 300)],
            [(800, 594), (1137, 1362), (1062, 1398), (715, 594)],
        ),
        (
            [(192, 1246), (835, 1184), (835, 1243), (201, 1300)],
            [(192, 1240), (1062, 1140), (1062, 1221), (201, 1300)],
        ),
    ]
    origin = np.float32((left, top))
    result = photo.copy()
    extra = Image.new("L", photo.size)
    for source, target in parts:
        source, target = (
            (origin + np.float32(points) / zoom) * SCALE for points in (source, target)
        )
        matrix = cv2.getPerspectiveTransform(source, target)
        moved = cv2.warpPerspective(np.asarray(photo), matrix, photo.size)
        mask = outline_mask(photo.size, [[tuple(point) for point in target.tolist()]])
        result.paste(Image.fromarray(moved), mask=mask)
        extra.paste(255, mask=mask)
    canvas = outline_mask(photo.size, [enlarge("abstract")[4]])
    result.paste(photo, mask=canvas)
    return result, extra


def cut_out(photo, names):
    mask = outline_mask(photo.size, [line for name in names for line in enlarge(name)])
    if names == ["abstract"]:
        photo, extra = complete_abstract(photo)
        mask.paste(255, mask=extra)
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.1))
    result = photo.copy()
    result.putalpha(mask)
    return result.crop(mask.getbbox())


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("output", type=Path)
    output = parser.parse_args().output
    photo = Image.open(PHOTO).convert("RGB")
    size = (photo.width * SCALE, photo.height * SCALE)
    photo = photo.resize(size, Image.LANCZOS)
    for name, parts in CUTOUTS.items():
        cut_out(photo, parts).save(output / f"{name}.png")


if __name__ == "__main__":
    main()
