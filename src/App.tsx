import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { Sidebar } from "./components/sidebar/Sidebar";
import { ImageGrid } from "./components/gallery/ImageGrid";
import { SearchBar } from "./components/search/SearchBar";
import { useImageStore } from "./stores/imageStore";
import { useFaceStore } from "./stores/faceStore";
import { Toaster, showWarning, showError, showInfo } from "./hooks";
import * as db from "./services/database";
import type { ImageInfo, OllamaStatus, AnalysisResult } from "./types";

function App() {
  const {
    loadImages,
    loadCategories,
    loadFolders,
    setOllamaStatus,
    setAnalysisProgress,
    ollamaStatus,
    addImage,
    updateImageTags,
  } = useImageStore();

  const {
    loadPeople,
    checkFaceRecognition,
    detectFacesInImage,
    processNewFaces,
    loadPendingCount,
    faceRecognitionStatus,
    setProcessingProgress,
    setIsProcessing,
  } = useFaceStore();

  const [isScanning, setIsScanning] = useState(false);
  const [stats, setStats] = useState({ totalImages: 0, analyzedImages: 0, totalTags: 0, totalPeople: 0 });

  // 초기화
  useEffect(() => {
    const init = async () => {
      try {
        await db.initDatabase();
        await loadCategories();
        await loadImages();
        await loadFolders();
        await checkOllama();
        await checkFaceRecognition();
        await loadPeople();
        await loadPendingCount();
        await updateStats();
      } catch {
        showError("앱 초기화에 실패했습니다.");
      }
    };
    init();
  }, []);

  const updateStats = async () => {
    const newStats = await db.getStats();
    setStats(newStats);
  };

  // Ollama 상태 확인
  const checkOllama = async () => {
    try {
      const status: OllamaStatus = await invoke("check_ollama");
      setOllamaStatus(status);
    } catch {
      setOllamaStatus({ running: false, models: [] });
    }
  };

  // 폴더 선택 및 스캔
  const handleScanFolder = async () => {
    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: "이미지 폴더 선택",
      });

      if (!selected) return;

      setIsScanning(true);
      const folderPath = selected as string;

      // 폴더 스캔
      const scannedImages: ImageInfo[] = await invoke("scan_folder", {
        folderPath,
      });

      // 데이터베이스에 저장
      for (const img of scannedImages) {
        const existing = await db.getImageByHash(img.hash);
        if (!existing) {
          const id = await db.insertImage({
            file_path: img.path,
            file_name: img.name,
            file_hash: img.hash,
            file_size: img.size,
            width: img.width,
            height: img.height,
          });

          if (id > 0) {
            addImage({
              id,
              file_path: img.path,
              file_name: img.name,
              file_hash: img.hash,
              file_size: img.size,
              width: img.width,
              height: img.height,
              imported_at: new Date().toISOString(),
              is_analyzed: 0,
              tags: [],
            });
          }
        }
      }

      await loadImages();
      await loadFolders();
      await updateStats();
      showInfo(`${scannedImages.length}개 이미지를 스캔했습니다.`);
    } catch {
      showError("폴더 스캔에 실패했습니다.");
    } finally {
      setIsScanning(false);
    }
  };

  // AI 분석 시작
  const handleStartAnalysis = async () => {
    if (!ollamaStatus?.running) {
      showWarning("Ollama가 실행되고 있지 않습니다. Ollama를 먼저 시작해주세요.");
      return;
    }

    const model = ollamaStatus.models.find(
      (m) => m.includes("llava") || m.includes("qwen") || m.includes("vision")
    );

    if (!model) {
      showWarning("비전 모델이 설치되어 있지 않습니다.\n'ollama pull llava:7b' 명령으로 모델을 설치해주세요.");
      return;
    }

    const unanalyzed = await db.getUnanalyzedImagesExcludingExcluded();
    if (unanalyzed.length === 0) {
      showInfo("분석할 이미지가 없습니다.");
      return;
    }

    // 사용자 태그 목록 가져오기
    const userTags = await db.getUserTagNames();

    setAnalysisProgress(0, unanalyzed.length, true);

    for (let i = 0; i < unanalyzed.length; i++) {
      const image = unanalyzed[i];
      setAnalysisProgress(i + 1, unanalyzed.length, true);

      try {
        const result: AnalysisResult = await invoke("analyze_image", {
          imagePath: image.file_path,
          model,
          userTags: userTags.length > 0 ? userTags : null,
        });

        // 카테고리 가져오기
        const category = await db.getCategoryByName(result.category);

        // 태그 저장
        for (const tagName of result.tags) {
          const tagId = await db.getOrCreateTag(tagName, category?.id);
          await db.addTagToImage(image.id, tagId, result.confidence);
        }

        // 분석 결과 저장
        await db.saveAnalysis(
          image.id,
          model,
          JSON.stringify(result),
          result.description
        );

        // 이미지 분석 완료 표시
        await db.markImageAnalyzed(image.id);

        // UI 업데이트
        updateImageTags(image.id, result.tags, result.description);
      } catch {
        // 개별 이미지 분석 실패 시 계속 진행
      }
    }

    setAnalysisProgress(0, 0, false);
    await updateStats();
  };

  // 얼굴 분석 시작
  const handleFaceAnalysis = async () => {
    if (!faceRecognitionStatus?.available) {
      showWarning("얼굴 인식이 사용 불가능합니다. Python과 DeepFace가 설치되어 있는지 확인해주세요.");
      return;
    }

    const imagesWithoutFaces = await db.getImagesWithoutFaces();
    if (imagesWithoutFaces.length === 0) {
      showInfo("분석할 이미지가 없습니다.");
      return;
    }

    setIsProcessing(true);
    setProcessingProgress(0, imagesWithoutFaces.length);

    for (let i = 0; i < imagesWithoutFaces.length; i++) {
      const image = imagesWithoutFaces[i];
      setProcessingProgress(i + 1, imagesWithoutFaces.length);

      try {
        const faces = await detectFacesInImage(image.file_path, image.id);
        if (faces.length > 0) {
          await processNewFaces(faces);
        }
      } catch {
        // 개별 이미지 얼굴 감지 실패 시 계속 진행
      }
    }

    setIsProcessing(false);
    await loadPeople();
    await loadPendingCount();
    await updateStats();
  };

  return (
    <div className="flex h-screen bg-[var(--ios-bg-secondary)]">
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
        }}
      />
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-hidden">
        {/* iOS 스타일 헤더 */}
        <header className="ios-blur bg-white/80 dark:bg-[#1C1C1E]/80 border-b border-[var(--ios-gray-4)] dark:border-[var(--ios-gray-5)]">
          <div className="flex items-center justify-between px-5 py-3">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-semibold text-[#1C1C1E] dark:text-white tracking-tight">
                Photo Classifier
              </h1>
              <div className="flex items-center gap-2 text-sm text-[var(--ios-gray-1)]">
                <span className="bg-[var(--ios-gray-5)] dark:bg-[var(--ios-gray-4)] px-2.5 py-1 rounded-full">
                  {stats.totalImages}장
                </span>
                <span className="bg-[var(--ios-blue)]/10 text-[var(--ios-blue)] px-2.5 py-1 rounded-full">
                  분석 {stats.analyzedImages}장
                </span>
                <span className="bg-[var(--ios-purple)]/10 text-[var(--ios-purple)] px-2.5 py-1 rounded-full">
                  인물 {stats.totalPeople}명
                </span>
              </div>
            </div>

            <SearchBar />

            <div className="flex items-center gap-2">
              <button
                onClick={handleScanFolder}
                disabled={isScanning}
                className="ios-btn ios-btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isScanning ? (
                  <>
                    <span className="animate-spin">⟳</span>
                    스캔 중...
                  </>
                ) : (
                  <>
                    <span>📁</span>
                    폴더 스캔
                  </>
                )}
              </button>

              <button
                onClick={handleStartAnalysis}
                disabled={!ollamaStatus?.running || stats.totalImages === stats.analyzedImages}
                className="ios-btn bg-[var(--ios-green)] text-white hover:opacity-90 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>🤖</span>
                AI 분석
              </button>

              <button
                onClick={handleFaceAnalysis}
                disabled={!faceRecognitionStatus?.available}
                className="ios-btn bg-[var(--ios-purple)] text-white hover:opacity-90 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>👤</span>
                얼굴 분석
              </button>

              <button
                onClick={async () => {
                  await checkOllama();
                  await checkFaceRecognition();
                }}
                className="ios-btn ios-btn-secondary w-10 h-10 flex items-center justify-center !p-0"
                title="상태 새로고침"
              >
                ↻
              </button>
            </div>
          </div>
        </header>

        {/* 갤러리 */}
        <ImageGrid />
      </main>
    </div>
  );
}

export default App;
