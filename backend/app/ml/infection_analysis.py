import cv2
import numpy as np
from PIL import Image


def analyze_suspicious_regions(
    heatmap,
    leaf_mask,
    threshold=0.60,
    min_area_ratio=0.002,
    max_regions=5,
):
    """
    Extract candidate high-attention regions from a Grad-CAM heatmap.

    These regions represent model attention, NOT confirmed infection masks.

    Args:
        heatmap: 2D NumPy Grad-CAM heatmap.
        leaf_mask: PIL image or NumPy array representing the isolated leaf.
        threshold: Minimum normalized attention threshold.
        min_area_ratio: Minimum region area relative to leaf area.
        max_regions: Maximum number of regions returned.

    Returns:
        Dictionary containing normalized UV coordinates,
        attention scores and estimated attention coverage.
    """

    heatmap = np.asarray(heatmap, dtype=np.float32)

    if heatmap.ndim != 2:
        raise ValueError("Grad-CAM heatmap must be a 2D array.")

    if isinstance(leaf_mask, Image.Image):
        leaf_mask = np.asarray(leaf_mask.convert("L"))

    leaf_mask = np.asarray(leaf_mask)

    if leaf_mask.ndim == 3:
        leaf_mask = cv2.cvtColor(
            leaf_mask.astype(np.uint8),
            cv2.COLOR_RGB2GRAY,
        )

    if heatmap.size == 0 or leaf_mask.size == 0:
        raise ValueError("Heatmap and leaf mask cannot be empty.")

    height, width = leaf_mask.shape[:2]

    # Resize the heatmap to match the isolated leaf mask.
    heatmap = cv2.resize(
        heatmap,
        (width, height),
        interpolation=cv2.INTER_LINEAR,
    )

    # Normalize heatmap to the range 0-1.
    heatmap = np.nan_to_num(
        heatmap,
        nan=0.0,
        posinf=0.0,
        neginf=0.0,
    )

    heatmap = np.maximum(heatmap, 0.0)

    maximum = float(heatmap.max())

    if maximum <= 1e-8:
        return {
            "status": "no_attention_detected",
            "regions": [],
            "estimated_attention_area_percent": 0.0,
            "disclaimer": (
                "No usable Grad-CAM attention was detected."
            ),
        }

    heatmap = heatmap / maximum

    # Convert the isolated leaf image into a binary mask.
    leaf_binary = (
        leaf_mask > 20
    ).astype(np.uint8)

    leaf_pixels = int(np.count_nonzero(leaf_binary))

    if leaf_pixels == 0:
        raise ValueError("The supplied leaf mask is empty.")

    # Ignore attention outside the isolated leaf.
    leaf_attention = heatmap * leaf_binary

    # Use the greater of the fixed and adaptive thresholds.
    attention_values = heatmap[leaf_binary > 0]

    adaptive_threshold = float(
        np.percentile(attention_values, 80)
    )

    effective_threshold = max(
        float(threshold),
        adaptive_threshold,
    )

    candidate_mask = (
        (leaf_attention >= effective_threshold)
        & (leaf_binary > 0)
    ).astype(np.uint8)

    # Clean small isolated noise.
    kernel = cv2.getStructuringElement(
        cv2.MORPH_ELLIPSE,
        (5, 5),
    )

    candidate_mask = cv2.morphologyEx(
        candidate_mask,
        cv2.MORPH_OPEN,
        kernel,
    )

    candidate_mask = cv2.morphologyEx(
        candidate_mask,
        cv2.MORPH_CLOSE,
        kernel,
    )

    # Detect connected high-attention regions.
    count, labels, stats, centroids = (
        cv2.connectedComponentsWithStats(
            candidate_mask,
            connectivity=8,
        )
    )

    minimum_pixels = max(
        8,
        int(leaf_pixels * min_area_ratio),
    )

    detected_regions = []

    for component_id in range(1, count):

        x = int(stats[component_id, cv2.CC_STAT_LEFT])
        y = int(stats[component_id, cv2.CC_STAT_TOP])

        region_width = int(
            stats[component_id, cv2.CC_STAT_WIDTH]
        )

        region_height = int(
            stats[component_id, cv2.CC_STAT_HEIGHT]
        )

        area_pixels = int(
            stats[component_id, cv2.CC_STAT_AREA]
        )

        if area_pixels < minimum_pixels:
            continue

        component_pixels = (
            labels == component_id
        )

        scores = heatmap[component_pixels]

        center_x, center_y = centroids[component_id]

        # Convert image coordinates into texture UV coordinates.
        u = float(
            np.clip(center_x / max(width - 1, 1), 0.0, 1.0)
        )

        v = float(
            np.clip(1.0 - center_y / max(height - 1, 1), 0.0, 1.0)
        )

        detected_regions.append({
            "label": (
                f"High-attention area {len(detected_regions) + 1}"
            ),
            "center": {
                "x": round(float(center_x), 2),
                "y": round(float(center_y), 2),
            },
            "uv": {
                "u": round(u, 5),
                "v": round(v, 5),
            },
            "bounding_box": {
                "x": x,
                "y": y,
                "width": region_width,
                "height": region_height,
            },
            "area_pixels": area_pixels,
            "leaf_area_percent": round(
                area_pixels / leaf_pixels * 100,
                2,
            ),
            "mean_attention": round(
                float(np.mean(scores)),
                4,
            ),
            "maximum_attention": round(
                float(np.max(scores)),
                4,
            ),
        })

    # Show the strongest regions first.
    detected_regions.sort(
        key=lambda region: (
            region["mean_attention"] * region["area_pixels"]
        ),
        reverse=True,
    )

    detected_regions = detected_regions[:max_regions]

    # Coverage is attention coverage, not confirmed diseased tissue.
    attention_area_pixels = sum(
        region["area_pixels"]
        for region in detected_regions
    )

    attention_area_percent = (
        attention_area_pixels / leaf_pixels * 100
    )

    return {
        "status": (
            "regions_detected"
            if detected_regions
            else "no_regions_detected"
        ),
        "regions": detected_regions,
        "region_count": len(detected_regions),
        "estimated_attention_area_percent": round(
            attention_area_percent,
            2,
        ),
        "threshold_used": round(
            effective_threshold,
            4,
        ),
        "disclaimer": (
            "Highlighted areas represent Grad-CAM model attention. "
            "They are candidate regions for visual inspection, "
            "not confirmed infection boundaries or disease measurements."
        ),
    }
