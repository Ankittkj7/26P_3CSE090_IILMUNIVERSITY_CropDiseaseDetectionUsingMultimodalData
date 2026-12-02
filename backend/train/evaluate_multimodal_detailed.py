import torch
import pandas as pd

from sklearn.metrics import classification_report, confusion_matrix

from backend.app.ml.config import MODEL_DIR
from backend.app.ml.multimodal_dataset import create_multimodal_dataloaders
from backend.app.ml.multimodal_model import create_multimodal_model


def main():
    print("AgroFusionAI Detailed Multimodal Evaluation")
    print("===========================================")

    _, _, test_loader = create_multimodal_dataloaders(
        batch_size=16,
        num_workers=0
    )

    model, device = create_multimodal_model()

    checkpoint_path = (
        MODEL_DIR / "agrofusionai_multimodal_best.pth"
    )

    checkpoint = torch.load(
        checkpoint_path,
        map_location=device,
        weights_only=True
    )

    model.load_state_dict(
        checkpoint["model_state_dict"]
    )

    model.eval()

    all_predictions = []
    all_labels = []

    with torch.no_grad():
        for images, environments, labels in test_loader:
            images = images.to(
                device,
                non_blocking=True
            )

            environments = environments.to(
                device,
                non_blocking=True
            )

            outputs = model(
                images,
                environments
            )

            predictions = outputs.argmax(dim=1)

            all_predictions.extend(
                predictions.cpu().tolist()
            )

            all_labels.extend(
                labels.tolist()
            )

    test_data = pd.read_csv(
        r"D:\AgroFusionAI_Data\processed\multimodal_test.csv"
    )

    class_names = (
        test_data
        .sort_values("label")
        .drop_duplicates("label")
        .sort_values("label")["class_name"]
        .tolist()
    )

    print()

    print(
        classification_report(
            all_labels,
            all_predictions,
            labels=list(range(len(class_names))),
            target_names=class_names,
            digits=4,
            zero_division=0
        )
    )

    matrix = confusion_matrix(
        all_labels,
        all_predictions
    )

    output_path = (
        r"D:\AgroFusionAI_Data\outputs"
        r"\multimodal_confusion_matrix.csv"
    )

    pd.DataFrame(
        matrix,
        index=class_names,
        columns=class_names
    ).to_csv(output_path)

    print(
        f"Confusion matrix saved: {output_path}"
    )


if __name__ == "__main__":
    main()
