import { useState, useCallback } from "react";
import { useImageStore } from "../../stores/imageStore";

export function SearchBar() {
  const { searchQuery, searchImages } = useImageStore();
  const [localQuery, setLocalQuery] = useState(searchQuery);

  const handleSearch = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      await searchImages(localQuery);
    },
    [localQuery, searchImages]
  );

  const handleClear = useCallback(async () => {
    setLocalQuery("");
    await searchImages("");
  }, [searchImages]);

  return (
    <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
      <input
        type="text"
        value={localQuery}
        onChange={(e) => setLocalQuery(e.target.value)}
        placeholder="이미지 검색... (파일명, 태그, 설명)"
        className="w-full px-4 py-3 pl-11 pr-11 border-0 rounded-xl
                   bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)]
                   text-[#1C1C1E] dark:text-white
                   placeholder:text-[var(--ios-gray-2)]
                   focus:outline-none focus:ring-2 focus:ring-[var(--ios-blue)]/50
                   transition-all duration-200"
      />
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ios-gray-2)]">
        🔍
      </span>
      {localQuery && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full
                     bg-[var(--ios-gray-3)] dark:bg-[var(--ios-gray-2)]
                     flex items-center justify-center
                     text-white text-xs font-bold
                     hover:bg-[var(--ios-gray-2)] dark:hover:bg-[var(--ios-gray-1)]
                     transition-colors duration-200"
        >
          ✕
        </button>
      )}
    </form>
  );
}
