import Database from "@tauri-apps/plugin-sql";
import { CATEGORIES } from "../../constants";

let db: Database | null = null;

const SCHEMA = `
-- 이미지 기본 정보
CREATE TABLE IF NOT EXISTS images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path TEXT NOT NULL UNIQUE,
    file_name TEXT NOT NULL,
    file_hash TEXT NOT NULL,
    file_size INTEGER,
    width INTEGER,
    height INTEGER,
    created_at TEXT,
    imported_at TEXT DEFAULT CURRENT_TIMESTAMP,
    thumbnail_path TEXT,
    is_analyzed INTEGER DEFAULT 0,
    folder_path TEXT,
    excluded_from_analysis INTEGER DEFAULT 0
);

-- 카테고리
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    name_ko TEXT,
    icon TEXT,
    color TEXT
);

-- 태그
CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    category_id INTEGER,
    usage_count INTEGER DEFAULT 0,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- 이미지-태그 연결
CREATE TABLE IF NOT EXISTS image_tags (
    image_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    confidence REAL DEFAULT 1.0,
    is_manual INTEGER DEFAULT 0,
    PRIMARY KEY (image_id, tag_id),
    FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id)
);

-- AI 분석 결과
CREATE TABLE IF NOT EXISTS ai_analysis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL UNIQUE,
    model_name TEXT,
    raw_response TEXT,
    description TEXT,
    analyzed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE CASCADE
);

-- 감지된 얼굴 정보
CREATE TABLE IF NOT EXISTS faces (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL,
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    embedding TEXT NOT NULL,
    confidence REAL DEFAULT 1.0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE CASCADE
);

-- 인물 프로필
CREATE TABLE IF NOT EXISTS people (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    reference_embedding TEXT,
    photo_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 얼굴-인물 매핑
CREATE TABLE IF NOT EXISTS face_people (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    face_id INTEGER NOT NULL,
    person_id INTEGER NOT NULL,
    similarity REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TEXT,
    FOREIGN KEY (face_id) REFERENCES faces(id) ON DELETE CASCADE,
    FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE
);

-- 사용자 정의 태그 (Ollama가 사용할 태그 목록)
CREATE TABLE IF NOT EXISTS user_tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    category TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_images_hash ON images(file_hash);
CREATE INDEX IF NOT EXISTS idx_images_analyzed ON images(is_analyzed);
CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name);
CREATE INDEX IF NOT EXISTS idx_image_tags_tag ON image_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_faces_image ON faces(image_id);
CREATE INDEX IF NOT EXISTS idx_face_people_status ON face_people(status);
CREATE INDEX IF NOT EXISTS idx_face_people_person ON face_people(person_id);
CREATE INDEX IF NOT EXISTS idx_people_name ON people(name);
CREATE INDEX IF NOT EXISTS idx_user_tags_name ON user_tags(name);
`;

// DB 카테고리용 데이터 변환
const DEFAULT_CATEGORIES = CATEGORIES.map(cat => ({
  name: cat.name,
  name_ko: cat.name_ko,
  icon: cat.icon.codePointAt(0)?.toString(16) || cat.name, // 이모지를 코드로 저장하거나 이름으로
  color: cat.color,
}));

export async function initDatabase(): Promise<Database> {
  if (db) return db;

  db = await Database.load("sqlite:photo-classifier.db");

  // 스키마 실행
  const statements = SCHEMA.split(";").filter((s) => s.trim());
  for (const statement of statements) {
    if (statement.trim()) {
      await db.execute(statement);
    }
  }

  // 기본 카테고리 삽입
  for (const cat of DEFAULT_CATEGORIES) {
    await db.execute(
      `INSERT OR IGNORE INTO categories (name, name_ko, icon, color) VALUES (?, ?, ?, ?)`,
      [cat.name, cat.name_ko, cat.icon, cat.color]
    );
  }

  // 마이그레이션: 새 컬럼 추가 (이미 존재하면 무시)
  try {
    await db.execute(`ALTER TABLE images ADD COLUMN folder_path TEXT`);
  } catch { /* 이미 존재 */ }

  try {
    await db.execute(`ALTER TABLE images ADD COLUMN excluded_from_analysis INTEGER DEFAULT 0`);
  } catch { /* 이미 존재 */ }

  // 기존 이미지의 folder_path 업데이트
  await db.execute(`
    UPDATE images
    SET folder_path = SUBSTR(file_path, 1, LENGTH(file_path) - LENGTH(file_name) - 1)
    WHERE folder_path IS NULL
  `);

  return db;
}

export async function getDatabase(): Promise<Database> {
  if (!db) {
    return initDatabase();
  }
  return db;
}
