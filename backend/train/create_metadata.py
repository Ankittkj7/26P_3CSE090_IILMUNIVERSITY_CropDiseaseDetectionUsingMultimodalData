from pathlib import Path
import csv

DATASET_DIR = Path(r"D:\AgroFusionAI_Data\dataset\raw\color")
OUTPUT_FILE = Path(r"D:\AgroFusionAI_Data\processed\plantvillage_metadata.csv")

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}

classes = sorted(
    folder.name
    for folder in DATASET_DIR.iterdir()
    if folder.is_dir()
)

class_to_index = {
    class_name: index
    for index, class_name in enumerate(classes)
}

OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)

rows = []

for class_name in classes:
    class_dir = DATASET_DIR / class_name

    parts = class_name.split("___", 1)

    crop = parts[0]
    disease = parts[1] if len(parts) > 1 else "Unknown"

    for image_path in class_dir.iterdir():
        if image_path.is_file() and image_path.suffix.lower() in IMAGE_EXTENSIONS:
            rows.append(
                {
                    "image_path": str(image_path),
                    "label": class_to_index[class_name],
                    "crop": crop,
                    "disease": disease,
                    "class_name": class_name,
                }
            )

with OUTPUT_FILE.open(
    "w",
    newline="",
    encoding="utf-8"
) as file:
    writer = csv.DictWriter(
        file,
        fieldnames=[
            "image_path",
            "label",
            "crop",
            "disease",
            "class_name",
        ],
    )

    writer.writeheader()
    writer.writerows(rows)

print(f"Classes: {len(classes)}")
print(f"Images: {len(rows)}")
print(f"Metadata: {OUTPUT_FILE}")
