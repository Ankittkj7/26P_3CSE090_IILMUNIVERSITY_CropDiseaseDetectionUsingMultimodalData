import torch
import torch.nn as nn
from torchvision.models import efficientnet_b0, EfficientNet_B0_Weights

from backend.app.ml.config import NUM_CLASSES


class AgroFusionAIModel(nn.Module):
    def __init__(self, num_classes=NUM_CLASSES):
        super().__init__()

        weights = EfficientNet_B0_Weights.DEFAULT
        backbone = efficientnet_b0(weights=weights)

        self.image_encoder = backbone.features
        self.pool = nn.AdaptiveAvgPool2d(1)

        image_features = backbone.classifier[1].in_features

        self.environment_encoder = nn.Sequential(
            nn.Linear(7, 32),
            nn.ReLU(),
            nn.BatchNorm1d(32),

            nn.Linear(32, 64),
            nn.ReLU(),

            nn.Linear(64, 128),
            nn.ReLU()
        )

        self.fusion_classifier = nn.Sequential(
            nn.Linear(image_features + 128, 512),
            nn.ReLU(),
            nn.Dropout(0.4),

            nn.Linear(512, 256),
            nn.ReLU(),
            nn.Dropout(0.3),

            nn.Linear(256, num_classes)
        )

    def forward(self, image, environment):
        x = self.image_encoder(image)
        x = self.pool(x)
        x = torch.flatten(x, 1)

        env = self.environment_encoder(environment)

        fused = torch.cat([x, env], dim=1)

        return self.fusion_classifier(fused)


def create_multimodal_model(num_classes=NUM_CLASSES):
    device = torch.device(
        "cuda" if torch.cuda.is_available() else "cpu"
    )

    model = AgroFusionAIModel(num_classes).to(device)

    return model, device
