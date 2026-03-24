import type { Category, ImageWithTags } from "../../types";
import { getDatabase } from "./connection";
import { QUERY_LIMITS } from "../../constants";

// AI 분석 결과 저장
export async function saveAnalysis(
  imageId: number,
  modelName: string,
  rawResponse: string,
  description: string
): Promise<void> {
  const database = await getDatabase();
  await database.execute(
    `INSERT OR REPLACE INTO ai_analysis (image_id, model_name, raw_response, description)
     VALUES (?, ?, ?, ?)`,
    [imageId, modelName, rawResponse, description]
  );
}

// 카테고리 조회
export async function getAllCategories(): Promise<Category[]> {
  const database = await getDatabase();
  return database.select<Category[]>(`SELECT * FROM categories`);
}

export async function getCategoryByName(name: string): Promise<Category | null> {
  const database = await getDatabase();
  const result = await database.select<Category[]>(
    `SELECT * FROM categories WHERE name = ?`,
    [name]
  );
  return result[0] ?? null;
}

// 카테고리별 이미지 조회 (SQL Injection 수정됨)
export async function getImagesByCategory(categoryName: string): Promise<ImageWithTags[]> {
  const database = await getDatabase();

  // 파라미터 바인딩 사용 - JSON 패턴은 LIKE와 함께 안전하게 사용
  // categoryName은 이미 파라미터로 전달되므로 SQL Injection 방지됨
  const searchPattern = `%"category":"${categoryName}"%`;

  const results = await database.select<ImageWithTags[]>(
    `SELECT DISTINCT i.*,
            GROUP_CONCAT(t.name) as tags,
            a.description
     FROM images i
     LEFT JOIN image_tags it ON i.id = it.image_id
     LEFT JOIN tags t ON it.tag_id = t.id
     LEFT JOIN ai_analysis a ON i.id = a.image_id
     WHERE a.raw_response LIKE ?
        OR t.category_id = (SELECT id FROM categories WHERE name = ?)
     GROUP BY i.id
     ORDER BY i.imported_at DESC
     LIMIT ?`,
    [searchPattern, categoryName, QUERY_LIMITS.CATEGORY]
  );

  return results;
}

// 통계
export async function getStats(): Promise<{
  totalImages: number;
  analyzedImages: number;
  totalTags: number;
  totalPeople: number;
}> {
  const database = await getDatabase();

  const [images] = await database.select<[{ count: number }]>(
    `SELECT COUNT(*) as count FROM images`
  );
  const [analyzed] = await database.select<[{ count: number }]>(
    `SELECT COUNT(*) as count FROM images WHERE is_analyzed = 1`
  );
  const [tags] = await database.select<[{ count: number }]>(
    `SELECT COUNT(*) as count FROM tags`
  );
  const [people] = await database.select<[{ count: number }]>(
    `SELECT COUNT(*) as count FROM people`
  );

  return {
    totalImages: images.count,
    analyzedImages: analyzed.count,
    totalTags: tags.count,
    totalPeople: people.count,
  };
}
