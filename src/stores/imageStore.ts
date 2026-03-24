import { create } from "zustand";
import type { ImageWithTags, Category, OllamaStatus } from "../types";
import * as db from "../services/database";
import type { FolderInfo } from "../services/database";

interface ImageState {
  images: ImageWithTags[];
  categories: Category[];
  folders: FolderInfo[];
  selectedCategory: string | null;
  selectedPerson: number | null;
  selectedFolder: string | null;
  searchQuery: string;
  isLoading: boolean;
  ollamaStatus: OllamaStatus | null;
  analysisProgress: {
    current: number;
    total: number;
    isRunning: boolean;
  };

  // Actions
  loadImages: () => Promise<void>;
  loadCategories: () => Promise<void>;
  loadFolders: () => Promise<void>;
  setSelectedCategory: (category: string | null) => void;
  setSearchQuery: (query: string) => void;
  searchImages: (query: string) => Promise<void>;
  filterByCategory: (category: string) => Promise<void>;
  filterByPerson: (personId: number) => Promise<void>;
  filterByFolder: (folderPath: string) => Promise<void>;
  setOllamaStatus: (status: OllamaStatus) => void;
  setAnalysisProgress: (current: number, total: number, isRunning: boolean) => void;
  addImage: (image: ImageWithTags) => void;
  updateImageTags: (imageId: number, tags: string[], description: string) => void;
  toggleExcludeImage: (imageId: number) => Promise<void>;
}

export const useImageStore = create<ImageState>((set, get) => ({
  images: [],
  categories: [],
  folders: [],
  selectedCategory: null,
  selectedPerson: null,
  selectedFolder: null,
  searchQuery: "",
  isLoading: false,
  ollamaStatus: null,
  analysisProgress: {
    current: 0,
    total: 0,
    isRunning: false,
  },

  loadImages: async () => {
    set({
      isLoading: true,
      selectedCategory: null,
      selectedPerson: null,
      selectedFolder: null,
    });
    try {
      const images = await db.getAllImages();
      const imagesWithTags: ImageWithTags[] = images.map((img) => ({
        ...img,
        tags: [],
      }));
      set({ images: imagesWithTags, isLoading: false });
    } catch {
      set({ images: [], isLoading: false });
    }
  },

  loadCategories: async () => {
    const categories = await db.getAllCategories();
    set({ categories });
  },

  loadFolders: async () => {
    const folders = await db.getAllFolders();
    set({ folders });
  },

  setSelectedCategory: (category) => {
    set({ selectedCategory: category });
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query });
  },

  searchImages: async (query) => {
    set({ isLoading: true, searchQuery: query });
    try {
      if (!query.trim()) {
        await get().loadImages();
        return;
      }
      const images = await db.searchImages(query);
      set({ images });
    } finally {
      set({ isLoading: false });
    }
  },

  filterByCategory: async (category) => {
    set({ isLoading: true, selectedCategory: category, selectedPerson: null, selectedFolder: null });
    try {
      const images = await db.getImagesByCategory(category);
      set({ images, isLoading: false });
    } catch {
      set({ images: [], isLoading: false });
    }
  },

  filterByPerson: async (personId) => {
    set({ isLoading: true, selectedPerson: personId, selectedCategory: null, selectedFolder: null });
    try {
      const images = await db.getImagesByPerson(personId);
      set({ images, isLoading: false });
    } catch {
      set({ images: [], isLoading: false });
    }
  },

  filterByFolder: async (folderPath) => {
    set({ isLoading: true, selectedFolder: folderPath, selectedCategory: null, selectedPerson: null });
    try {
      const images = await db.getImagesByFolder(folderPath);
      set({ images, isLoading: false });
    } catch {
      set({ images: [], isLoading: false });
    }
  },

  setOllamaStatus: (status) => {
    set({ ollamaStatus: status });
  },

  setAnalysisProgress: (current, total, isRunning) => {
    set({
      analysisProgress: { current, total, isRunning },
    });
  },

  addImage: (image) => {
    set((state) => ({
      images: [image, ...state.images],
    }));
  },

  updateImageTags: (imageId, tags, description) => {
    set((state) => ({
      images: state.images.map((img) =>
        img.id === imageId ? { ...img, tags, description, is_analyzed: 1 } : img
      ),
    }));
  },

  toggleExcludeImage: async (imageId) => {
    const excluded = await db.toggleExcludeFromAnalysis(imageId);
    set((state) => ({
      images: state.images.map((img) =>
        img.id === imageId ? { ...img, excluded_from_analysis: excluded ? 1 : 0 } : img
      ),
    }));
  },
}));
