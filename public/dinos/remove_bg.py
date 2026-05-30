import os
from pathlib import Path
from rembg import remove
from PIL import Image

dinos_dir = Path(__file__).parent

images = [f for f in dinos_dir.iterdir()
          if f.suffix.lower() in ('.jpg', '.jpeg', '.png')
          and not f.stem.endswith('_nobg')]

print(f"Processing {len(images)} images...")

for img_path in sorted(images):
    out_path = dinos_dir / f"{img_path.stem}_nobg.png"
    if out_path.exists():
        print(f"  skip {img_path.name} (already done)")
        continue
    print(f"  removing bg: {img_path.name} ...", end=" ", flush=True)
    with open(img_path, "rb") as f:
        data = f.read()
    result = remove(data)
    with open(out_path, "wb") as f:
        f.write(result)
    size_kb = out_path.stat().st_size // 1024
    print(f"done -> {out_path.name} ({size_kb}KB)")

print("All done!")
