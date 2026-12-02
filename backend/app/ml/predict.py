from base64 import b64encode
from io import BytesIO
from urllib.parse import urlencode
from urllib.request import urlopen
import json

import numpy as np
import torch
from PIL import Image
from torchvision import transforms
from pytorch_grad_cam import GradCAM
from pytorch_grad_cam.utils.model_targets import ClassifierOutputTarget
from pytorch_grad_cam.utils.image import show_cam_on_image

from backend.app.ml.multimodal_model import create_multimodal_model
from backend.app.ml.config import MODEL_DIR


CLASS_NAMES = [
    "Apple___Apple_scab",
    "Apple___Black_rot",
    "Apple___Cedar_apple_rust",
    "Apple___healthy",
    "Blueberry___healthy",
    "Cherry_(including_sour)___Powdery_mildew",
    "Cherry_(including_sour)___healthy",
    "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot",
    "Corn_(maize)___Common_rust_",
    "Corn_(maize)___healthy",
    "Corn_(maize)___Northern_Leaf_Blight",
    "Grape___Black_rot",
    "Grape___Esca_(Black_Measles)",
    "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)",
    "Grape___healthy",
    "Orange___Haunglongbing_(Citrus_greening)",
    "Peach___Bacterial_spot",
    "Peach___healthy",
    "Pepper,_bell___Bacterial_spot",
    "Pepper,_bell___healthy",
    "Potato___Early_blight",
    "Potato___Late_blight",
    "Potato___healthy",
    "Raspberry___healthy",
    "Soybean___healthy",
    "Squash___Powdery_mildew",
    "Strawberry___Leaf_scorch",
    "Strawberry___healthy",
    "Tomato___Bacterial_spot",
    "Tomato___Early_blight",
    "Tomato___Late_blight",
    "Tomato___Leaf_Mold",
    "Tomato___Septoria_leaf_spot",
    "Tomato___Spider_mites Two-spotted_spider_mite",
    "Tomato___Target_Spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    "Tomato___Tomato_mosaic_virus",
    "Tomato___healthy"
]


ENV_MEAN = torch.tensor([
    24.849598892336502,
    70.53235767883474,
    80.21904829368715,
    8.602519122684214,
    6.309350522355197,
    62.55849099249182,
    84.53223493993008
], dtype=torch.float32)


ENV_STD = torch.tensor([
    3.458750549228744,
    11.5383498588399,
    28.027364123238055,
    2.3884230516348586,
    0.25377730704023926,
    10.499449529360751,
    11.611380257212694
], dtype=torch.float32)


transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])


model, device = create_multimodal_model()

checkpoint_path = MODEL_DIR / "agrofusionai_multimodal_best.pth"

checkpoint = torch.load(
    checkpoint_path,
    map_location=device,
    weights_only=True
)

model.load_state_dict(checkpoint["model_state_dict"])
model.to(device)
model.eval()


class GradCAMWrapper(torch.nn.Module):
    def __init__(self, original_model):
        super().__init__()
        self.original_model = original_model
        self.environment = None

    def forward(self, image):
        if self.environment is None:
            raise RuntimeError("Environment tensor was not provided.")

        return self.original_model(
            image,
            self.environment
        )


gradcam_model = GradCAMWrapper(model)
gradcam_model.to(device)
gradcam_model.eval()


def find_gradcam_target_layer(module):
    convolution_layers = []

    for layer in module.modules():
        if isinstance(layer, torch.nn.Conv2d):
            convolution_layers.append(layer)

    if not convolution_layers:
        raise RuntimeError(
            "No Conv2d layer was found in the image encoder."
        )

    return convolution_layers[-1]


target_layer = find_gradcam_target_layer(
    model.image_encoder
)

target_layers = [target_layer]


def get_automatic_environment():

    latitude = 28.4744
    longitude = 77.5040

    params = urlencode({
        "latitude": latitude,
        "longitude": longitude,
        "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m"
    })

    url = f"https://api.open-meteo.com/v1/forecast?{params}"

    with urlopen(url, timeout=10) as response:
        data = json.loads(
            response.read().decode("utf-8")
        )

    current = data["current"]

    temperature = float(
        current["temperature_2m"]
    )

    humidity = float(
        current["relative_humidity_2m"]
    )

    rainfall = float(
        current["precipitation"]
    )

    wind_speed = float(
        current["wind_speed_10m"]
    )

    soil_ph = 6.31
    soil_moisture = 62.56
    nitrogen = 84.53

    return [
        temperature,
        humidity,
        rainfall,
        wind_speed,
        soil_ph,
        soil_moisture,
        nitrogen
    ]


def normalize_environment(environment):

    environment_tensor = torch.tensor(
        environment,
        dtype=torch.float32
    )

    environment_tensor = (
        environment_tensor - ENV_MEAN
    ) / (ENV_STD + 1e-8)

    return environment_tensor.unsqueeze(0).to(device)


def generate_gradcam_outputs(
    image,
    environment,
    predicted_index
):
    resized_image = (
        image
        .convert("RGB")
        .resize((224, 224))
    )

    display_image = (
        np.array(resized_image)
        .astype(np.float32)
        / 255.0
    )

    image_tensor = transform(
        resized_image
    ).unsqueeze(0).to(device)

    environment_tensor = normalize_environment(
        environment
    )

    gradcam_model.environment = environment_tensor

    gradcam_model.zero_grad()
    model.zero_grad()

    targets = [
        ClassifierOutputTarget(predicted_index)
    ]

    with GradCAM(
        model=gradcam_model,
        target_layers=target_layers
    ) as cam:

        grayscale_cam = cam(
            input_tensor=image_tensor,
            targets=targets
        )[0]

    grayscale_cam = np.nan_to_num(
        grayscale_cam.astype(np.float32),
        nan=0.0,
        posinf=0.0,
        neginf=0.0
    )

    grayscale_cam = np.clip(
        grayscale_cam,
        0.0,
        1.0
    )

    visualization = show_cam_on_image(
        display_image,
        grayscale_cam,
        use_rgb=True
    )

    result_image = Image.fromarray(
        visualization
    )

    buffer = BytesIO()

    result_image.save(
        buffer,
        format="JPEG",
        quality=90
    )

    encoded = b64encode(
        buffer.getvalue()
    ).decode("utf-8")

    gradcam_url = (
        f"data:image/jpeg;base64,{encoded}"
    )

    return gradcam_url, grayscale_cam


def generate_gradcam(
    image,
    environment,
    predicted_index
):
    gradcam_url, _ = generate_gradcam_outputs(
        image,
        environment,
        predicted_index
    )

    return gradcam_url


def predict_disease(image, environment):

    image = image.convert("RGB")

    image_tensor = transform(
        image
    ).unsqueeze(0).to(device)

    environment_tensor = normalize_environment(
        environment
    )

    with torch.no_grad():

        outputs = model(
            image_tensor,
            environment_tensor
        )

        probabilities = torch.softmax(
            outputs,
            dim=1
        )

        confidence, prediction = torch.max(
            probabilities,
            dim=1
        )

    predicted_index = prediction.item()

    gradcam_url = None
    gradcam_heatmap = None

    try:

        gradcam_url, gradcam_heatmap = (
            generate_gradcam_outputs(
                image,
                environment,
                predicted_index
            )
        )

    except Exception as gradcam_error:

        print(
            f"Grad-CAM generation failed: {gradcam_error}"
        )

    return {
        "disease": CLASS_NAMES[predicted_index],
        "confidence": round(
            confidence.item() * 100,
            2
        ),
        "gradcam_url": gradcam_url,
        "gradcam_heatmap": gradcam_heatmap
    }
