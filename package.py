"""Build an offline file without changing the checkout."""
from pathlib import Path
import argparse

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--game", action="store_true", help="Build the separate main game")
game = parser.parse_args().game
root = Path(__file__).resolve().parent
build = (root / ("crossing.html" if game else "index.html")).read_text(encoding="utf-8")
scripts = ("residents.js", "valley.js", "figures.js", "crossing.js") if game else ("game.js",)
for name in ("cranes.js", "renderer.js", *scripts):
    source = (root / name).read_text(encoding="utf-8")
    slot = f'<script src="{name}"></script>'
    if build.count(slot) != 1 or "</script" in source.lower():
        raise SystemExit("Check script slot and embedded source for " + name)
    build = build.replace(slot, "<script>\n" + source + "\n</script>")
output = Path("RootGatherers.html" if game else "Jinglianshan3D.html")
with output.open("x", encoding="utf-8", newline="\n") as handle:
    handle.write(build)
print(output.resolve())
