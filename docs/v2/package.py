"""Build the Pages directory and root-index itch archive from the release checkout."""
from pathlib import Path
import argparse
import subprocess
import zipfile
import shutil

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path)
out = parser.parse_args().output.resolve()
site = out / "pages"
site.mkdir(parents=True, exist_ok=False)
paths = subprocess.check_output(["git", "ls-files"], cwd=root, text=True).splitlines()
runtime = {"combat", "crunch", "feel", "flow", "lab", "stages", "studio"}
with zipfile.ZipFile(out / "ASMR-MUSOU-v2-RC.zip", "w", zipfile.ZIP_DEFLATED) as archive:
    for name in paths:
        path = Path(name)
        if name not in {"index.html", "studio.html"} and path.parts[0] not in runtime:
            continue
        if name.startswith("lab/resonance/") and path.suffix == ".html":
            continue
        target = site / path
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(root / path, target)
        archive.write(target, name)
