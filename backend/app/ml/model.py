import torch
import torch.nn as nn
from torchvision.models import efficientnet_b0, EfficientNet_B0_Weights

from backend.app.ml.config import NUM_CLASSES


class CropDiseaseModel(nn.Module):
    def __init__(self, num_classes=NUM_CLASSES):
        super().__init__()

        weights = EfficientNet_B0_Weights.DEFAULT

        self.model = efficientnet_b0(weights=weights)

        in_features = self.model.classifier[1].in_features

        self.model.classifier[1] = nn.Linear(
            in_features,
            num_classes
        )

    def forward(self, x):
        return self.model(x)


def get_device():
    return torch.device(
        "cuda" if torch.cuda.is_available() else "cpu"
    )


def create_model(num_classes=NUM_CLASSES):
    device = get_device()

    model = CropDiseaseModel(
        num_classes=num_classes
    )

    model = model.to(device)

    return model, device
