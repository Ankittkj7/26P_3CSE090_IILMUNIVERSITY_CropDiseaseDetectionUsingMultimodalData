import torch
from sklearn.metrics import accuracy_score, f1_score

from backend.app.ml.config import DEVICE, NUM_CLASSES
from backend.app.ml.dataset import create_dataloaders
from backend.app.ml.model import create_model


MODEL_PATH = r"D:\AgroFusionAI_Data\models\agrofusionai_baseline_best.pth"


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

    accuracy = accuracy_score(
        labels,
        predictions
    )

    macro_f1 = f1_score(
        labels,
        predictions,
        average="macro"
    )

    print()
    print("AgroFusionAI Baseline Test Results")
    print("-----------------------------------")
    print(f"Test images: {len(labels)}")
    print(f"Test accuracy: {accuracy:.4f}")
    print(f"Test Macro F1: {macro_f1:.4f}")
    print(f"Test accuracy: {accuracy * 100:.2f}%")
    print(f"Test Macro F1: {macro_f1 * 100:.2f}%")


if __name__ == "__main__":
    main()
