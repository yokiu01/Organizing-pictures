#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Face Recognition Sidecar for Photo Classifier
Uses DeepFace with ArcFace model for face detection and embedding
"""

import sys
import json
import base64
import os
import io
import numpy as np

# Fix Windows console encoding
if sys.platform == 'win32':
    sys.stdin = io.TextIOWrapper(sys.stdin.buffer, encoding='utf-8')
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# Suppress TensorFlow warnings
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'

from deepface import DeepFace

# Use ArcFace model (most accurate)
MODEL_NAME = "ArcFace"
DETECTOR_BACKEND = "retinaface"  # or "mtcnn", "opencv", "ssd"


def detect_faces(image_path: str) -> dict:
    """
    Detect all faces in an image and return their locations and embeddings.
    """
    try:
        # Extract faces with embeddings
        faces = DeepFace.represent(
            img_path=image_path,
            model_name=MODEL_NAME,
            detector_backend=DETECTOR_BACKEND,
            enforce_detection=False,
            align=True
        )

        result_faces = []
        for face in faces:
            # Get face region
            region = face.get("facial_area", {})
            embedding = face.get("embedding", [])

            # Convert embedding to base64 for efficient transport
            embedding_array = np.array(embedding, dtype=np.float32)
            embedding_b64 = base64.b64encode(embedding_array.tobytes()).decode('utf-8')

            result_faces.append({
                "location": {
                    "x": region.get("x", 0),
                    "y": region.get("y", 0),
                    "width": region.get("w", 0),
                    "height": region.get("h", 0)
                },
                "embedding": embedding_b64,
                "confidence": face.get("face_confidence", 1.0)
            })

        return {
            "success": True,
            "faces": result_faces,
            "count": len(result_faces)
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "faces": [],
            "count": 0
        }


def compare_embedding(
    face_embedding_b64: str,
    known_embeddings: list,
    threshold_auto: float = 0.68,      # > 0.68 cosine similarity = auto tag
    threshold_confirm: float = 0.55    # 0.55-0.68 = confirm needed
) -> dict:
    """
    Compare a face embedding against known people using cosine similarity.

    Cosine similarity thresholds:
    - > 0.68: Very similar -> Auto tag
    - 0.55-0.68: Somewhat similar -> User confirmation needed
    - < 0.55: Different person -> New face
    """
    try:
        # Decode the input embedding
        face_bytes = base64.b64decode(face_embedding_b64)
        face_embedding = np.frombuffer(face_bytes, dtype=np.float32)

        best_match = None
        best_similarity = 0.0

        for known in known_embeddings:
            known_bytes = base64.b64decode(known["embedding"])
            known_embedding = np.frombuffer(known_bytes, dtype=np.float32)

            # Calculate cosine similarity
            dot_product = np.dot(face_embedding, known_embedding)
            norm_a = np.linalg.norm(face_embedding)
            norm_b = np.linalg.norm(known_embedding)

            if norm_a > 0 and norm_b > 0:
                similarity = dot_product / (norm_a * norm_b)
            else:
                similarity = 0.0

            if similarity > best_similarity:
                best_similarity = similarity
                best_match = known

        # Convert to percentage
        similarity_percent = max(0, min(100, best_similarity * 100))

        if best_match is None or best_similarity < threshold_confirm:
            status = "new_face"
            person_id = None
        elif best_similarity >= threshold_auto:
            status = "auto_tag"
            person_id = best_match.get("person_id")
        else:
            status = "confirm_needed"
            person_id = best_match.get("person_id")

        return {
            "success": True,
            "status": status,
            "person_id": person_id,
            "similarity": similarity_percent,
            "raw_similarity": float(best_similarity)
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "status": "error"
        }


def verify_faces(image_path1: str, image_path2: str) -> dict:
    """
    Verify if two images contain the same person.
    """
    try:
        result = DeepFace.verify(
            img1_path=image_path1,
            img2_path=image_path2,
            model_name=MODEL_NAME,
            detector_backend=DETECTOR_BACKEND,
            enforce_detection=False
        )

        return {
            "success": True,
            "verified": result.get("verified", False),
            "distance": result.get("distance", 1.0),
            "threshold": result.get("threshold", 0.68),
            "similarity": (1 - result.get("distance", 1.0)) * 100
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "verified": False
        }


def main():
    """Main loop reading JSON commands from stdin."""
    # Print ready signal
    print(json.dumps({"status": "ready", "model": MODEL_NAME}), flush=True)

    for line in sys.stdin:
        try:
            line = line.strip()
            if not line:
                continue

            command = json.loads(line)
            action = command.get("action")

            if action == "detect_faces":
                result = detect_faces(command["image_path"])
            elif action == "compare_faces":
                result = compare_embedding(
                    command["embedding"],
                    command["known_embeddings"],
                    command.get("threshold_auto", 0.68),
                    command.get("threshold_confirm", 0.55)
                )
            elif action == "verify":
                result = verify_faces(
                    command["image_path1"],
                    command["image_path2"]
                )
            elif action == "ping":
                result = {"success": True, "status": "ready", "model": MODEL_NAME}
            elif action == "exit":
                break
            else:
                result = {"success": False, "error": f"Unknown action: {action}"}

            print(json.dumps(result), flush=True)
        except json.JSONDecodeError as e:
            print(json.dumps({"success": False, "error": f"Invalid JSON: {e}"}), flush=True)
        except Exception as e:
            print(json.dumps({"success": False, "error": str(e)}), flush=True)


if __name__ == "__main__":
    main()
