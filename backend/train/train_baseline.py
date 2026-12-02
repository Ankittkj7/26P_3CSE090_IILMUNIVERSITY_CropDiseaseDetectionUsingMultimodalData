from pathlib import Path

import torch
import torch.nn as nn
from sklearn.metrics import accuracy_score, f1_score
from torch.amp import autocast, GradScaler

from backend.app.ml.config import (
    NUM_CLASSES,
    BATCH_SIZE,
    NUM_EPOCHS,
    LEARNING_RATE,
    WEIGHT_DECAY,
    DEVICE,
    DATA_DIR,
    MODEL_DIR,
)
from backend.app.ml.dataset import create_dataloaders
from backend.app.ml.model import create_model


def calculate_class_weights(dataset):
    labels = torch.tensor(
        dataset.data["label"].values,
        dtype=torch.long
    )

    counts = torch.bincount(
        labels,
        minlength=NUM_CLASSES
    ).float()

    weights = counts.sum() / (
        NUM_CLASSES * counts
    )

    return weights


def evaluate(model, loader, criterion):
    model.eval()

    total_loss = 0.0
    all_predictions = []
    all_labels = []

    with torch.no_grad():
        for images, labels in loader:
            images = images.to(DEVICE, non_blocking=True)
            labels = labels.to(DEVICE, non_blocking=True)

            with autocast(
                device_type="cuda",
                enabled=DEVICE.type == "cuda"
            ):
                outputs = model(images)
                loss = criterion(outputs, labels)

            total_loss += loss.item()

            predictions = outputs.argmax(dim=1)

            all_predictions.extend(
                predictions.cpu().numpy()
            )

            all_labels.extend(
                labels.cpu().numpy()
            )

    accuracy = accuracy_score(
        all_labels,
        all_predictions
    )

    macro_f1 = f1_score(
        all_labels,
        all_predictions,
        average="macro"
    )

    average_loss = total_loss / len(loader)

    return average_loss, accuracy, macro_f1


def main():
    print("Starting AgroFusionAI baseline training")

    train_loader, validation_loader, _ = create_dataloaders(
        batch_size=BATCH_SIZE,
        num_workers=0
    )

    model, _ = create_model()

    class_weights = calculate_class_weights(
        train_loader.dataset
    ).to(DEVICE)

    criterion = nn.CrossEntropyLoss(
        weight=class_weights
    )

    optimizer = torch.optim.AdamW(
        model.parameters(),
        lr=LEARNING_RATE,
        weight_decay=WEIGHT_DECAY
    )

    scaler = GradScaler(
        "cuda",
        enabled=DEVICE.type == "cuda"
    )

    best_f1 = 0.0

    MODEL_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    checkpoint_path = (
        MODEL_DIR / "agrofusionai_baseline_best.pth"
    )

    for epoch in range(NUM_EPOCHS):
        model.train()

        running_loss = 0.0

        for batch_index, (images, labels) in enumerate(
            train_loader,
            start=1
        ):
            images = images.to(
                DEVICE,
                non_blocking=True
            )

            labels = labels.to(
                DEVICE,
                non_blocking=True
            )

            optimizer.zero_grad(
                set_to_none=True
            )

            with autocast(
                device_type="cuda",
                enabled=DEVICE.type == "cuda"
            ):
                outputs = model(images)
                loss = criterion(
                    outputs,
                    labels
                )

            scaler.scale(loss).backward()

            scaler.step(optimizer)
            scaler.update()

            running_loss += loss.item()

            if batch_index % 100 == 0:
                print(
                    f"Epoch {epoch + 1}/{NUM_EPOCHS} "
                    f"Batch {batch_index}/{len(train_loader)} "
                    f"Loss: {loss.item():.4f}"
                )

        train_loss = (
            running_loss / len(train_loader)
        )

        val_loss, val_accuracy, val_f1 = evaluate(
            model,
            validation_loader,
            criterion
        )

        print()
        print(
            f"Epoch {epoch + 1}/{NUM_EPOCHS}"
        )
        print(
            f"Train Loss: {train_loss:.4f}"
        )
        print(
            f"Val Loss: {val_loss:.4f}"
        )
        print(
            f"Val Accuracy: {val_accuracy:.4f}"
        )
        print(
            f"Val Macro F1: {val_f1:.4f}"
        )
        print()

        if val_f1 > best_f1:
            best_f1 = val_f1

            torch.save(
                {
                    "model_state_dict": model.state_dict(),
                    "num_classes": NUM_CLASSES,
                    "best_val_f1": best_f1,
                },
                checkpoint_path
            )

            print(
                f"Best model saved: {checkpoint_path}"
            )


if __name__ == "__main__":
    main()
