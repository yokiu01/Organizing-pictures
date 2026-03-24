import type { Image, ImageWithTags } from "../../types";
import { getDatabase } from "./connection";
import { QUERY_LIMITS } from "../../constants";

// 이미지 삽입
export async function insertImage(image: {
  file_path: string;
  file_name: string;
  file_hash: string;
  file_size: number;
  width?: number;
  height?: number;
}): Promise<number> {
  const database = await getDatabase();

  // file_path에서 folder_path 추출
  const pathSeparator = image.file_path.includes('\\') ? '\\' : '/';
  const lastSepIndex = image.file_path.lastIndexOf(pathSeparator);
  const folderPath = lastSepIndex > 0 ? image.file_path.substring(0, lastSepIndex) : '';

  const result = await database.execute(
    `INSERT OR IGNORE INTO images (file_path, file_name, file_hash, file_size, width, height, folder_path)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      image.file_path,
      image.file_name,
      image.file_hash,
      image.file_size,
      image.width ?? null,
      image.height ?? null,
      folderPath,
    ]
  );
  return result.lastInsertId ?? 0;
}

// 해시로 이미지 조회
export async function getImageByHash(hash: string): Promise<Image | null> {
  const database = await getDatabase();
  const result = await database.select<Image[]>(
    `SELECT * FROM images WHERE file_hash = ?`,
    [hash]
  );
  return result[0] ?? null;
}

// 전체 이미지 조회
export async function getAllImages(): Promise<Image[]> {
  const database = await getDatabase();
  return database.select<Image[]>(
    `SELECT * FROM images ORDER BY imported_at DESC`
  );
}

// 미분석 이미지 조회
export async function getUnanalyzedImages(): Promise<Image[]> {
  const database = await getDatabase();
  return database.select<Image[]>(
    `SELECT * FROM images WHERE is_analyzed = 0`
  );
}

// 이미지 분석 완료 표시
export async function markImageAnalyzed(imageId: number): Promise<void> {
  const database = await getDatabase();
  await database.execute(`UPDATE images SET is_analyzed = 1 WHERE id = ?`, [
    imageId,
  ]);
}

// 이미지 검색
export async function searchImages(query: string): Promise<ImageWithTags[]> {
  const database = await getDatabase();
  const searchTerm = `%${query}%`;

  return database.select<ImageWithTags[]>(
    `SELECT DISTINCT i.*,
            GROUP_CONCAT(t.name) as tags,
            a.description
     FROM images i
     LEFT JOIN image_tags it ON i.id = it.image_id
     LEFT JOIN tags t ON it.tag_id = t.id
     LEFT JOIN ai_analysis a ON i.id = a.image_id
     WHERE i.file_name LIKE ?
        OR t.name LIKE ?
        OR a.description LIKE ?
     GROUP BY i.id
     ORDER BY i.imported_at DESC
     LIMIT ?`,
    [searchTerm, searchTerm, searchTerm, QUERY_LIMITS.SEARCH]
  );
}

// 분석 제외 토글
export async function toggleExcludeFromAnalysis(imageId: number): Promise<boolean> {
  const database = await getDatabase();

  const [image] = await database.select<{ excluded_from_analysis: number }[]>(
    `SELECT excluded_from_analysis FROM images WHERE id = ?`,
    [imageId]
  );

  const newValue = image?.excluded_from_analysis ? 0 : 1;

  await database.execute(
    `UPDATE images SET excluded_from_analysis = ? WHERE id = ?`,
    [newValue, imageId]
  );

  return newValue === 1;
}

// 분석 제외 상태 설정
export async function setExcludeFromAnalysis(imageId: number, excluded: boolean): Promise<void> {
  const database = await getDatabase();
  await database.execute(
    `UPDATE images SET excluded_from_analysis = ? WHERE id = ?`,
    [excluded ? 1 : 0, imageId]
  );
}

// 여러 이미지 분석 제외 설정
export async function setExcludeFromAnalysisBulk(imageIds: number[], excluded: boolean): Promise<void> {
  const database = await getDatabase();
  const placeholders = imageIds.map(() => '?').join(',');
  await database.execute(
    `UPDATE images SET excluded_from_analysis = ? WHERE id IN (${placeholders})`,
    [excluded ? 1 : 0, ...imageIds]
  );
}

// 분석되지 않은 이미지 조회 (제외된 이미지 제외)
export async function getUnanalyzedImagesExcludingExcluded(): Promise<Image[]> {
  const database = await getDatabase();
  return database.select<Image[]>(
    `SELECT * FROM images WHERE is_analyzed = 0 AND excluded_from_analysis = 0`
  );
}

// 얼굴 분석되지 않은 이미지 조회
export async function getImagesWithoutFaces(): Promise<Image[]> {
  const database = await getDatabase();
  return database.select<Image[]>(
    `SELECT i.* FROM images i
     LEFT JOIN faces f ON i.id = f.image_id
     WHERE f.id IS NULL
     ORDER BY i.imported_at DESC`
  );
}
