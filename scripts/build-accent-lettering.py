"""Build fixed accent graphics from the licensed local font."""

import argparse
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont


RECIPES = {
    "make-something": (["AND MAKE SOMETHING."], "#f9d290"),
    "make-something-mobile": (["AND MAKE", "SOMETHING."], "#f9d290"),
    "fourth-place": (["FOR FOURTH PLACE."], "#15362e"),
    "on-house": (["ON THE HOUSE."], "#f9d290"),
    "to-chance": (["TO CHANCE."], "#f9d290"),
    "art-food-music": (["ART, FOOD, MUSIC"], "#f9d290"),
    "next-idea": (["YOUR NEXT IDEA."], "#15362e"),
    "favorites": (["A FEW FAVORITES."], "#f9d290"),
    "paint-place": (["THE PAINT. THE PLACE."], "#15362e"),
}


def render(font, lines, color):
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    units = font["head"].unitsPerEm
    paths = []
    bounds = []
    for line_index, line in enumerate(lines):
        x = 0
        baseline = line_index * units * 0.95
        for char in line:
            if ord(char) not in cmap:
                raise ValueError(f"The font does not contain {char!r}.")
            name = cmap[ord(char)]
            transform = (1, 0, 0, -1, x, baseline)
            pen = SVGPathPen(
                glyphs, ntos=lambda value: f"{value:.2f}".rstrip("0").rstrip(".") or "0"
            )
            glyphs[name].draw(TransformPen(pen, transform))
            if pen.getCommands():
                paths.append(pen.getCommands())
            bounds_pen = BoundsPen(glyphs)
            glyphs[name].draw(TransformPen(bounds_pen, transform))
            if bounds_pen.bounds:
                bounds.append(bounds_pen.bounds)
            x += font["hmtx"][name][0]
    padding = units * 0.025
    left = min(box[0] for box in bounds) - padding
    top = min(box[1] for box in bounds) - padding
    width = max(box[2] for box in bounds) + padding - left
    height = max(box[3] for box in bounds) + padding - top
    output_height = 120 * len(lines)
    output_width = round(width / height * output_height)
    content = "".join(f'<path d="{path}"/>' for path in paths)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" '
        f'width="{output_width}" height="{output_height}" '
        f'viewBox="{left:g} {top:g} {width:g} {height:g}">'
        f'<g fill="{color}">{content}</g></svg>\n'
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("font", type=Path)
    args = parser.parse_args()
    font = TTFont(args.font)
    output = Path(__file__).resolve().parents[1] / "frontend/public/assets/lettering"
    output.mkdir(parents=True, exist_ok=True)
    for name, (lines, color) in RECIPES.items():
        target = output / f"{name}.svg"
        target.write_text(render(font, lines, color))
        print(target.name)


if __name__ == "__main__":
    main()
