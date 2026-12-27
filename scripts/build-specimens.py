"""Build 1600x1000 project thumbnails from real project evidence (needs Pillow).

Photos are centre-cropped. Plots and diagrams on white are inverted (hue kept) so
they sit on the dark page; the untouched originals stay on each project page.
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets/projects"
OUT = SRC / "specimens"
SIZE = (1600, 1000)
BG = (11, 15, 18)


def photo(name, centre=(.5, .5)):
    image = ImageOps.exif_transpose(Image.open(SRC / name)).convert("RGB")
    return ImageOps.fit(image, SIZE, Image.LANCZOS, centering=centre)


def plot(name, thicken=1):
    """thicken > 1 widens hairlines so dense plots survive downscaling."""
    image = Image.open(SRC / name).convert("RGBA")
    flat = Image.new("RGB", image.size, "white")
    flat.paste(image, mask=image.split()[3])
    if thicken > 1:
        flat = flat.filter(ImageFilter.MinFilter(thicken))
    inverted = ImageOps.invert(flat)
    hue, sat, val = inverted.convert("HSV").split()
    hue = hue.point(lambda h: (h + 128) % 256)
    dark = Image.merge("HSV", (hue, sat, val)).convert("RGB")
    dark = ImageChops.lighter(dark, Image.new("RGB", dark.size, BG))
    dark.thumbnail((1500, 900), Image.LANCZOS)
    canvas = Image.new("RGB", SIZE, BG)
    canvas.paste(dark, ((SIZE[0] - dark.width) // 2, (SIZE[1] - dark.height) // 2))
    return ImageEnhance.Brightness(canvas).enhance(1.15) if thicken > 1 else canvas


def screens(*names):
    canvas = Image.new("RGB", SIZE, BG)
    shots = [Image.open(SRC / n).convert("RGB") for n in names]
    shots = [s.resize((round(s.width * 900 / s.height), 900), Image.LANCZOS) for s in shots]
    gap = 70
    x = (SIZE[0] - sum(s.width for s in shots) - gap * (len(shots) - 1)) // 2
    for shot in shots:
        canvas.paste(shot, (x, 50))
        x += shot.width + gap
    return canvas


def main():
    OUT.mkdir(exist_ok=True)
    items = {
        "muon": plot("muon-g2/hero-toy-wiggle-fit.png", thicken=5),
        "psxm": plot("muon-g2/evidence-psxm-field.png"),
        "pendulum": photo("compound-pendulum/hero-apparatus-in-water.jpg", (.5, .4)),
        "glove": photo("second-touch-reality/hero-haptic-glove.jpg", (.4, .5)),
        "onetap": screens("one-tap-reality/screen-album-editor.jpg",
                          "one-tap-reality/screen-city-map.jpg",
                          "one-tap-reality/screen-profile.jpg"),
        "oxford-break": photo("oxford-break/cover.jpg"),
        "forum": photo("ocf-leadership/hero-opening-remarks.jpg", (.5, .65)),
        "manim": plot("manim/evidence-muon-positron-diagram.png"),
        "library": plot("oxford-physics/files/3mm-c090e7cf51d6.png"),
    }
    for name, image in items.items():
        if image is not None:
            image.save(OUT / f"{name}.jpg", quality=84, optimize=True, progressive=True)


if __name__ == "__main__":
    main()
