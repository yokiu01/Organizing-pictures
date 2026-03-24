import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import type {
  Person,
  Face,
  FaceDetectionResult,
  FaceCompareResult,
  FaceRecognitionStatus,
  KnownEmbedding,
} from "../types";
import * as db from "../services/database";

interface FaceState {
  people: Person[];
  pendingCount: number;
  faceRecognitionStatus: FaceRecognitionStatus | null;
  isProcessingFaces: boolean;
  faceProcessingProgress: { current: number; total: number };

  // Actions
  loadPeople: () => Promise<void>;
  checkFaceRecognition: () => Promise<void>;
  addPerson: (name: string, faceId?: number) => Promise<number>;
  updatePerson: (id: number, name: string) => Promise<void>;
  deletePerson: (id: number) => Promise<void>;
  detectFacesInImage: (imagePath: string, imageId: number) => Promise<Face[]>;
  processNewFaces: (faces: Face[]) => Promise<void>;
  confirmFace: (facePersonId: number) => Promise<void>;
  rejectFace: (facePersonId: number) => Promise<void>;
  loadPendingCount: () => Promise<void>;
  setProcessingProgress: (current: number, total: number) => void;
  setIsProcessing: (isProcessing: boolean) => void;
}

export const useFaceStore = create<FaceState>((set, get) => ({
  people: [],
  pendingCount: 0,
  faceRecognitionStatus: null,
  isProcessingFaces: false,
  faceProcessingProgress: { current: 0, total: 0 },

  loadPeople: async () => {
    const people = await db.getAllPeople();
    set({ people });
  },

  checkFaceRecognition: async () => {
    try {
      const status: FaceRecognitionStatus = await invoke("check_face_recognition");
      if (!status.available && !status.error) {
        status.error = "얼굴 인식 초기화 실패";
      }
      set({ faceRecognitionStatus: status });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      set({
        faceRecognitionStatus: {
          available: false,
          error: errorMessage || "Tauri 백엔드 통신 실패",
        },
      });
    }
  },

  addPerson: async (name: string, faceId?: number) => {
    let embedding: string | undefined;
    if (faceId) {
      const faces = await db.getFacesByImageId(faceId);
      const face = faces.find((f) => f.id === faceId);
      if (face) {
        embedding = face.embedding;
      }
    }

    const personId = await db.createPerson(name, embedding);
    await get().loadPeople();
    return personId;
  },

  updatePerson: async (id: number, name: string) => {
    await db.updatePerson(id, name);
    await get().loadPeople();
  },

  deletePerson: async (id: number) => {
    await db.deletePerson(id);
    await get().loadPeople();
  },

  detectFacesInImage: async (imagePath: string, imageId: number) => {
    try {
      const result: FaceDetectionResult = await invoke("detect_faces", {
        imagePath,
      });

      if (!result.success || result.count === 0) {
        return [];
      }

      const savedFaces: Face[] = [];

      for (const detected of result.faces) {
        const faceId = await db.insertFace({
          image_id: imageId,
          x: detected.location.x,
          y: detected.location.y,
          width: detected.location.width,
          height: detected.location.height,
          embedding: detected.embedding,
          confidence: detected.confidence,
        });

        savedFaces.push({
          id: faceId,
          image_id: imageId,
          x: detected.location.x,
          y: detected.location.y,
          width: detected.location.width,
          height: detected.location.height,
          embedding: detected.embedding,
          confidence: detected.confidence,
          created_at: new Date().toISOString(),
        });
      }

      return savedFaces;
    } catch {
      return [];
    }
  },

  processNewFaces: async (faces: Face[]) => {
    const knownEmbeddings = await db.getAllPersonEmbeddings();

    if (knownEmbeddings.length === 0) {
      return;
    }

    for (const face of faces) {
      try {
        const result: FaceCompareResult = await invoke("compare_face", {
          embedding: face.embedding,
          knownEmbeddings: knownEmbeddings as KnownEmbedding[],
        });

        if (!result.success) continue;

        if (result.status === "auto_tag" && result.person_id) {
          await db.linkFaceToPerson(face.id, result.person_id, result.similarity, "confirmed");
        } else if (result.status === "confirm_needed" && result.person_id) {
          await db.linkFaceToPerson(face.id, result.person_id, result.similarity, "pending");
        }
      } catch {
        // 얼굴 비교 실패 시 무시
      }
    }

    await get().loadPendingCount();
  },

  confirmFace: async (facePersonId: number) => {
    await db.confirmFacePerson(facePersonId);
    await get().loadPeople();
    await get().loadPendingCount();
  },

  rejectFace: async (facePersonId: number) => {
    await db.rejectFacePerson(facePersonId);
    await get().loadPendingCount();
  },

  loadPendingCount: async () => {
    const pending = await db.getPendingFaces();
    set({ pendingCount: pending.length });
  },

  setProcessingProgress: (current: number, total: number) => {
    set({ faceProcessingProgress: { current, total } });
  },

  setIsProcessing: (isProcessing: boolean) => {
    set({ isProcessingFaces: isProcessing });
  },
}));
