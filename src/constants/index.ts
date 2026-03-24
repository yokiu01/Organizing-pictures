// 그리드 설정
export const GRID = {
  COLUMNS: 4,
  ROW_HEIGHT: 200,
  OVERSCAN: 5,
} as const;

// 미리보기 크기
export const PREVIEW = {
  FACE_SIZE: 120,
  THUMBNAIL_SIZE: 200,
} as const;

// DB 쿼리 제한
export const QUERY_LIMITS = {
  SEARCH: 100,
  CATEGORY: 500,
  SUGGESTIONS: 10,
} as const;

// 카테고리 정의 (database.ts와 Sidebar.tsx 통합)
export const CATEGORIES = [
  { name: "landscape", name_ko: "풍경", icon: "🏔️", color: "#4CAF50" },
  { name: "food", name_ko: "음식", icon: "🍔", color: "#FF9800" },
  { name: "people", name_ko: "인물", icon: "👥", color: "#2196F3" },
  { name: "animal", name_ko: "동물", icon: "🐾", color: "#795548" },
  { name: "document", name_ko: "문서", icon: "📄", color: "#607D8B" },
  { name: "screenshot", name_ko: "스크린샷", icon: "🖥️", color: "#9C27B0" },
  { name: "selfie", name_ko: "셀카", icon: "🤳", color: "#E91E63" },
  { name: "travel", name_ko: "여행", icon: "✈️", color: "#00BCD4" },
  { name: "event", name_ko: "이벤트", icon: "📅", color: "#FFC107" },
  { name: "art", name_ko: "예술", icon: "🎨", color: "#673AB7" },
  { name: "meme", name_ko: "밈", icon: "😂", color: "#FFEB3B" },
  { name: "other", name_ko: "기타", icon: "📁", color: "#9E9E9E" },
] as const;

// 카테고리 아이콘 맵 (컴포넌트에서 사용)
export const CATEGORY_ICONS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map(cat => [cat.name, cat.icon])
);

// 유사도 임계값
export const SIMILARITY_THRESHOLDS = {
  AUTO_TAG: 0.85,
  CONFIRM_NEEDED: 0.65,
} as const;

export type CategoryName = typeof CATEGORIES[number]['name'];
