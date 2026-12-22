"""Archive the single staged Windows gallery and compare it byte for byte."""
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_DEFLATED

stage = Path(__file__).resolve().parents[1] / "Saved/StagedBuilds/Windows"
output = Path(sys.argv[1])
files = {}
for item in stage.rglob("*"):
    if item.is_symlink() or getattr(item.stat(), "st_file_attributes", 0) & 1024:
        raise ValueError(item)
    if not item.is_file() or item.match("Manifest_*.txt"):
        continue
    relative = item.relative_to(stage)
    if relative.parts[0] not in {"Engine", "Jinglianshan", "Jinglianshan.exe", "NOTICES.txt"} or item.suffix.lower() in {".pdb", ".log"} or "Saved" in relative.parts:
        raise ValueError(item)
    files["Jinglianshan3D/" + relative.as_posix()] = item
for name in ("Jinglianshan.exe", "NOTICES.txt", "Jinglianshan/Binaries/Win64/Jinglianshan-Win64-Shipping.exe", "Jinglianshan/Content/Paks/Jinglianshan-Windows.ucas"):
    if "Jinglianshan3D/" + name not in files:
        raise ValueError(name)
with ZipFile(output, "x", ZIP_DEFLATED, compresslevel=3) as z:
    for name, source in files.items():
        z.write(source, name)
with ZipFile(output) as z:
    if z.namelist() != list(files):
        raise ValueError("Archive inventory mismatch")
    for name, source in files.items():
        with z.open(name) as packed, source.open("rb") as raw:
            while block := raw.read(1024 * 1024):
                if block != packed.read(len(block)):
                    raise ValueError(name)
            if packed.read(1):
                raise ValueError(name)
print(len(files), "verified files", output.stat().st_size, "bytes")
