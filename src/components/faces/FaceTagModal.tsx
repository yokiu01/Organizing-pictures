import { useState } from "react";
import { useFaceStore } from "../../stores/faceStore";
import { linkFaceToPersonAndUpdateEmbedding } from "../../services/database";
import { showWarning, showError } from "../../hooks";
import { PREVIEW } from "../../constants";
import type { Face, Person } from "../../types";

interface FaceTagModalProps {
  face: Face;
  imageSrc: string;
  onClose: () => void;
  onSave: () => void;
}

export function FaceTagModal({ face, imageSrc, onClose, onSave }: FaceTagModalProps) {
  const { people, addPerson } = useFaceStore();
  const [mode, setMode] = useState<"select" | "create">("select");
  const [newPersonName, setNewPersonName] = useState("");
  const [selectedPersonId, setSelectedPersonId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      let personId: number;

      if (mode === "create") {
        if (!newPersonName.trim()) {
          showWarning("이름을 입력해주세요.");
          setIsSubmitting(false);
          return;
        }
        personId = await addPerson(newPersonName.trim(), face.id);
      } else {
        if (!selectedPersonId) {
          showWarning("인물을 선택해주세요.");
          setIsSubmitting(false);
          return;
        }
        personId = selectedPersonId;
      }

      // 얼굴-인물 연결
      await linkFaceToPersonAndUpdateEmbedding(face.id, personId, face.embedding);

      onSave();
      onClose();
    } catch {
      showError("얼굴 태깅에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 얼굴 영역 크롭 미리보기용 스타일
  const previewSize = PREVIEW.FACE_SIZE;
  const scale = previewSize / Math.max(face.width, face.height);

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-[var(--ios-bg-primary)] dark:bg-[#2C2C2E] rounded-3xl p-6 max-w-md w-full mx-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-semibold text-[#1C1C1E] dark:text-white mb-5 text-center">
          얼굴 태그 지정
        </h2>

        {/* 얼굴 미리보기 - iOS 스타일 */}
        <div className="flex justify-center mb-5">
          <div
            className="relative overflow-hidden rounded-2xl ring-4 ring-[var(--ios-purple)]/30 shadow-lg"
            style={{ width: previewSize, height: previewSize }}
          >
            <img
              src={imageSrc}
              alt="face preview"
              className="absolute"
              style={{
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                left: -face.x * scale,
                top: -face.y * scale,
              }}
            />
          </div>
        </div>

        {/* iOS 세그먼트 컨트롤 */}
        <div className="ios-segment flex mb-5">
          <button
            className={`flex-1 ios-segment-btn ${
              mode === "select" ? "ios-segment-btn-active text-[var(--ios-purple)]" : "text-[var(--ios-gray-1)]"
            }`}
            onClick={() => setMode("select")}
          >
            기존 인물 선택
          </button>
          <button
            className={`flex-1 ios-segment-btn ${
              mode === "create" ? "ios-segment-btn-active text-[var(--ios-purple)]" : "text-[var(--ios-gray-1)]"
            }`}
            onClick={() => setMode("create")}
          >
            새 인물 등록
          </button>
        </div>

        {/* 기존 인물 선택 - iOS 리스트 스타일 */}
        {mode === "select" && (
          <div className="max-h-52 overflow-y-auto rounded-xl bg-[var(--ios-gray-6)] dark:bg-[var(--ios-gray-5)]">
            {people.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-[var(--ios-gray-1)] text-sm">
                  등록된 인물이 없습니다.<br />
                  새 인물을 등록해주세요.
                </p>
              </div>
            ) : (
              people.map((person: Person, index: number) => (
                <button
                  key={person.id}
                  onClick={() => setSelectedPersonId(person.id)}
                  className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-all duration-200
                              ${index !== people.length - 1 ? "border-b border-[var(--ios-gray-5)] dark:border-[var(--ios-gray-4)]" : ""}
                              ${selectedPersonId === person.id
                                ? "bg-[var(--ios-purple)]/10"
                                : "hover:bg-[var(--ios-gray-5)] dark:hover:bg-[var(--ios-gray-4)]"
                              }`}
                >
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                    selectedPersonId === person.id
                      ? "bg-[var(--ios-purple)] text-white"
                      : "bg-[var(--ios-gray-4)] dark:bg-[var(--ios-gray-3)]"
                  }`}>
                    👤
                  </span>
                  <span className={`flex-1 font-medium ${
                    selectedPersonId === person.id
                      ? "text-[var(--ios-purple)]"
                      : "text-[#1C1C1E] dark:text-white"
                  }`}>{person.name}</span>
                  <span className="text-xs text-[var(--ios-gray-1)] bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)] px-2 py-1 rounded-full">
                    {person.photo_count}장
                  </span>
                  {selectedPersonId === person.id && (
                    <span className="text-[var(--ios-purple)]">✓</span>
                  )}
                </button>
              ))
            )}
          </div>
        )}

        {/* 새 인물 등록 - iOS 스타일 */}
        {mode === "create" && (
          <div>
            <label className="block text-xs font-medium text-[var(--ios-gray-1)] uppercase tracking-wider mb-2">
              이름
            </label>
            <input
              type="text"
              value={newPersonName}
              onChange={(e) => setNewPersonName(e.target.value)}
              placeholder="인물 이름 입력"
              className="ios-input w-full"
              autoFocus
            />
          </div>
        )}

        {/* 버튼 - iOS 스타일 */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 ios-btn ios-btn-secondary"
          >
            취소
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || (mode === "select" && !selectedPersonId) || (mode === "create" && !newPersonName.trim())}
            className="flex-1 ios-btn bg-[var(--ios-purple)] text-white hover:opacity-90 disabled:opacity-50"
          >
            {isSubmitting ? "저장 중..." : "저장"}
          </button>
        </div>
      </div>
    </div>
  );
}
