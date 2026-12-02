from io import BytesIO
from pathlib import Path

import numpy as np
import trimesh
from PIL import Image
from rembg import remove, new_session
from trimesh.visual.material import PBRMaterial
from trimesh.visual.texture import TextureVisuals


_SESSION = None


def get_rembg_session():
    global _SESSION

    if _SESSION is None:
        _SESSION = new_session("u2net")

    return _SESSION


def segment_leaf_image(image: Image.Image) -> Image.Image:
    """Remove the background once and return the full-size RGBA leaf image."""

    original = image.convert("RGB")

    if max(original.size) > 1800:
        original.thumbnail((1800, 1800), Image.Resampling.LANCZOS)

    image_buffer = BytesIO()
    original.save(image_buffer, format="PNG")

    segmented_bytes = remove(
        image_buffer.getvalue(),
        session=get_rembg_session(),
    )

    leaf_image = Image.open(
        BytesIO(segmented_bytes)
    ).convert("RGBA")

    if leaf_image.getchannel("A").getbbox() is None:
        raise ValueError(
            "No leaf could be isolated from the uploaded image."
        )

    return leaf_image


def reconstruct_leaf_glb(
    image: Image.Image,
    output_path: str | Path,
    texture_size: int = 768,
    segmented_image: Image.Image | None = None,
) -> dict:
    """
    Reconstruct an approximate textured 3D leaf from an uploaded image.

    The original image supplies the leaf texture and silhouette.
    The resulting geometry is an approximation, not a genuine 3D scan.
    """

    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    # 1. Prepare the uploaded image.
    original = image.convert("RGB")

    if max(original.size) > 1800:
        original.thumbnail((1800, 1800), Image.Resampling.LANCZOS)

    # Reuse segmentation when it has already been performed.
    if segmented_image is None:
        segmented_image = segment_leaf_image(original)

    leaf_image = segmented_image.convert("RGBA")

    alpha = leaf_image.getchannel("A")
    bbox = alpha.getbbox()

    if bbox is None:
        raise ValueError(
            "No leaf could be isolated from the uploaded image."
        )

    # Crop around the actual isolated leaf.
    leaf_image = leaf_image.crop(bbox)

    alpha = leaf_image.getchannel("A")
    mask = np.asarray(alpha, dtype=np.uint8)

    height, width = mask.shape

    if width < 20 or height < 20:
        raise ValueError(
            "The detected leaf area is too small for 3D reconstruction."
        )

    # Save the segmented texture for later frontend use.
    texture_path = output_path.with_name(
        output_path.stem + "_texture.png"
    )

    texture = leaf_image.copy()
    texture.thumbnail(
        (texture_size, texture_size),
        Image.Resampling.LANCZOS,
    )
    texture.save(texture_path, format="PNG")

    # 3. Create a grid following the uploaded leaf silhouette.
    grid_cols = min(180, max(24, width // 3))
    grid_rows = min(180, max(24, height // 3))

    xs = np.linspace(
        0, width - 1, grid_cols
    ).astype(int)

    ys = np.linspace(
        0, height - 1, grid_rows
    ).astype(int)

    sampled_mask = mask[np.ix_(ys, xs)] > 20

    index_map = np.full(
        (grid_rows, grid_cols),
        -1,
        dtype=np.int32,
    )

    front_vertices = []
    uv_coordinates = []

    # Fit the leaf into a consistent 3D viewing area.
    scale = 3.6 / max(width, height)

    world_width = width * scale
    world_height = height * scale

    thickness = 0.055
    curvature = 0.16

    # 4. Build the curved front surface.
    for row in range(grid_rows):
        for col in range(grid_cols):

            if not sampled_mask[row, col]:
                continue

            px = xs[col]
            py = ys[row]

            x = (px / max(width - 1, 1) - 0.5) * world_width
            y = (0.5 - py / max(height - 1, 1)) * world_height

            normalized_x = x / max(world_width / 2, 0.001)
            normalized_y = y / max(world_height, 0.001)

            z = (
                curvature * (1 - normalized_x ** 2)
                + 0.025 * np.sin(normalized_y * np.pi * 2)
            )

            index_map[row, col] = len(front_vertices)

            front_vertices.append([x, y, z])

            # UV coordinates map the original uploaded texture.
            uv_coordinates.append([
                px / max(width - 1, 1),
                1 - py / max(height - 1, 1),
            ])

    if len(front_vertices) < 100:
        raise ValueError(
            "Not enough leaf pixels were detected to build a 3D model."
        )

    front_vertices = np.asarray(
        front_vertices,
        dtype=np.float32,
    )

    uv_coordinates = np.asarray(
        uv_coordinates,
        dtype=np.float32,
    )

    # 5. Build triangles only where all four grid corners
    # belong to the isolated leaf.
    front_faces = []

    for row in range(grid_rows - 1):
        for col in range(grid_cols - 1):

            tl = index_map[row, col]
            tr = index_map[row, col + 1]
            bl = index_map[row + 1, col]
            br = index_map[row + 1, col + 1]

            if min(tl, tr, bl, br) < 0:
                continue

            # Counter-clockwise front-facing triangles.
            front_faces.append([tl, bl, tr])
            front_faces.append([tr, bl, br])

    if not front_faces:
        raise ValueError(
            "Could not generate a usable surface from the leaf silhouette."
        )

    front_faces = np.asarray(
        front_faces,
        dtype=np.int32,
    )

    vertex_count = len(front_vertices)

    # 6. Add a back surface to provide approximate thickness.
    back_vertices = front_vertices.copy()
    back_vertices[:, 2] -= thickness

    vertices = np.vstack([
        front_vertices,
        back_vertices,
    ])

    uv = np.vstack([
        uv_coordinates,
        uv_coordinates,
    ])

    back_faces = front_faces[:, ::-1] + vertex_count

    # 7. Close the outer boundary with side faces.
    edges = np.vstack([
        front_faces[:, [0, 1]],
        front_faces[:, [1, 2]],
        front_faces[:, [2, 0]],
    ])

    sorted_edges = np.sort(edges, axis=1)

    unique_edges, counts = np.unique(
        sorted_edges,
        axis=0,
        return_counts=True,
    )

    boundary_edges = unique_edges[counts == 1]

    side_faces = []

    for a, b in boundary_edges:
        back_a = a + vertex_count
        back_b = b + vertex_count

        side_faces.append([a, b, back_b])
        side_faces.append([a, back_b, back_a])

    if side_faces:
        side_faces = np.asarray(
            side_faces,
            dtype=np.int32,
        )

        faces = np.vstack([
            front_faces,
            back_faces,
            side_faces,
        ])
    else:
        faces = np.vstack([
            front_faces,
            back_faces,
        ])

    # 8. Apply the actual uploaded leaf texture.
    material = PBRMaterial(
        name="UploadedLeafTexture",
        baseColorTexture=texture,
        metallicFactor=0.0,
        roughnessFactor=0.85,
        doubleSided=True,
    )

    mesh = trimesh.Trimesh(
        vertices=vertices,
        faces=faces,
        process=False,
    )

    mesh.visual = TextureVisuals(
        uv=uv,
        image=texture,
        material=material,
    )

    mesh.remove_unreferenced_vertices()

    # 9. Export the model as GLB.
    scene = trimesh.Scene()
    scene.add_geometry(mesh, node_name="UploadedLeaf")

    scene.export(
        str(output_path),
        file_type="glb",
    )

    return {
        "glb_path": str(output_path),
        "texture_path": str(texture_path),
        "vertex_count": len(mesh.vertices),
        "face_count": len(mesh.faces),
        "width": width,
        "height": height,
        "format": "glb",
        "texture_source": "uploaded_leaf_image",
        "geometry_type": "silhouette_based_approximation",
    }

