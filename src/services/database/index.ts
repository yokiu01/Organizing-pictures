// 연결 관리
export { initDatabase, getDatabase } from "./connection";

// 이미지 관련
export {
  insertImage,
  getImageByHash,
  getAllImages,
  getUnanalyzedImages,
  markImageAnalyzed,
  searchImages,
  toggleExcludeFromAnalysis,
  setExcludeFromAnalysis,
  setExcludeFromAnalysisBulk,
  getUnanalyzedImagesExcludingExcluded,
  getImagesWithoutFaces,
} from "./imageDb";

// 태그 관련
export {
  getOrCreateTag,
  addTagToImage,
  suggestTags,
  createUserTag,
  getAllUserTags,
  deleteUserTag,
  getUserTagNames,
  createUserTagsBulk,
} from "./tagDb";

// 얼굴 관련
export {
  insertFace,
  getFacesByImageId,
  createPerson,
  getAllPeople,
  updatePerson,
  deletePerson,
  updatePersonEmbedding,
  linkFaceToPerson,
  confirmFacePerson,
  rejectFacePerson,
  getPendingFaces,
  getAllPersonEmbeddings,
  getImagesByPerson,
  linkFaceToPersonAndUpdateEmbedding,
  getFaceWithPerson,
} from "./faceDb";

// 폴더 관련
export {
  getAllFolders,
  getImagesByFolder,
  getImagesByFolderRecursive,
  setFolderExcluded,
} from "./folderDb";
export type { FolderInfo } from "./folderDb";

// 분석 관련
export {
  saveAnalysis,
  getAllCategories,
  getCategoryByName,
  getImagesByCategory,
  getStats,
} from "./analysisDb";
