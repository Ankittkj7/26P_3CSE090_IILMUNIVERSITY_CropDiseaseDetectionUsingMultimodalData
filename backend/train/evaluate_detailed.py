import torch
import pandas as pd
from sklearn.metrics import classification_report, confusion_matrix

from backend.app.ml.config import DEVICE
from backend.app.ml.dataset import create_dataloaders
from backend.app.ml.model import create_model


MODEL_PATH = r"D:\AgroFusionAI_Data\models\agrofusionai_baseline_best.pth"
METADATA_PATH = r"D:\AgroFusionAI_Data\processed\plantvillage_metadata.csv"


def main():
    _, _, test_loader = create_dataloaders(
        batch_size=16,
        num_workers=0
    )

    model, _ = create_model()

    checkpoint = torch.load(
        MODEL_PATH,
        map_location=DEVICE
    )

    model.load_state_dict(
        checkpoint["model_state_dict"]
    )

    model.eval()

    predictions = []
    labels = []

    with torch.no_grad():
        for images, batch_labels in test_loader:
            images = images.to(
                DEVICE,
                non_blocking=True
            )

            outputs = model(images)

            batch_predictions = outputs.argmax(
                dim=1
            )

            predictions.extend(
                batch_predictions.cpu().numpy()
            )

            labels.extend(
                batch_labels.numpy()
            )

    metadata = pd.read_csv(METADATA_PATH)

    class_names = (
        metadata[["label", "class_name"]]
        .drop_duplicates()
        .sort_values("label")
        ["class_name"]
        .tolist()
    )

    report = classification_report(
        labels,
        predictions,
        target_names=class_names,
        digits=4
    )

    print()
    print("AgroFusionAI Detailed Baseline Evaluation")
    print("=========================================")
    print()
    print(report)

    matrix = confusion_matrix(
        labels,
        predictions
    )

    output_path = (
        r"D:\AgroFusionAI_Data\outputs"
        r"\baseline_confusion_matrix.csv"
    )

    pd.DataFrame(
        matrix,
        index=class_names,
        columns=class_names
    ).to_csv(output_path)

    print()
    print(f"Confusion matrix saved: {output_path}")


if __name__ == "__main__":
    main()
