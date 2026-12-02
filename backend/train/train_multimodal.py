import torch
import torch.nn as nn
from sklearn.metrics import accuracy_score, f1_score

from backend.app.ml.config import (
    BATCH_SIZE,
    NUM_EPOCHS,
    LEARNING_RATE,
    WEIGHT_DECAY,
    MODEL_DIR
)
from backend.app.ml.multimodal_dataset import create_multimodal_dataloaders
from backend.app.ml.multimodal_model import create_multimodal_model


def evaluate(model, loader, device, criterion):
    model.eval()

    total_loss = 0.0
    all_predictions = []
    all_labels = []

    with torch.no_grad():
        for images, environments, labels in loader:
            images = images.to(device, non_blocking=True)
            environments = environments.to(device, non_blocking=True)
            labels = labels.to(device, non_blocking=True)

            outputs = model(images, environments)
            loss = criterion(outputs, labels)

            total_loss += loss.item() * labels.size(0)

            predictions = outputs.argmax(dim=1)

            all_predictions.extend(
                predictions.cpu().tolist()
            )
            all_labels.extend(
                labels.cpu().tolist()
            )

    average_loss = total_loss / len(loader.dataset)

    accuracy = accuracy_score(
        all_labels,
        all_predictions
    )

    macro_f1 = f1_score(
        all_labels,
        all_predictions,
        average="macro"
    )

    return average_loss, accuracy, macro_f1


def main():
    print("Starting AgroFusionAI multimodal training")

    train_loader, validation_loader, test_loader = (
        create_multimodal_dataloaders(
            batch_size=BATCH_SIZE,
            num_workers=0
        )
    )

    model, device = create_multimodal_model()

    print(f"Device: {device}")

    if torch.cuda.is_available():
        print(
            f"GPU: {torch.cuda.get_device_name(0)}"
        )

    criterion = nn.CrossEntropyLoss()

    optimizer = torch.optim.AdamW(
        model.parameters(),
        lr=LEARNING_RATE,
        weight_decay=WEIGHT_DECAY
    )

    best_val_accuracy = 0.0

    checkpoint_path = (
        MODEL_DIR / "agrofusionai_multimodal_best.pth"
    )

    for epoch in range(NUM_EPOCHS):
        model.train()

        running_loss = 0.0

        for batch_index, (
            images,
            environments,
            labels
        ) in enumerate(train_loader, start=1):

            images = images.to(
                device,
                non_blocking=True
            )

            environments = environments.to(
                device,
                non_blocking=True
            )

            labels = labels.to(
                device,
                non_blocking=True
            )

            optimizer.zero_grad(
                set_to_none=True
            )

            outputs = model(
                images,
                environments
            )

            loss = criterion(
                outputs,
                labels
            )

            loss.backward()
            optimizer.step()

            running_loss += (
                loss.item() * labels.size(0)
            )

            if batch_index % 100 == 0:
                print(
                    f"Epoch {epoch + 1}/{NUM_EPOCHS} "
                    f"Batch {batch_index}/{len(train_loader)} "
                    f"Loss: {loss.item():.4f}"
                )

        train_loss = (
            running_loss / len(train_loader.dataset)
        )

        val_loss, val_accuracy, val_f1 = evaluate(
            model,
            validation_loader,
            device,
            criterion
        )

        print()
        print(f"Epoch {epoch + 1}/{NUM_EPOCHS}")
        print(f"Train Loss: {train_loss:.4f}")
        print(f"Val Loss: {val_loss:.4f}")
        print(f"Val Accuracy: {val_accuracy:.4f}")
        print(f"Val Macro F1: {val_f1:.4f}")

        if val_accuracy > best_val_accuracy:
            best_val_accuracy = val_accuracy

            torch.save(
                {
                    "model_state_dict": model.state_dict(),
                    "val_accuracy": val_accuracy,
                    "val_macro_f1": val_f1,
                    "epoch": epoch + 1
                },
                checkpoint_path
            )

            print(
                f"Best multimodal model saved: "
                f"{checkpoint_path}"
            )

    print()
    print("Training complete.")

    checkpoint = torch.load(
        checkpoint_path,
        map_location=device,
        weights_only=True
    )

    model.load_state_dict(
        checkpoint["model_state_dict"]
    )

    test_loss, test_accuracy, test_f1 = evaluate(
        model,
        test_loader,
        device,
        criterion
    )

    print()
    print("AgroFusionAI Multimodal Test Results")
    print("------------------------------------")
    print(f"Test images: {len(test_loader.dataset)}")
    print(f"Test Loss: {test_loss:.4f}")
    print(f"Test Accuracy: {test_accuracy:.4%}")
    print(f"Test Macro F1: {test_f1:.4%}")


if __name__ == "__main__":
    main()
