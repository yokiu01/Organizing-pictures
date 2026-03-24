import type { Tag, UserTag } from "../../types";
import { getDatabase } from "./connection";
import { QUERY_LIMITS } from "../../constants";

// 태그 생성 또는 조회
export async function getOrCreateTag(
  name: string,
  categoryId?: number
): Promise<number> {
  const database = await getDatabase();

  const existing = await database.select<Tag[]>(
    `SELECT id FROM tags WHERE name = ?`,
    [name]
  );

  if (existing.length > 0) {
    await database.execute(
      `UPDATE tags SET usage_count = usage_count + 1 WHERE id = ?`,
      [existing[0].id]
    );
    return existing[0].id;
  }

  const result = await database.execute(
    `INSERT INTO tags (name, category_id, usage_count) VALUES (?, ?, 1)`,
    [name, categoryId ?? null]
  );
  return result.lastInsertId ?? 0;
}

// 이미지에 태그 추가
export async function addTagToImage(
  imageId: number,
  tagId: number,
  confidence: number = 1.0,
  isManual: boolean = false
): Promise<void> {
  const database = await getDatabase();
  await database.execute(
    `INSERT OR IGNORE INTO image_tags (image_id, tag_id, confidence, is_manual)
     VALUES (?, ?, ?, ?)`,
    [imageId, tagId, confidence, isManual ? 1 : 0]
  );
}

// 태그 자동완성
export async function suggestTags(prefix: string): Promise<Tag[]> {
  const database = await getDatabase();
  return database.select<Tag[]>(
    `SELECT * FROM tags WHERE name LIKE ? ORDER BY usage_count DESC LIMIT ?`,
    [`${prefix}%`, QUERY_LIMITS.SUGGESTIONS]
  );
}

// ============ 사용자 정의 태그 관련 함수들 ============

// 사용자 태그 추가
export async function createUserTag(name: string, category?: string): Promise<number> {
  const database = await getDatabase();
  const result = await database.execute(
    `INSERT OR IGNORE INTO user_tags (name, category) VALUES (?, ?)`,
    [name.trim(), category ?? null]
  );
  return result.lastInsertId ?? 0;
}

// 모든 사용자 태그 조회
export async function getAllUserTags(): Promise<UserTag[]> {
  const database = await getDatabase();
  return database.select<UserTag[]>(
    `SELECT * FROM user_tags ORDER BY category, name`
  );
}

// 사용자 태그 삭제
export async function deleteUserTag(id: number): Promise<void> {
  const database = await getDatabase();
  await database.execute(`DELETE FROM user_tags WHERE id = ?`, [id]);
}

// 사용자 태그 이름 목록만 조회 (Ollama 프롬프트용)
export async function getUserTagNames(): Promise<string[]> {
  const database = await getDatabase();
  const tags = await database.select<{ name: string }[]>(
    `SELECT name FROM user_tags ORDER BY name`
  );
  return tags.map(t => t.name);
}

// 사용자 태그 일괄 추가
export async function createUserTagsBulk(tags: { name: string; category?: string }[]): Promise<void> {
  const database = await getDatabase();
  for (const tag of tags) {
    await database.execute(
      `INSERT OR IGNORE INTO user_tags (name, category) VALUES (?, ?)`,
      [tag.name.trim(), tag.category ?? null]
    );
  }
}
