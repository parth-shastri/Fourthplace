"""Build fixed accent graphics from the licensed local font."""

import argparse
import json
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont


# The page tints each phrase with a CSS mask, so one file serves every surface.
RECIPES = {
    "make-something": ["AND MAKE SOMETHING."],
    "make-something-stacked": ["AND MAKE", "SOMETHING."],
    "rest-can-wait": ["THE REST CAN WAIT."],
    "rest-can-wait-stacked": ["THE REST", "CAN WAIT."],
    "favorites": ["A FEW FAVORITES."],
    "favorites-stacked": ["A FEW", "FAVORITES."],
    "paint-place": ["THE PAINT. THE PLACE."],
    "paint-place-stacked": ["THE PAINT.", "THE PLACE."],
    "to-chance": ["TO CHANCE."],
    "next-idea": ["YOUR NEXT IDEA."],
    "next-idea-stacked": ["YOUR", "NEXT IDEA."],
    "happening": ["HAPPENING."],
    "art-food-music": ["ART, FOOD, MUSIC"],
    "fourth-place": ["FOR FOURTH PLACE."],
    "milestones": ["MILESTONES"],
    "at-fourth-place": ["AT FOURTH PLACE"],
    "much-more": ["AND MUCH MORE."],
    "the-door": ["THE DOOR"],
    "your-visit": ["YOUR VISIT?"],
    "a-regular": ["A REGULAR."],
    "back": ["BACK."],
    "on-house": ["ON THE HOUSE."],
    "wallet": ["WALLET"],
    "not-here": ["IS NOT HERE."],
    "studio": ["STUDIO"],
    "the-counter": ["THE COUNTER."],
    "opening": ["OPENING THE GALLERY"],
}


def render(font, lines):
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
    markup = (
        f'<svg xmlns="http://www.w3.org/2000/svg" '
        f'width="{output_width}" height="{output_height}" '
        f'viewBox="{left:g} {top:g} {width:g} {height:g}">'
        f"<g>{content}</g></svg>\n"
    )
    return markup, output_width, output_height


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("font", type=Path)
    args = parser.parse_args()
    font = TTFont(args.font)
    output = Path(__file__).resolve().parents[1] / "frontend/public/assets/lettering"
    output.mkdir(parents=True, exist_ok=True)
    sizes = {}
    for name, lines in RECIPES.items():
        target = output / f"{name}.svg"
        markup, width, height = render(font, lines)
        target.write_text(markup)
        sizes[name] = [width, height]
        print(target.name)
    manifest = output.parents[2] / "src/lib/lettering.json"
    manifest.write_text(json.dumps(sizes, indent=2) + "\n")


if __name__ == "__main__":
    main()
