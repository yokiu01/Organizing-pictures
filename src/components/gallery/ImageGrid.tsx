import { useVirtualizer } from "@tanstack/react-virtual";
import { useRef, useState } from "react";
import { useImageStore } from "../../stores/imageStore";
import { ImageCard } from "./ImageCard";
import { ImageViewer } from "./ImageViewer";
import { GRID } from "../../constants";
import type { ImageWithTags } from "../../types";

export function ImageGrid() {
  const {
    images,
    isLoading,
    selectedCategory,
    selectedPerson,
    selectedFolder,
    loadImages,
    setSelectedCategory
  } = useImageStore();

  const parentRef = useRef<HTMLDivElement>(null);
  const [selectedImage, setSelectedImage] = useState<ImageWithTags | null>(null);

  const rowCount = Math.ceil(images.length / GRID.COLUMNS);

  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => GRID.ROW_HEIGHT,
    overscan: GRID.OVERSCAN,
  });

  const handleBackToAll = async () => {
    setSelectedCategory(null);
    await loadImages();
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[var(--ios-bg-secondary)]">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 relative">
            <div className="absolute inset-0 rounded-full border-3 border-[var(--ios-gray-4)]"></div>
            <div className="absolute inset-0 rounded-full border-3 border-[var(--ios-blue)] border-t-transparent animate-spin"></div>
          </div>
          <p className="text-[var(--ios-gray-1)] font-medium">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (images.length === 0) {
    const isFiltered = selectedCategory !== null || selectedPerson !== null || selectedFolder !== null;
    const filterName = selectedCategory || selectedFolder || "선택된 인물";
    return (
      <div className="flex-1 flex items-center justify-center bg-[var(--ios-bg-secondary)]">
        <div className="text-center ios-card p-10 mx-4 max-w-sm">
          <div className="w-20 h-20 mx-auto mb-4 bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)] rounded-full flex items-center justify-center">
            <span className="text-4xl">{isFiltered ? "🔍" : "📷"}</span>
          </div>
          <p className="text-lg font-semibold text-[#1C1C1E] dark:text-white mb-2">
            {isFiltered ? "검색 결과가 없습니다" : "이미지가 없습니다"}
          </p>
          <p className="text-sm text-[var(--ios-gray-1)] mb-5">
            {isFiltered
              ? `"${filterName}"에 해당하는 이미지가 없습니다`
              : "폴더를 스캔하여 이미지를 추가하세요"}
          </p>
          {isFiltered && (
            <button
              onClick={handleBackToAll}
              className="ios-btn ios-btn-primary w-full"
            >
              전체 사진 보기
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div ref={parentRef} className="flex-1 overflow-auto p-4">
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            position: "relative",
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const startIndex = virtualRow.index * GRID.COLUMNS;
            const rowImages = images.slice(startIndex, startIndex + GRID.COLUMNS);

            return (
              <div
                key={virtualRow.key}
                className="absolute w-full grid grid-cols-4 gap-3"
                style={{
                  transform: `translateY(${virtualRow.start}px)`,
                  height: `${virtualRow.size}px`,
                }}
              >
                {rowImages.map((image) => (
                  <ImageCard
                    key={image.id}
                    image={image}
                    onClick={() => setSelectedImage(image)}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {selectedImage && (
        <ImageViewer
          image={selectedImage}
          onClose={() => setSelectedImage(null)}
        />
      )}
    </>
  );
}
