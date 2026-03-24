import { useRef, useState, useEffect } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { useFaceStore } from "../../stores/faceStore";
import { useImageStore } from "../../stores/imageStore";
import { useFaceLoader } from "../../hooks/useFaceLoader";
import { FaceTagModal } from "../faces/FaceTagModal";
import { FaceBox } from "./FaceBox";
import type { ImageWithTags, Face } from "../../types";

interface ImageViewerProps {
  image: ImageWithTags;
  onClose: () => void;
}

export function ImageViewer({ image, onClose }: ImageViewerProps) {
  const imageSrc = convertFileSrc(image.file_path);
  const { faces, refreshFaces } = useFaceLoader(image.id);
  const [selectedFace, setSelectedFace] = useState<Face | null>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });
  const [isExcluded, setIsExcluded] = useState(image.excluded_from_analysis === 1);
  const imageRef = useRef<HTMLImageElement>(null);
  const { loadPeople } = useFaceStore();
  const { toggleExcludeImage } = useImageStore();

  // 이미지 로드 완료 시 크기 계산
  const handleImageLoad = () => {
    if (imageRef.current) {
      setImageSize({
        width: image.width || imageRef.current.naturalWidth,
        height: image.height || imageRef.current.naturalHeight,
      });
      setDisplaySize({
        width: imageRef.current.clientWidth,
        height: imageRef.current.clientHeight,
      });
    }
  };

  // 창 크기 변경 시 재계산
  useEffect(() => {
    const handleResize = () => {
      if (imageRef.current) {
        setDisplaySize({
          width: imageRef.current.clientWidth,
          height: imageRef.current.clientHeight,
        });
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleFaceSaved = async () => {
    await refreshFaces();
    await loadPeople();
  };

  return (
    <div
      className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center ios-blur"
      onClick={onClose}
    >
      {/* iOS 스타일 닫기 버튼 */}
      <button
        className="absolute top-5 right-5 w-10 h-10 bg-white/10 hover:bg-white/20 backdrop-blur-md
                   rounded-full flex items-center justify-center transition-all duration-200 z-10"
        onClick={onClose}
      >
        <span className="text-white text-lg font-medium">✕</span>
      </button>

      <div
        className="max-w-[90vw] max-h-[90vh] flex gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 이미지와 얼굴 박스 */}
        <div className="relative rounded-2xl overflow-hidden shadow-2xl">
          <img
            ref={imageRef}
            src={imageSrc}
            alt={image.file_name}
            className="max-w-full max-h-[90vh] object-contain"
            onLoad={handleImageLoad}
          />

          {/* 얼굴 박스 오버레이 */}
          {displaySize.width > 0 && imageSize.width > 0 && faces.map(({ face, person }) => (
            <FaceBox
              key={face.id}
              face={face}
              person={person}
              imageWidth={imageSize.width}
              imageHeight={imageSize.height}
              displayWidth={displaySize.width}
              displayHeight={displaySize.height}
              onClick={() => setSelectedFace(face)}
            />
          ))}
        </div>

        {/* 정보 패널 - iOS 스타일 */}
        <div className="w-80 bg-[#1C1C1E]/95 backdrop-blur-xl rounded-2xl p-5 overflow-y-auto shadow-2xl">
          <h3 className="text-white font-semibold text-lg mb-5 truncate">{image.file_name}</h3>

          {image.description && (
            <div className="mb-5">
              <p className="text-[var(--ios-gray-1)] text-xs font-medium uppercase tracking-wider mb-2">설명</p>
              <p className="text-white text-sm leading-relaxed">{image.description}</p>
            </div>
          )}

          {image.tags && image.tags.length > 0 && (
            <div className="mb-5">
              <p className="text-[var(--ios-gray-1)] text-xs font-medium uppercase tracking-wider mb-2">태그</p>
              <div className="flex flex-wrap gap-2">
                {image.tags.map((tag, i) => (
                  <span
                    key={i}
                    className="px-3 py-1.5 bg-[var(--ios-blue)] rounded-full text-xs text-white font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 얼굴 정보 - iOS 리스트 스타일 */}
          {faces.length > 0 && (
            <div className="mb-5">
              <p className="text-[var(--ios-gray-1)] text-xs font-medium uppercase tracking-wider mb-2">
                인물 ({faces.length}명)
              </p>
              <div className="bg-[var(--ios-gray-5)]/20 rounded-xl overflow-hidden">
                {faces.map(({ face, person }, index) => (
                  <button
                    key={face.id}
                    onClick={() => setSelectedFace(face)}
                    className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-all duration-200
                                hover:bg-white/5 active:bg-white/10
                                ${index !== faces.length - 1 ? "border-b border-white/10" : ""}`}
                  >
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                      person
                        ? "bg-[var(--ios-green)]/20 text-[var(--ios-green)]"
                        : "bg-[var(--ios-purple)]/20 text-[var(--ios-purple)]"
                    }`}>
                      {person ? "👤" : "?"}
                    </span>
                    <span className={`font-medium ${
                      person ? "text-[var(--ios-green)]" : "text-[var(--ios-purple)]"
                    }`}>
                      {person ? person.name : "미지정"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* AI 분석 제외 토글 - iOS 스위치 스타일 */}
          <div className="mb-5">
            <button
              onClick={async () => {
                await toggleExcludeImage(image.id);
                setIsExcluded(!isExcluded);
              }}
              className={`w-full px-4 py-3 rounded-xl text-sm flex items-center gap-3 transition-all duration-200 ${
                isExcluded
                  ? "bg-[var(--ios-red)]/20 text-[var(--ios-red)]"
                  : "bg-[var(--ios-green)]/20 text-[var(--ios-green)]"
              }`}
            >
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${
                isExcluded ? "bg-[var(--ios-red)]/30" : "bg-[var(--ios-green)]/30"
              }`}>
                {isExcluded ? "🚫" : "✓"}
              </span>
              <span className="font-medium">{isExcluded ? "AI 분석 제외됨" : "AI 분석 대상"}</span>
            </button>
          </div>

          {/* 메타 정보 */}
          <div className="bg-[var(--ios-gray-5)]/20 rounded-xl p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-[var(--ios-gray-1)] text-xs">크기</span>
              <span className="text-white text-xs">{image.width} × {image.height}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ios-gray-1)] text-xs">용량</span>
              <span className="text-white text-xs">{(image.file_size / 1024 / 1024).toFixed(2)} MB</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ios-gray-1)] text-xs">폴더</span>
              <span className="text-white text-xs truncate max-w-[180px]" title={image.folder_path}>
                {image.folder_path}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 얼굴 태그 모달 */}
      {selectedFace && (
        <FaceTagModal
          face={selectedFace}
          imageSrc={imageSrc}
          onClose={() => setSelectedFace(null)}
          onSave={handleFaceSaved}
        />
      )}
    </div>
  );
}
