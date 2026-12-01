#!/usr/bin/env python3
"""Rasterise recorded screenshot commands into 1280x720 JPEGs under the 256 KiB cap."""
import json
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WIDTH, HEIGHT = 1280, 720
MAX_BYTES = 262144
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REGULAR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
_cache = {}


def parse_colour(value, alpha=1.0):
    if isinstance(value, str) and value.startswith("#") and len(value) >= 7:
        return (int(value[1:3], 16), int(value[3:5], 16), int(value[5:7], 16), int(255 * alpha))
    if isinstance(value, str) and value.startswith("rgb"):
        parts = value[value.index("(") + 1:value.index(")")].split(",")
        r, g, b = (int(float(p)) for p in parts[:3])
        a = float(parts[3]) if len(parts) > 3 else 1.0
        return (r, g, b, int(255 * a * alpha))
    return (0, 0, 0, int(255 * alpha))


def get_font(size, bold):
    key = (round(size), bold)
    if key not in _cache:
        _cache[key] = ImageFont.truetype(FONT_BOLD if bold else FONT_REGULAR, max(8, round(size)))
    return _cache[key]


def paint(commands):
    base = Image.new("RGBA", (WIDTH, HEIGHT), (7, 8, 18, 255))
    for cmd in commands:
        layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
        draw = ImageDraw.Draw(layer)
        alpha = cmd.get("alpha", 1.0)
        if cmd["type"] == "poly":
            pts = [(p[0], p[1]) for p in cmd["points"]]
            if len(pts) >= 3:
                draw.polygon(pts, fill=parse_colour(cmd.get("fill"), alpha))
        elif cmd["type"] == "lines":
            pts = [(p[0], p[1]) for p in cmd["points"]]
            if cmd.get("closed") and pts:
                pts = pts + [pts[0]]
            if len(pts) >= 2:
                draw.line(pts, fill=parse_colour(cmd.get("stroke"), alpha), width=max(1, round(cmd.get("width", 1))), joint="curve")
        elif cmd["type"] == "text":
            font = get_font(cmd["size"], cmd.get("bold"))
            colour = parse_colour(cmd.get("fill"), alpha)
            anchor = {"left": "ls", "center": "ms", "right": "rs"}.get(cmd.get("align", "left"), "ls")
            draw.text((cmd["x"], cmd["y"]), cmd["text"], font=font, fill=colour, anchor=anchor)
        base.alpha_composite(layer)
    return base.convert("RGB")


def main():
    with open(os.path.join(ROOT, "tools", "shots-data.json")) as fh:
        shots = json.load(fh)
    outdir = os.path.join(ROOT, "screenshots")
    os.makedirs(outdir, exist_ok=True)
    for shot in shots:
        img = paint(shot["commands"])
        path = os.path.join(outdir, shot["name"])
        quality = 88
        while True:
            img.save(path, "JPEG", quality=quality)
            if os.path.getsize(path) <= MAX_BYTES or quality <= 40:
                break
            quality -= 8
        print(shot["name"], os.path.getsize(path), "bytes, quality", quality)


if __name__ == "__main__":
    main()
