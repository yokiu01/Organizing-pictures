export interface ImageInfo {
  path: string;
  name: string;
  hash: string;
  size: number;
  width?: number;
  height?: number;
}

export interface Image {
  id: number;
  file_path: string;
  file_name: string;
  file_hash: string;
  file_size: number;
  width?: number;
  height?: number;
  created_at?: string;
  imported_at: string;
  thumbnail_path?: string;
  is_analyzed: number;
  folder_path?: string;
  excluded_from_analysis?: number;
}

export interface Category {
  id: number;
  name: string;
  name_ko: string;
  icon: string;
  color: string;
}

export interface Tag {
  id: number;
  name: string;
  category_id?: number;
  usage_count: number;
}

export interface ImageTag {
  image_id: number;
  tag_id: number;
  confidence: number;
  is_manual: number;
}

export interface AIAnalysis {
  id: number;
  image_id: number;
  model_name: string;
  raw_response: string;
  description: string;
  analyzed_at: string;
}

export interface AnalysisResult {
  category: string;
  tags: string[];
  description: string;
  confidence: number;
}

export interface OllamaStatus {
  running: boolean;
  models: string[];
}

export interface ImageWithTags extends Image {
  tags: string[];
  category?: string;
  description?: string;
}

// ============ 얼굴 인식 관련 타입 ============

export interface Face {
  id: number;
  image_id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  embedding: string;
  confidence: number;
  created_at: string;
}

export interface Person {
  id: number;
  name: string;
  reference_embedding?: string;
  photo_count: number;
  created_at: string;
  updated_at: string;
}

export interface FacePerson {
  id: number;
  face_id: number;
  person_id: number;
  similarity: number;
  status: 'confirmed' | 'pending' | 'rejected';
  created_at: string;
  confirmed_at?: string;
}

export interface FaceLocation {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectedFace {
  location: FaceLocation;
  embedding: string;
  confidence: number;
}

export interface FaceDetectionResult {
  success: boolean;
  faces: DetectedFace[];
  count: number;
  error?: string;
}

export interface KnownEmbedding {
  person_id: number;
  embedding: string;
}

export interface FaceCompareResult {
  success: boolean;
  status: 'auto_tag' | 'confirm_needed' | 'new_face' | 'error';
  person_id?: number;
  similarity: number;
  raw_similarity?: number;
  error?: string;
}

export interface FaceRecognitionStatus {
  available: boolean;
  model?: string;
  error?: string;
}

export interface PendingFaceConfirmation {
  face: Face;
  image: Image;
  person: Person;
  similarity: number;
}

// ============ 사용자 정의 태그 ============

export interface UserTag {
  id: number;
  name: string;
  category?: string;
  created_at: string;
}
