import type { Face, Person, FacePerson, ImageWithTags } from "../../types";
import { getDatabase } from "./connection";

// 얼굴 저장
export async function insertFace(face: {
  image_id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  embedding: string;
  confidence: number;
}): Promise<number> {
  const database = await getDatabase();
  const result = await database.execute(
    `INSERT INTO faces (image_id, x, y, width, height, embedding, confidence)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [face.image_id, face.x, face.y, face.width, face.height, face.embedding, face.confidence]
  );
  return result.lastInsertId ?? 0;
}

// 이미지의 얼굴 목록 조회
export async function getFacesByImageId(imageId: number): Promise<Face[]> {
  const database = await getDatabase();
  return database.select<Face[]>(
    `SELECT * FROM faces WHERE image_id = ?`,
    [imageId]
  );
}

// 인물 생성
export async function createPerson(name: string, referenceEmbedding?: string): Promise<number> {
  const database = await getDatabase();
  const result = await database.execute(
    `INSERT INTO people (name, reference_embedding) VALUES (?, ?)`,
    [name, referenceEmbedding ?? null]
  );
  return result.lastInsertId ?? 0;
}

// 모든 인물 조회
export async function getAllPeople(): Promise<Person[]> {
  const database = await getDatabase();
  return database.select<Person[]>(
    `SELECT * FROM people ORDER BY name`
  );
}

// 인물 정보 업데이트
export async function updatePerson(id: number, name: string): Promise<void> {
  const database = await getDatabase();
  await database.execute(
    `UPDATE people SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [name, id]
  );
}

// 인물 삭제
export async function deletePerson(id: number): Promise<void> {
  const database = await getDatabase();
  await database.execute(`DELETE FROM people WHERE id = ?`, [id]);
}

// 인물의 대표 임베딩 업데이트
export async function updatePersonEmbedding(id: number, embedding: string): Promise<void> {
  const database = await getDatabase();
  await database.execute(
    `UPDATE people SET reference_embedding = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [embedding, id]
  );
}

// 얼굴-인물 연결 생성
export async function linkFaceToPerson(
  faceId: number,
  personId: number,
  similarity: number,
  status: 'confirmed' | 'pending' = 'pending'
): Promise<number> {
  const database = await getDatabase();
  const result = await database.execute(
    `INSERT INTO face_people (face_id, person_id, similarity, status)
     VALUES (?, ?, ?, ?)`,
    [faceId, personId, similarity, status]
  );

  // photo_count 업데이트
  if (status === 'confirmed') {
    await database.execute(
      `UPDATE people SET photo_count = photo_count + 1 WHERE id = ?`,
      [personId]
    );
  }

  return result.lastInsertId ?? 0;
}

// 얼굴-인물 연결 확정
export async function confirmFacePerson(id: number): Promise<void> {
  const database = await getDatabase();

  await database.execute(
    `UPDATE face_people SET status = 'confirmed', confirmed_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [id]
  );

  const [fp] = await database.select<FacePerson[]>(
    `SELECT person_id FROM face_people WHERE id = ?`,
    [id]
  );
  if (fp) {
    await database.execute(
      `UPDATE people SET photo_count = photo_count + 1 WHERE id = ?`,
      [fp.person_id]
    );
  }
}

// 얼굴-인물 연결 거부
export async function rejectFacePerson(id: number): Promise<void> {
  const database = await getDatabase();
  await database.execute(
    `UPDATE face_people SET status = 'rejected' WHERE id = ?`,
    [id]
  );
}

// 확인 대기 중인 얼굴 목록
export async function getPendingFaces(): Promise<(FacePerson & { face: Face; person: Person })[]> {
  const database = await getDatabase();
  return database.select(
    `SELECT fp.*,
            f.id as face_id, f.image_id, f.x, f.y, f.width, f.height, f.embedding, f.confidence,
            p.id as person_id, p.name as person_name, p.photo_count
     FROM face_people fp
     JOIN faces f ON fp.face_id = f.id
     JOIN people p ON fp.person_id = p.id
     WHERE fp.status = 'pending'
     ORDER BY fp.created_at DESC`
  );
}

// 모든 인물의 임베딩 조회 (얼굴 비교용)
export async function getAllPersonEmbeddings(): Promise<{ person_id: number; embedding: string }[]> {
  const database = await getDatabase();
  return database.select(
    `SELECT id as person_id, reference_embedding as embedding
     FROM people
     WHERE reference_embedding IS NOT NULL`
  );
}

// 인물별 이미지 조회
export async function getImagesByPerson(personId: number): Promise<ImageWithTags[]> {
  const database = await getDatabase();
  return database.select<ImageWithTags[]>(
    `SELECT DISTINCT i.*,
            GROUP_CONCAT(t.name) as tags,
            a.description
     FROM images i
     JOIN faces f ON i.id = f.image_id
     JOIN face_people fp ON f.id = fp.face_id
     LEFT JOIN image_tags it ON i.id = it.image_id
     LEFT JOIN tags t ON it.tag_id = t.id
     LEFT JOIN ai_analysis a ON i.id = a.image_id
     WHERE fp.person_id = ? AND fp.status = 'confirmed'
     GROUP BY i.id
     ORDER BY i.imported_at DESC`,
    [personId]
  );
}

// 얼굴-인물 연결 및 임베딩 업데이트 (태깅 시 사용)
export async function linkFaceToPersonAndUpdateEmbedding(
  faceId: number,
  personId: number,
  embedding: string
): Promise<void> {
  const database = await getDatabase();

  // 얼굴-인물 연결 (확정 상태로)
  await database.execute(
    `INSERT OR REPLACE INTO face_people (face_id, person_id, similarity, status, confirmed_at)
     VALUES (?, ?, 1.0, 'confirmed', CURRENT_TIMESTAMP)`,
    [faceId, personId]
  );

  // 인물의 reference_embedding이 없으면 설정
  const [person] = await database.select<{ reference_embedding: string | null }[]>(
    `SELECT reference_embedding FROM people WHERE id = ?`,
    [personId]
  );

  if (!person?.reference_embedding) {
    await database.execute(
      `UPDATE people SET reference_embedding = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [embedding, personId]
    );
  }

  // photo_count 업데이트
  await database.execute(
    `UPDATE people SET photo_count = (
       SELECT COUNT(DISTINCT f.image_id) FROM faces f
       JOIN face_people fp ON f.id = fp.face_id
       WHERE fp.person_id = ? AND fp.status = 'confirmed'
     ) WHERE id = ?`,
    [personId, personId]
  );
}

// 얼굴에 연결된 인물 정보 조회
export async function getFaceWithPerson(faceId: number): Promise<{ face: Face; person: Person | null } | null> {
  const database = await getDatabase();

  const [face] = await database.select<Face[]>(
    `SELECT * FROM faces WHERE id = ?`,
    [faceId]
  );

  if (!face) return null;

  const [person] = await database.select<Person[]>(
    `SELECT p.* FROM people p
     JOIN face_people fp ON p.id = fp.person_id
     WHERE fp.face_id = ? AND fp.status = 'confirmed'`,
    [faceId]
  );

  return { face, person: person || null };
}
