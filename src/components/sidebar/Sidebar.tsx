import { useState, useEffect } from "react";
import { useImageStore } from "../../stores/imageStore";
import { useFaceStore } from "../../stores/faceStore";
import { TagManager } from "../tags/TagManager";
import { CATEGORY_ICONS } from "../../constants";
import type { Category } from "../../types";
import type { FolderInfo } from "../../services/database";

export function Sidebar() {
  const {
    categories,
    folders,
    selectedCategory,
    filterByCategory,
    filterByPerson,
    filterByFolder,
    selectedPerson,
    selectedFolder,
    loadImages,
    loadFolders,
    ollamaStatus,
    analysisProgress,
  } = useImageStore();

  // 폴더 목록 로드
  useEffect(() => {
    loadFolders();
  }, []);

  const {
    people,
    pendingCount,
    faceRecognitionStatus,
    isProcessingFaces,
    faceProcessingProgress,
  } = useFaceStore();

  const [showTagManager, setShowTagManager] = useState(false);

  const handleCategoryClick = async (category: Category | null) => {
    if (category === null) {
      await loadImages();
    } else {
      await filterByCategory(category.name);
    }
  };

  const handlePersonClick = async (personId: number | null) => {
    if (personId === null) {
      await loadImages();
    } else {
      await filterByPerson(personId);
    }
  };

  const handleFolderClick = async (folderPath: string | null) => {
    if (folderPath === null) {
      await loadImages();
    } else {
      await filterByFolder(folderPath);
    }
  };

  // 폴더 경로에서 짧은 이름 추출
  const getFolderDisplayName = (folder: FolderInfo) => {
    const parts = folder.path.split(/[/\\]/);
    return parts.slice(-2).join('/') || folder.name;
  };

  return (
    <aside className="w-72 bg-[var(--ios-bg-primary)] dark:bg-[#1C1C1E] border-r border-[var(--ios-gray-4)] dark:border-[var(--ios-gray-5)] flex flex-col h-full">
      {/* AI 상태 - iOS 카드 스타일 */}
      <div className="p-4">
        <div className="ios-card p-4 space-y-3">
          {/* Ollama 상태 */}
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${
                  ollamaStatus?.running
                    ? "bg-[var(--ios-green)] shadow-[0_0_8px_var(--ios-green)]"
                    : "bg-[var(--ios-red)]"
                }`} />
                <span className="text-sm font-medium text-[#1C1C1E] dark:text-white">
                  Ollama
                </span>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full ${
                ollamaStatus?.running
                  ? "bg-[var(--ios-green)]/10 text-[var(--ios-green)]"
                  : "bg-[var(--ios-red)]/10 text-[var(--ios-red)]"
              }`}>
                {ollamaStatus?.running ? "연결됨" : "연결 안됨"}
              </span>
            </div>
            {/* Ollama 에러 메시지 */}
            {!ollamaStatus?.running && (
              <p className="text-xs text-[var(--ios-red)] mt-2 pl-6">
                Ollama가 실행 중이지 않습니다. 터미널에서 'ollama serve' 실행 필요
              </p>
            )}
            {ollamaStatus?.running && ollamaStatus.models.length === 0 && (
              <p className="text-xs text-[var(--ios-orange)] mt-2 pl-6">
                비전 모델 없음. 'ollama pull llava:7b' 실행 필요
              </p>
            )}
          </div>

          {/* 얼굴인식 상태 */}
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${
                  faceRecognitionStatus?.available
                    ? "bg-[var(--ios-green)] shadow-[0_0_8px_var(--ios-green)]"
                    : "bg-[var(--ios-red)]"
                }`} />
                <span className="text-sm font-medium text-[#1C1C1E] dark:text-white">
                  얼굴인식
                </span>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full ${
                faceRecognitionStatus?.available
                  ? "bg-[var(--ios-green)]/10 text-[var(--ios-green)]"
                  : "bg-[var(--ios-red)]/10 text-[var(--ios-red)]"
              }`}>
                {faceRecognitionStatus?.available ? "사용가능" : "사용불가"}
              </span>
            </div>
            {/* 얼굴인식 성공 시 모델 정보 */}
            {faceRecognitionStatus?.available && faceRecognitionStatus.model && (
              <p className="text-xs text-[var(--ios-gray-1)] mt-2 pl-6">
                모델: {faceRecognitionStatus.model}
              </p>
            )}
            {/* 얼굴인식 에러 메시지 */}
            {!faceRecognitionStatus?.available && (
              <p className="text-xs text-[var(--ios-red)] mt-2 pl-6 break-words">
                {faceRecognitionStatus === null
                  ? "상태 확인 중..."
                  : faceRecognitionStatus?.error || "Python/DeepFace 연결 실패. 앱 재시작 필요"}
              </p>
            )}
          </div>
        </div>

        {/* 태그 관리 버튼 - iOS 스타일 */}
        <button
          onClick={() => setShowTagManager(true)}
          className="mt-3 w-full ios-btn ios-btn-secondary flex items-center justify-center gap-2"
        >
          <span>🏷️</span>
          <span>태그 관리</span>
        </button>
      </div>

      {/* 태그 관리 모달 */}
      <TagManager isOpen={showTagManager} onClose={() => setShowTagManager(false)} />

      {/* 분석 진행률 - iOS 스타일 */}
      {analysisProgress.isRunning && (
        <div className="px-4 pb-4">
          <div className="ios-card p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-[#1C1C1E] dark:text-white">AI 분석 중</span>
              <span className="text-xs text-[var(--ios-blue)]">
                {analysisProgress.current}/{analysisProgress.total}
              </span>
            </div>
            <div className="w-full bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[var(--ios-blue)] h-full rounded-full transition-all duration-300"
                style={{
                  width: `${(analysisProgress.current / analysisProgress.total) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 전체 보기 - iOS 리스트 스타일 */}
      <div className="px-4 pb-2">
        <button
          onClick={() => handleCategoryClick(null)}
          className={`w-full text-left px-4 py-3 rounded-xl transition-all duration-200 flex items-center gap-3 ${
            selectedCategory === null
              ? "bg-[var(--ios-blue)] text-white shadow-lg shadow-[var(--ios-blue)]/30"
              : "bg-[var(--ios-gray-6)] dark:bg-[var(--ios-gray-5)] hover:bg-[var(--ios-gray-5)] dark:hover:bg-[var(--ios-gray-4)]"
          }`}
        >
          <span className="text-lg">📷</span>
          <span className="font-medium">전체 사진</span>
        </button>
      </div>

      {/* 분석 진행률 (얼굴) - iOS 스타일 */}
      {isProcessingFaces && (
        <div className="px-4 pb-4">
          <div className="ios-card p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-[#1C1C1E] dark:text-white">얼굴 분석 중</span>
              <span className="text-xs text-[var(--ios-purple)]">
                {faceProcessingProgress.current}/{faceProcessingProgress.total}
              </span>
            </div>
            <div className="w-full bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[var(--ios-purple)] h-full rounded-full transition-all duration-300"
                style={{
                  width: `${(faceProcessingProgress.current / faceProcessingProgress.total) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 카테고리 목록 - iOS 설정 스타일 */}
      <nav className="flex-1 overflow-y-auto px-4 pb-4">
        <p className="px-1 py-3 text-xs font-semibold text-[var(--ios-gray-1)] uppercase tracking-wider">
          카테고리
        </p>
        <div className="ios-card overflow-hidden">
          {categories.map((category, index) => (
            <button
              key={category.id}
              onClick={() => handleCategoryClick(category)}
              className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-all duration-200 ${
                selectedCategory === category.name
                  ? "bg-[var(--ios-blue)]/10"
                  : "hover:bg-[var(--ios-gray-6)] dark:hover:bg-[var(--ios-gray-4)]"
              } ${index !== categories.length - 1 ? "border-b border-[var(--ios-gray-5)] dark:border-[var(--ios-gray-4)]" : ""}`}
            >
              <span className="text-xl w-8 text-center">{CATEGORY_ICONS[category.name] || "📁"}</span>
              <span className={`font-medium ${
                selectedCategory === category.name
                  ? "text-[var(--ios-blue)]"
                  : "text-[#1C1C1E] dark:text-white"
              }`}>{category.name_ko}</span>
              {selectedCategory === category.name && (
                <span className="ml-auto text-[var(--ios-blue)]">✓</span>
              )}
            </button>
          ))}
        </div>

        {/* 인물 목록 - iOS 스타일 */}
        {people.length > 0 && (
          <>
            <div className="flex items-center justify-between px-1 py-3 mt-4">
              <span className="text-xs font-semibold text-[var(--ios-gray-1)] uppercase tracking-wider">
                인물
              </span>
              {pendingCount > 0 && (
                <span className="bg-[var(--ios-orange)] text-white text-xs px-2.5 py-1 rounded-full font-medium">
                  {pendingCount}
                </span>
              )}
            </div>
            <div className="ios-card overflow-hidden">
              {people.map((person, index) => (
                <button
                  key={person.id}
                  onClick={() => handlePersonClick(person.id)}
                  className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-all duration-200 ${
                    selectedPerson === person.id
                      ? "bg-[var(--ios-purple)]/10"
                      : "hover:bg-[var(--ios-gray-6)] dark:hover:bg-[var(--ios-gray-4)]"
                  } ${index !== people.length - 1 ? "border-b border-[var(--ios-gray-5)] dark:border-[var(--ios-gray-4)]" : ""}`}
                >
                  <span className="text-xl w-8 text-center">👤</span>
                  <span className={`flex-1 font-medium ${
                    selectedPerson === person.id
                      ? "text-[var(--ios-purple)]"
                      : "text-[#1C1C1E] dark:text-white"
                  }`}>{person.name}</span>
                  <span className="text-xs text-[var(--ios-gray-1)] bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)] px-2 py-1 rounded-full">
                    {person.photo_count}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* 폴더 목록 - iOS 스타일 */}
        {folders.length > 0 && (
          <>
            <p className="px-1 py-3 mt-4 text-xs font-semibold text-[var(--ios-gray-1)] uppercase tracking-wider">
              폴더
            </p>
            <div className="ios-card overflow-hidden max-h-52 overflow-y-auto">
              {folders.map((folder, index) => (
                <button
                  key={folder.path}
                  onClick={() => handleFolderClick(folder.path)}
                  className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-all duration-200 ${
                    selectedFolder === folder.path
                      ? "bg-[var(--ios-orange)]/10"
                      : "hover:bg-[var(--ios-gray-6)] dark:hover:bg-[var(--ios-gray-4)]"
                  } ${index !== folders.length - 1 ? "border-b border-[var(--ios-gray-5)] dark:border-[var(--ios-gray-4)]" : ""}`}
                  title={folder.path}
                >
                  <span className="text-xl w-8 text-center">📁</span>
                  <span className={`flex-1 truncate text-sm font-medium ${
                    selectedFolder === folder.path
                      ? "text-[var(--ios-orange)]"
                      : "text-[#1C1C1E] dark:text-white"
                  }`}>{getFolderDisplayName(folder)}</span>
                  <span className="text-xs text-[var(--ios-gray-1)] bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)] px-2 py-1 rounded-full">
                    {folder.imageCount}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </nav>
    </aside>
  );
}
