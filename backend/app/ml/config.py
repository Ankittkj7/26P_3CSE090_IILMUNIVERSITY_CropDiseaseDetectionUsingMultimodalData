from pathlib import Path
import torch

NUM_CLASSES = 38
IMAGE_SIZE = 224
BATCH_SIZE = 16

NUM_EPOCHS = 1

LEARNING_RATE = 0.0001
WEIGHT_DECAY = 0.0001

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

DATA_DIR = Path(r"D:\AgroFusionAI_Data\processed")
MODEL_DIR = Path(r"D:\AgroFusionAI_Data\models")

MODEL_DIR.mkdir(
    parents=True,
    exist_ok=True
)
