"""Build an offline file without changing the checkout."""
from pathlib import Path
import argparse

parser = argparse.ArgumentParser(description=__doc__)
parser.parse_args()
root = Path(__file__).resolve().parent
build = (root / "index.html").read_text(encoding="utf-8")
scripts = ("loom.js", "residents.js", "valley.js", "portrait.js", "figures.js", "crossing.js", "game.js")
for name in ("cranes.js", "renderer.js", *scripts):
    source = (root / name).read_text(encoding="utf-8")
    slot = f'<script src="{name}"></script>'
    if build.count(slot) != 1 or "</script" in source.lower():
        raise SystemExit("Check script slot and embedded source for " + name)
    build = build.replace(slot, "<script>\n" + source + "\n</script>")
if any(token in build.lower() for token in ("<script src=", ".rbxl", "application/octet-stream;base64", "<iframe")):
    raise SystemExit("Expected a self-contained WebGL gallery")
output = Path("Jinglianshan3D.html")
with output.open("x", encoding="utf-8", newline="\n") as handle:
    handle.write(build)
print(output.resolve())
