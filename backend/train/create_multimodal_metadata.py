import pandas as pd
import numpy as np
from pathlib import Path

BASE = Path(r"D:\AgroFusionAI_Data\processed")


CLASS_ENV = {
    "Apple___Apple_scab": [18, 80, 120, 12, 6.5, 68, 90],
    "Apple___Black_rot": [24, 75, 90, 10, 6.4, 62, 85],
    "Apple___Cedar_apple_rust": [20, 82, 130, 11, 6.5, 70, 88],
    "Apple___healthy": [22, 60, 60, 8, 6.5, 55, 80],

    "Blueberry___healthy": [20, 65, 70, 8, 5.5, 55, 60],

    "Cherry_(including_sour)___healthy": [21, 60, 65, 9, 6.2, 58, 75],
    "Cherry_(including_sour)___Powdery_mildew": [24, 78, 85, 7, 6.3, 70, 80],

    "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot": [27, 82, 110, 12, 6.4, 72, 95],
    "Corn_(maize)___Common_rust_": [23, 80, 100, 10, 6.3, 68, 92],
    "Corn_(maize)___healthy": [25, 65, 70, 11, 6.5, 58, 100],
    "Corn_(maize)___Northern_Leaf_Blight": [25, 85, 120, 11, 6.4, 75, 95],

    "Grape___Black_rot": [26, 78, 90, 9, 6.5, 65, 85],
    "Grape___Esca_(Black_Measles)": [25, 72, 70, 8, 6.5, 60, 80],
    "Grape___healthy": [24, 60, 55, 9, 6.5, 52, 80],
    "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)": [25, 80, 100, 8, 6.4, 70, 85],

    "Orange___Haunglongbing_(Citrus_greening)": [27, 75, 90, 10, 6.2, 68, 95],

    "Peach___Bacterial_spot": [25, 78, 95, 9, 6.4, 68, 88],
    "Peach___healthy": [23, 60, 60, 8, 6.4, 55, 80],

    "Pepper,_bell___Bacterial_spot": [26, 80, 100, 7, 6.3, 70, 75],
    "Pepper,_bell___healthy": [24, 60, 55, 7, 6.4, 55, 75],

    "Potato___Early_blight": [24, 70, 80, 9, 6.0, 65, 80],
    "Potato___healthy": [20, 60, 55, 8, 5.8, 52, 75],
    "Potato___Late_blight": [18, 85, 130, 7, 5.8, 78, 80],

    "Raspberry___healthy": [19, 65, 70, 7, 5.8, 58, 65],

    "Soybean___healthy": [25, 65, 70, 10, 6.5, 58, 95],

    "Squash___Powdery_mildew": [26, 75, 80, 8, 6.4, 65, 80],

    "Strawberry___healthy": [20, 65, 60, 7, 6.0, 58, 70],
    "Strawberry___Leaf_scorch": [25, 72, 75, 8, 6.1, 65, 72],

    "Tomato___Bacterial_spot": [26, 80, 95, 8, 6.2, 70, 85],
    "Tomato___Early_blight": [25, 72, 85, 8, 6.3, 65, 90],
    "Tomato___healthy": [24, 60, 55, 7, 6.4, 55, 85],
    "Tomato___Late_blight": [19, 88, 130, 7, 6.2, 80, 85],
    "Tomato___Leaf_Mold": [23, 85, 105, 6, 6.3, 75, 80],
    "Tomato___Septoria_leaf_spot": [24, 80, 100, 8, 6.3, 72, 85],
    "Tomato___Spider_mites Two-spotted_spider_mite": [30, 45, 35, 9, 6.4, 40, 75],
    "Tomato___Target_Spot": [27, 78, 95, 8, 6.3, 70, 88],
    "Tomato___Tomato_mosaic_virus": [25, 65, 60, 7, 6.4, 58, 85],
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": [29, 55, 45, 8, 6.4, 48, 80]
}


columns = [
    "temperature",
    "humidity",
    "rainfall",
    "wind_speed",
    "soil_ph",
    "soil_moisture",
    "nitrogen"
]


rng = np.random.default_rng(42)


for split in ["train", "validation", "test"]:

    df = pd.read_csv(
        BASE / f"{split}.csv"
    )

    values = df["class_name"].map(
        CLASS_ENV
    )

    if values.isna().any():

        missing = df.loc[
            values.isna(),
            "class_name"
        ].unique()

        raise ValueError(
            f"Missing environmental profile: {missing}"
        )


    env = pd.DataFrame(
        values.tolist(),
        columns=columns
    )


    noise = rng.normal(
        loc=0,
        scale=[
            5.0,
            12.0,
            35.0,
            4.0,
            0.4,
            12.0,
            20.0
        ],
        size=env.shape
    )


    env = env + noise


    env["temperature"] = env[
        "temperature"
    ].clip(5, 45)

    env["humidity"] = env[
        "humidity"
    ].clip(20, 100)

    env["rainfall"] = env[
        "rainfall"
    ].clip(0, 300)

    env["wind_speed"] = env[
        "wind_speed"
    ].clip(0, 30)

    env["soil_ph"] = env[
        "soil_ph"
    ].clip(4, 9)

    env["soil_moisture"] = env[
        "soil_moisture"
    ].clip(10, 100)

    env["nitrogen"] = env[
        "nitrogen"
    ].clip(10, 150)


    result = pd.concat(
        [
            df.reset_index(drop=True),
            env.reset_index(drop=True)
        ],
        axis=1
    )


    output = (
        BASE /
        f"multimodal_{split}.csv"
    )


    result.to_csv(
        output,
        index=False
    )


    print(
        f"{split}: "
        f"{len(result)} rows -> "
        f"{output}"
    )


print()
print(
    "Improved multimodal metadata "
    "created successfully."
)
