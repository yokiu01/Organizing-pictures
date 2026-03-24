import type { ImageWithTags } from "../../types";
import { getDatabase } from "./connection";

export interface FolderInfo {
  path: string;
  name: string;
  imageCount: number;
}

// 모든 폴더 목록 조회
export async function getAllFolders(): Promise<FolderInfo[]> {
  const database = await getDatabase();
  const results = await database.select<{ folder_path: string; count: number }[]>(
    `SELECT folder_path, COUNT(*) as count
     FROM images
     WHERE folder_path IS NOT NULL
     GROUP BY folder_path
     ORDER BY folder_path`
  );

  return results.map((r) => ({
    path: r.folder_path,
    name: r.folder_path.split(/[/\\]/).pop() || r.folder_path,
    imageCount: r.count,
  }));
}

// 폴더별 이미지 조회
export async function getImagesByFolder(folderPath: string): Promise<ImageWithTags[]> {
  const database = await getDatabase();
  return database.select<ImageWithTags[]>(
    `SELECT DISTINCT i.*,
            GROUP_CONCAT(t.name) as tags,
            a.description
     FROM images i
     LEFT JOIN image_tags it ON i.id = it.image_id
     LEFT JOIN tags t ON it.tag_id = t.id
     LEFT JOIN ai_analysis a ON i.id = a.image_id
     WHERE i.folder_path = ?
     GROUP BY i.id
     ORDER BY i.file_name`,
    [folderPath]
  );
}

// 하위 폴더 포함하여 이미지 조회
export async function getImagesByFolderRecursive(folderPath: string): Promise<ImageWithTags[]> {
  const database = await getDatabase();
  return database.select<ImageWithTags[]>(
    `SELECT DISTINCT i.*,
            GROUP_CONCAT(t.name) as tags,
            a.description
     FROM images i
     LEFT JOIN image_tags it ON i.id = it.image_id
     LEFT JOIN tags t ON it.tag_id = t.id
     LEFT JOIN ai_analysis a ON i.id = a.image_id
     WHERE i.folder_path LIKE ?
     GROUP BY i.id
     ORDER BY i.folder_path, i.file_name`,
    [folderPath + '%']
  );
}

// 폴더 전체를 분석 제외
export async function setFolderExcluded(folderPath: string, excluded: boolean): Promise<void> {
  const database = await getDatabase();
  await database.execute(
    `UPDATE images SET excluded_from_analysis = ? WHERE folder_path = ?`,
    [excluded ? 1 : 0, folderPath]
  );
}
