from pathlib import Path

import pandas as pd
import torch
from PIL import Image
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms


IMAGE_SIZE = 224
DATA_DIR = Path(r"D:\AgroFusionAI_Data\processed")

ENV_COLUMNS = [
    "temperature",
    "humidity",
    "rainfall",
    "wind_speed",
    "soil_ph",
    "soil_moisture",
    "nitrogen"
]


class MultimodalPlantVillageDataset(Dataset):
    def __init__(
        self,
        csv_file,
        training=False,
        env_mean=None,
        env_std=None
    ):
        self.data = pd.read_csv(csv_file)
        self.training = training

        if training:
            self.transform = transforms.Compose([
                transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
                transforms.RandomHorizontalFlip(),
                transforms.RandomRotation(15),
                transforms.ColorJitter(
                    brightness=0.2,
                    contrast=0.2,
                    saturation=0.2
                ),
                transforms.ToTensor(),
                transforms.Normalize(
                    mean=[0.485, 0.456, 0.406],
                    std=[0.229, 0.224, 0.225]
                )
            ])
        else:
            self.transform = transforms.Compose([
                transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
                transforms.ToTensor(),
                transforms.Normalize(
                    mean=[0.485, 0.456, 0.406],
                    std=[0.229, 0.224, 0.225]
                )
            ])

        if env_mean is None or env_std is None:
            raise ValueError(
                "env_mean and env_std must be provided."
            )

        self.env_mean = env_mean
        self.env_std = env_std

        self.data[ENV_COLUMNS] = (
            self.data[ENV_COLUMNS] - self.env_mean
        ) / (self.env_std + 1e-8)

    def __len__(self):
        return len(self.data)

    def __getitem__(self, index):
        row = self.data.iloc[index]

        image = Image.open(
            row["image_path"]
        ).convert("RGB")

        image = self.transform(image)

        environment = torch.tensor(
            row[ENV_COLUMNS].values.astype("float32"),
            dtype=torch.float32
        )

        label = torch.tensor(
            int(row["label"]),
            dtype=torch.long
        )

        return image, environment, label


def create_multimodal_dataloaders(
    batch_size=16,
    num_workers=0
):
    train_data = pd.read_csv(
        DATA_DIR / "multimodal_train.csv"
    )

    env_mean = train_data[ENV_COLUMNS].mean()
    env_std = train_data[ENV_COLUMNS].std()

    train_dataset = MultimodalPlantVillageDataset(
        DATA_DIR / "multimodal_train.csv",
        training=True,
        env_mean=env_mean,
        env_std=env_std
    )

    validation_dataset = MultimodalPlantVillageDataset(
        DATA_DIR / "multimodal_validation.csv",
        training=False,
        env_mean=env_mean,
        env_std=env_std
    )

    test_dataset = MultimodalPlantVillageDataset(
        DATA_DIR / "multimodal_test.csv",
        training=False,
        env_mean=env_mean,
        env_std=env_std
    )

    train_loader = DataLoader(
        train_dataset,
        batch_size=batch_size,
        shuffle=True,
        num_workers=num_workers,
        pin_memory=torch.cuda.is_available()
    )

    validation_loader = DataLoader(
        validation_dataset,
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        pin_memory=torch.cuda.is_available()
    )

    test_loader = DataLoader(
        test_dataset,
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        pin_memory=torch.cuda.is_available()
    )

    return (
        train_loader,
        validation_loader,
        test_loader
    )
