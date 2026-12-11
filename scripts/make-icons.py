"""Generate the app icons from the Venxr mark (assets/brand/venxr-mark.png).

White mark on a Deep Navy tile, as the brand asks for the white logo on dark
backgrounds. Run `npm run icons` after replacing the mark.
"""
import sys
from pathlib import Path
from PIL import Image

NAVY = (5, 5, 69, 255)
MARK = Image.open(Path(__file__).resolve().parent.parent / "assets/brand/venxr-mark.png").convert("RGBA")
WHITE_MARK = Image.new("RGBA", MARK.size, (255, 255, 255, 255))
WHITE_MARK.putalpha(MARK.getchannel("A"))


def icon(size: int, padding: float) -> Image.Image:
    """`padding` is the share of the tile left empty on each side (maskable icons need ~20%)."""
    tile = Image.new("RGBA", (size, size), NAVY)
    inner = round(size * (1 - 2 * padding))
    mark = WHITE_MARK.resize((inner, inner), Image.LANCZOS)
    offset = (size - inner) // 2
    tile.alpha_composite(mark, (offset, offset))
    return tile


out = Path(sys.argv[1] if len(sys.argv) > 1 else "public/icons")
out.mkdir(parents=True, exist_ok=True)
icon(192, 0.16).convert("RGB").save(out / "icon-192.png")
icon(512, 0.16).convert("RGB").save(out / "icon-512.png")
icon(512, 0.24).convert("RGB").save(out / "icon-maskable-512.png")
icon(180, 0.16).convert("RGB").save(out / "apple-touch-icon.png")
# Browser-tab icon; Turbopack needs RGBA inside the .ico.
icon(64, 0.1).save(Path("src/app/favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])

# Android app (decision-log #49): launcher icons per density and the navy splash screen.
res = Path("android/app/src/main/res")
if res.is_dir():
    for density, scale in {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}.items():
        folder = res / f"mipmap-{density}"
        legacy = icon(round(48 * scale), 0.16).convert("RGB")
        legacy.save(folder / "ic_launcher.png")
        legacy.save(folder / "ic_launcher_round.png")
        # Adaptive icon foreground: 108 dp with the mark inside the 66 dp safe zone, on the navy
        # background colour set in values/ic_launcher_background.xml.
        size = round(108 * scale)
        fg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        inner = round(size * 0.42)
        fg.alpha_composite(WHITE_MARK.resize((inner, inner), Image.LANCZOS), ((size - inner) // 2, (size - inner) // 2))
        fg.save(folder / "ic_launcher_foreground.png")
    for splash in res.glob("drawable*/splash.png"):
        w, h = Image.open(splash).size
        tile = Image.new("RGBA", (w, h), NAVY)
        inner = round(min(w, h) * 0.28)
        tile.alpha_composite(WHITE_MARK.resize((inner, inner), Image.LANCZOS), ((w - inner) // 2, (h - inner) // 2))
        tile.convert("RGB").save(splash)
