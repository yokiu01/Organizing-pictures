import { useState } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import type { ImageWithTags } from "../../types";

interface ImageCardProps {
  image: ImageWithTags;
  onClick: () => void;
}

export function ImageCard({ image, onClick }: ImageCardProps) {
  const [imageError, setImageError] = useState(false);
  const imageSrc = convertFileSrc(image.file_path);

  return (
    <div
      onClick={onClick}
      className="relative group cursor-pointer rounded-2xl overflow-hidden bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)] aspect-square
                 shadow-sm hover:shadow-lg transition-all duration-300 active:scale-[0.98]"
    >
      {!imageError ? (
        <img
          src={imageSrc}
          alt={image.file_name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-[var(--ios-gray-2)]">
          <span className="text-4xl">🖼️</span>
        </div>
      )}

      {/* 호버 오버레이 - iOS 블러 스타일 */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent
                      opacity-0 group-hover:opacity-100 transition-all duration-300
                      flex flex-col justify-end p-3">
        <p className="text-white text-sm font-medium truncate drop-shadow-sm">{image.file_name}</p>
        {image.tags && image.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {image.tags.slice(0, 3).map((tag, i) => (
              <span
                key={i}
                className="px-2 py-0.5 bg-white/25 backdrop-blur-sm rounded-full text-xs text-white font-medium"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 상태 표시 - iOS 배지 스타일 */}
      <div className="absolute top-2 right-2 flex gap-1.5">
        {image.excluded_from_analysis === 1 && (
          <div className="w-6 h-6 bg-[var(--ios-red)] rounded-full flex items-center justify-center shadow-lg" title="분석 제외됨">
            <span className="text-white text-xs font-bold">✕</span>
          </div>
        )}
        {image.is_analyzed === 0 && image.excluded_from_analysis !== 1 && (
          <div className="w-3 h-3 bg-[var(--ios-yellow)] rounded-full shadow-lg ring-2 ring-white/50" title="미분석" />
        )}
      </div>
    </div>
  );
}
