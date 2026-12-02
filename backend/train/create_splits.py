from pathlib import Path
import pandas as pd
from sklearn.model_selection import train_test_split

INPUT_FILE = Path(r"D:\AgroFusionAI_Data\processed\plantvillage_metadata.csv")
OUTPUT_DIR = Path(r"D:\AgroFusionAI_Data\processed")

RANDOM_STATE = 42

df = pd.read_csv(INPUT_FILE)

train_df, temp_df = train_test_split(
    df,
    test_size=0.30,
    stratify=df["label"],
    random_state=RANDOM_STATE
)

val_df, test_df = train_test_split(
    temp_df,
    test_size=0.50,
    stratify=temp_df["label"],
    random_state=RANDOM_STATE
)

train_df.to_csv(OUTPUT_DIR / "train.csv", index=False)
val_df.to_csv(OUTPUT_DIR / "validation.csv", index=False)
test_df.to_csv(OUTPUT_DIR / "test.csv", index=False)

print(f"Total: {len(df)}")
print(f"Training: {len(train_df)}")
print(f"Validation: {len(val_df)}")
print(f"Testing: {len(test_df)}")

print("\nClass counts:")
print(train_df["label"].value_counts().sort_index())
