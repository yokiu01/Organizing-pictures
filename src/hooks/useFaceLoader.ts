import { useState, useCallback, useEffect } from "react";
import type { Face, Person } from "../types";
import * as db from "../services/database";

export interface FaceWithPerson {
  face: Face;
  person: Person | null;
}

export function useFaceLoader(imageId: number) {
  const [faces, setFaces] = useState<FaceWithPerson[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadFaces = useCallback(async () => {
    setIsLoading(true);
    try {
      const facesFromDb = await db.getFacesByImageId(imageId);
      const facesWithPerson: FaceWithPerson[] = await Promise.all(
        facesFromDb.map(async (face) => {
          const result = await db.getFaceWithPerson(face.id);
          return {
            face,
            person: result?.person || null,
          };
        })
      );
      setFaces(facesWithPerson);
    } finally {
      setIsLoading(false);
    }
  }, [imageId]);

  useEffect(() => {
    loadFaces();
  }, [loadFaces]);

  return { faces, isLoading, refreshFaces: loadFaces };
}
