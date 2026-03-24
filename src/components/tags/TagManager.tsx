import { useState, useEffect } from "react";
import * as db from "../../services/database";
import type { UserTag } from "../../types";

interface TagManagerProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEFAULT_CATEGORIES = [
  "인물",
  "동물",
  "풍경",
  "음식",
  "물건",
  "장소",
  "활동",
  "기타",
];

export function TagManager({ isOpen, onClose }: TagManagerProps) {
  const [userTags, setUserTags] = useState<UserTag[]>([]);
  const [newTagName, setNewTagName] = useState("");
  const [newTagCategory, setNewTagCategory] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [bulkInput, setBulkInput] = useState("");
  const [showBulkMode, setShowBulkMode] = useState(false);

  // 태그 목록 로드
  useEffect(() => {
    if (isOpen) {
      loadTags();
    }
  }, [isOpen]);

  const loadTags = async () => {
    const tags = await db.getAllUserTags();
    setUserTags(tags);
  };

  const handleAddTag = async () => {
    if (!newTagName.trim()) return;

    setIsLoading(true);
    try {
      await db.createUserTag(newTagName.trim(), newTagCategory || undefined);
      setNewTagName("");
      setNewTagCategory("");
      await loadTags();
    } catch (error) {
      console.error("태그 추가 실패:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTag = async (id: number) => {
    if (!confirm("이 태그를 삭제하시겠습니까?")) return;

    try {
      await db.deleteUserTag(id);
      await loadTags();
    } catch (error) {
      console.error("태그 삭제 실패:", error);
    }
  };

  const handleBulkAdd = async () => {
    const lines = bulkInput.split("\n").filter((line) => line.trim());
    if (lines.length === 0) return;

    setIsLoading(true);
    try {
      const tagsToAdd = lines.map((line) => {
        const parts = line.split(",").map((p) => p.trim());
        return {
          name: parts[0],
          category: parts[1] || undefined,
        };
      });

      await db.createUserTagsBulk(tagsToAdd);
      setBulkInput("");
      setShowBulkMode(false);
      await loadTags();
    } catch (error) {
      console.error("일괄 추가 실패:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // 카테고리별로 그룹화
  const groupedTags = userTags.reduce<Record<string, UserTag[]>>((acc, tag) => {
    const category = tag.category || "미분류";
    if (!acc[category]) acc[category] = [];
    acc[category].push(tag);
    return acc;
  }, {});

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-[var(--ios-bg-primary)] dark:bg-[#2C2C2E] rounded-3xl p-6 max-w-2xl w-full mx-4 max-h-[80vh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* iOS 스타일 헤더 */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-semibold text-[#1C1C1E] dark:text-white">
            태그 관리
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)] rounded-full
                       flex items-center justify-center text-[var(--ios-gray-1)]
                       hover:bg-[var(--ios-gray-4)] transition-colors"
          >
            ✕
          </button>
        </div>

        <p className="text-sm text-[var(--ios-gray-1)] mb-5">
          AI 분석 시 여기에 등록된 태그 목록에서만 태그를 선택합니다.
        </p>

        {/* 태그 추가 폼 - iOS 스타일 */}
        {!showBulkMode ? (
          <div className="flex gap-2 mb-5">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="태그 이름"
              className="flex-1 ios-input"
              onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
            />
            <select
              value={newTagCategory}
              onChange={(e) => setNewTagCategory(e.target.value)}
              className="px-4 py-3 rounded-xl bg-[var(--ios-gray-6)] dark:bg-[var(--ios-gray-5)]
                         border-0 text-[#1C1C1E] dark:text-white
                         focus:ring-2 focus:ring-[var(--ios-blue)]/50"
            >
              <option value="">카테고리</option>
              {DEFAULT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              onClick={handleAddTag}
              disabled={isLoading || !newTagName.trim()}
              className="ios-btn ios-btn-primary disabled:opacity-50"
            >
              추가
            </button>
            <button
              onClick={() => setShowBulkMode(true)}
              className="ios-btn ios-btn-secondary text-sm"
              title="여러 태그 일괄 추가"
            >
              일괄
            </button>
          </div>
        ) : (
          <div className="mb-5">
            <p className="text-sm text-[var(--ios-gray-1)] mb-2">
              한 줄에 하나씩 입력 (형식: 태그이름, 카테고리)
            </p>
            <textarea
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
              placeholder="고양이, 동물
강아지, 동물
산, 풍경
바다, 풍경"
              className="w-full h-32 px-4 py-3 rounded-xl bg-[var(--ios-gray-6)] dark:bg-[var(--ios-gray-5)]
                         border-0 text-[#1C1C1E] dark:text-white
                         focus:ring-2 focus:ring-[var(--ios-blue)]/50
                         font-mono text-sm placeholder:text-[var(--ios-gray-2)]"
            />
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleBulkAdd}
                disabled={isLoading || !bulkInput.trim()}
                className="ios-btn ios-btn-primary disabled:opacity-50"
              >
                일괄 추가
              </button>
              <button
                onClick={() => {
                  setShowBulkMode(false);
                  setBulkInput("");
                }}
                className="ios-btn ios-btn-secondary"
              >
                취소
              </button>
            </div>
          </div>
        )}

        {/* 태그 목록 - iOS 스타일 */}
        <div className="flex-1 overflow-y-auto">
          {Object.keys(groupedTags).length === 0 ? (
            <div className="text-center py-10">
              <div className="w-16 h-16 mx-auto mb-4 bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)] rounded-full flex items-center justify-center">
                <span className="text-3xl">🏷️</span>
              </div>
              <p className="text-[#1C1C1E] dark:text-white font-medium mb-1">등록된 태그가 없습니다</p>
              <p className="text-sm text-[var(--ios-gray-1)]">태그를 추가하면 AI가 해당 태그만 사용합니다.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {Object.entries(groupedTags).map(([category, tags]) => (
                <div key={category}>
                  <h3 className="text-xs font-semibold text-[var(--ios-gray-1)] uppercase tracking-wider mb-3">
                    {category} ({tags.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <div
                        key={tag.id}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--ios-blue)]/10
                                   text-[var(--ios-blue)] rounded-full text-sm font-medium
                                   transition-all duration-200 hover:bg-[var(--ios-blue)]/20"
                      >
                        <span>{tag.name}</span>
                        <button
                          onClick={() => handleDeleteTag(tag.id)}
                          className="w-5 h-5 rounded-full bg-[var(--ios-gray-3)] dark:bg-[var(--ios-gray-2)]
                                     flex items-center justify-center text-white text-xs
                                     hover:bg-[var(--ios-red)] transition-colors"
                          title="삭제"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 통계 - iOS 스타일 */}
        <div className="mt-5 pt-4 border-t border-[var(--ios-gray-5)] dark:border-[var(--ios-gray-4)]
                        text-sm text-[var(--ios-gray-1)] text-center">
          총 <span className="text-[var(--ios-blue)] font-semibold">{userTags.length}</span>개의 태그가 등록되어 있습니다.
        </div>
      </div>
    </div>
  );
}
