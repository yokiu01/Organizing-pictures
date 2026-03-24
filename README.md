# Photo Classifier

로컬 AI를 활용한 사진 분류 및 얼굴 인식 데스크톱 앱입니다.

![Photo Classifier](https://img.shields.io/badge/version-0.1.0-blue)
![Tauri](https://img.shields.io/badge/Tauri-2.0-orange)
![React](https://img.shields.io/badge/React-19-blue)

## 주요 기능

### 1. 이미지 스캔 및 관리
- 로컬 폴더 스캔하여 이미지 자동 수집
- 지원 포맷: JPG, JPEG, PNG, GIF, WEBP, BMP, TIFF, HEIC
- 중복 이미지 자동 감지 (SHA-256 해시 기반)
- 폴더별 이미지 분류 및 필터링
- 가상 스크롤링으로 대용량 갤러리 지원

### 2. AI 이미지 분석 (Ollama)
- Ollama의 비전 모델(LLaVA 등)을 활용한 이미지 분석
- 자동 카테고리 분류:
  - 풍경, 음식, 인물, 동물, 문서, 스크린샷
  - 셀카, 여행, 이벤트, 예술, 밈, 기타
- 자동 태그 생성 및 한국어 설명 생성
- 사용자 정의 태그 목록으로 분석 제한 가능
- 특정 이미지 분석 제외 기능

### 3. 얼굴 인식 (DeepFace)
- ArcFace 모델 기반 고정밀 얼굴 감지
- RetinaFace 백엔드로 정확한 얼굴 위치 검출
- 인물별 사진 자동 분류
- 유사도 기반 자동 태그 (68% 이상) / 확인 필요 (55-68%)
- 새로운 인물 등록 및 관리

### 4. 검색 및 필터링
- 파일명, 태그, 설명으로 이미지 검색
- 카테고리별 필터링
- 인물별 필터링
- 폴더별 필터링

## 기술 스택

### Frontend
| 기술 | 버전 | 용도 |
|------|------|------|
| React | 19 | UI 프레임워크 |
| TypeScript | 5.8 | 타입 안전성 |
| Tailwind CSS | 4 | 스타일링 (iOS 디자인) |
| Zustand | 5 | 상태 관리 |
| TanStack Virtual | 3 | 가상 스크롤링 |
| react-hot-toast | 2 | Toast 알림 |

### Backend (Tauri/Rust)
| 기술 | 버전 | 용도 |
|------|------|------|
| Tauri | 2 | 데스크톱 앱 프레임워크 |
| SQLite | - | 로컬 데이터베이스 |
| image | 0.25 | 이미지 처리 |
| reqwest | 0.12 | HTTP 클라이언트 |

### AI/ML
| 기술 | 용도 |
|------|------|
| Ollama | 로컬 LLM 서버 |
| LLaVA | 비전-언어 모델 |
| DeepFace | 얼굴 인식 라이브러리 |
| ArcFace | 얼굴 임베딩 모델 |

## 시스템 요구사항

### 지원 운영체제
| OS | 최소 버전 | 비고 |
|----|----------|------|
| Windows | 10 (1803+) | x64 |
| macOS | 10.15 (Catalina) | Intel / Apple Silicon |
| Linux | Ubuntu 18.04+ | glibc 2.31+, webkit2gtk 필요 |

### 하드웨어 요구사항
| 항목 | 최소 | 권장 |
|------|------|------|
| RAM | 4GB | 8GB+ |
| 디스크 | 2GB | 5GB+ (AI 모델 포함) |
| GPU | - | CUDA 지원 GPU (AI 가속용) |

### 소프트웨어 요구사항
| 소프트웨어 | 버전 | 용도 |
|-----------|------|------|
| Node.js | 18+ | 프론트엔드 빌드 |
| Rust | stable (최신) | 백엔드 빌드 |
| Python | 3.8+ | 얼굴 인식 (선택) |
| Ollama | 최신 | AI 이미지 분석 (선택) |

> **참고**: Python과 Ollama는 해당 기능을 사용할 때만 필요합니다.

## 설치 방법

### 1. 프로젝트 클론
```bash
git clone <repository-url>
cd photo-classifier
```

### 2. 의존성 설치
```bash
# Node.js 의존성
npm install

# Python 의존성 (얼굴 인식)
pip install deepface tensorflow numpy
```

### 3. Ollama 설치 (AI 분석용)
```bash
# Ollama 설치 (https://ollama.ai)
# 설치 후 비전 모델 다운로드
ollama pull llava:7b
```

### 4. 개발 서버 실행
```bash
npm run tauri dev
```

### 5. 프로덕션 빌드
```bash
npm run tauri build
```

## 사용 방법

### 이미지 추가
1. **폴더 스캔** 버튼 클릭
2. 이미지가 있는 폴더 선택
3. 자동으로 이미지 목록에 추가

### AI 분석
1. Ollama 실행 확인 (사이드바에서 녹색 표시)
2. **AI 분석** 버튼 클릭
3. 모든 미분석 이미지 자동 분석

### 얼굴 분석
1. Python/DeepFace 설치 확인
2. **얼굴 분석** 버튼 클릭
3. 이미지에서 인물 자동 감지
4. 이미지 클릭 → 얼굴 박스 클릭 → 인물 태그

### 태그 관리
1. 사이드바 **태그 관리** 버튼 클릭
2. 사용자 정의 태그 추가/삭제
3. AI가 등록된 태그만 사용하여 분류

## 프로젝트 구조

```
photo-classifier/
├── src/                          # React 프론트엔드
│   ├── assets/                   # 정적 에셋
│   │   └── react.svg
│   ├── components/               # UI 컴포넌트
│   │   ├── faces/                # 얼굴 관련
│   │   │   └── FaceTagModal.tsx  # 얼굴 태그 모달
│   │   ├── gallery/              # 갤러리 관련
│   │   │   ├── ImageGrid.tsx     # 이미지 그리드 (메인)
│   │   │   ├── ImageCard.tsx     # 이미지 카드 컴포넌트
│   │   │   ├── ImageViewer.tsx   # 이미지 상세 뷰어
│   │   │   └── FaceBox.tsx       # 얼굴 박스 오버레이
│   │   ├── search/               # SearchBar.tsx - 검색바
│   │   ├── sidebar/              # Sidebar.tsx - 사이드바
│   │   └── tags/                 # TagManager.tsx - 태그 관리
│   ├── constants/                # 상수 정의
│   │   └── index.ts              # GRID, PREVIEW, CATEGORIES 등
│   ├── hooks/                    # 커스텀 훅
│   │   ├── index.ts              # re-export
│   │   ├── useFaceLoader.ts      # 얼굴 데이터 로딩
│   │   ├── useProgressLoop.ts    # 진행률 루프 처리
│   │   └── useToast.ts           # Toast 알림 유틸리티
│   ├── services/                 # 서비스 레이어
│   │   └── database/             # SQLite 데이터베이스 (모듈화)
│   │       ├── index.ts          # re-export
│   │       ├── connection.ts     # DB 연결 및 스키마
│   │       ├── imageDb.ts        # 이미지 CRUD
│   │       ├── tagDb.ts          # 태그 관련
│   │       ├── faceDb.ts         # 얼굴 인식 관련
│   │       ├── folderDb.ts       # 폴더 관련
│   │       └── analysisDb.ts     # AI 분석 관련
│   ├── stores/                   # Zustand 상태 관리
│   │   ├── faceStore.ts          # 얼굴 인식 상태
│   │   └── imageStore.ts         # 이미지 상태
│   ├── types/                    # TypeScript 타입 정의
│   │   └── index.ts
│   ├── App.css                   # 앱 스타일
│   ├── App.tsx                   # 메인 앱 컴포넌트
│   ├── index.css                 # 글로벌 스타일 (iOS 테마)
│   ├── main.tsx                  # 앱 진입점
│   └── vite-env.d.ts             # Vite 타입 정의
├── src-tauri/                    # Rust 백엔드
│   ├── icons/                    # 앱 아이콘 (Windows/Mac/Linux)
│   ├── python/                   # Python 사이드카
│   │   ├── face_recognition_sidecar.py  # DeepFace 얼굴 인식
│   │   └── requirements.txt      # Python 의존성
│   ├── src/
│   │   ├── lib.rs                # Tauri 명령어 (스캔, 분석, 얼굴인식)
│   │   └── main.rs               # 앱 진입점
│   ├── build.rs                  # Rust 빌드 스크립트
│   └── Cargo.toml                # Rust 의존성
├── public/                       # 정적 파일 (Vite)
├── dist/                         # 빌드 출력
├── index.html                    # HTML 진입점
├── package.json                  # Node.js 의존성
├── postcss.config.js             # PostCSS 설정
├── tailwind.config.js            # Tailwind CSS 설정
├── tsconfig.json                 # TypeScript 설정
├── tsconfig.node.json            # TypeScript Node 설정
├── vite.config.ts                # Vite 설정
└── README.md
```

## 아키텍처

### 코드 구조 원칙
- **모듈화**: 단일 책임 원칙에 따라 파일당 하나의 역할
- **파일 크기**: 200-400줄 권장, 최대 800줄 제한
- **함수 크기**: 50줄 이하 권장
- **상수 관리**: `constants/index.ts`에서 중앙 관리

### 주요 모듈

| 모듈 | 파일 수 | 설명 |
|------|---------|------|
| `database/` | 7개 | DB 연결, 이미지/태그/얼굴/폴더/분석 CRUD |
| `gallery/` | 4개 | 그리드, 카드, 뷰어, 얼굴박스 컴포넌트 |
| `hooks/` | 4개 | 재사용 가능한 커스텀 훅 |
| `stores/` | 2개 | Zustand 상태 관리 |

## 데이터베이스 스키마

### 주요 테이블
| 테이블 | 설명 |
|--------|------|
| `images` | 이미지 메타데이터 (경로, 해시, 크기 등) |
| `categories` | 분류 카테고리 (12종) |
| `tags` | 태그 정보 |
| `image_tags` | 이미지-태그 연결 |
| `ai_analysis` | AI 분석 결과 (설명, 원본 응답) |
| `faces` | 감지된 얼굴 정보 (위치, 임베딩) |
| `people` | 등록된 인물 |
| `face_people` | 얼굴-인물 매핑 (상태: confirmed/pending/rejected) |
| `user_tags` | 사용자 정의 태그 |

## 문제 해결

### Ollama 연결 안됨
```bash
# 터미널에서 Ollama 서버 실행
ollama serve

# 비전 모델 설치 (처음 한 번)
ollama pull llava:7b
# 또는 더 정확한 모델
ollama pull llava:13b
```

### 얼굴 인식 사용 불가
```bash
# DeepFace 설치
pip install deepface

# TensorFlow 설치 (자동 설치되지 않는 경우)
pip install tensorflow

# GPU 사용 시 (선택)
pip install tensorflow-gpu
```

### 빌드 오류
```bash
# Rust 업데이트
rustup update stable

# 캐시 정리 후 재빌드
cargo clean
npm run tauri build
```

### Windows에서 Python 경로 문제
Python이 PATH에 등록되어 있는지 확인:
```bash
python --version
# 또는
py --version
```

## 스크린샷

### 메인 화면
- iOS 스타일의 깔끔한 UI
- 사이드바: AI 상태, 카테고리, 인물, 폴더 필터
- 갤러리: 가상 스크롤링으로 대용량 지원

### 이미지 뷰어
- 전체 화면 이미지 보기
- 얼굴 박스 오버레이
- 태그 및 설명 표시
- AI 분석 제외 토글

### 태그 관리
- 사용자 정의 태그 추가/삭제
- 카테고리별 분류
- 일괄 추가 지원

## 개발 명령어

```bash
# 개발 서버 (핫 리로드)
npm run tauri dev

# 타입 체크
npx tsc --noEmit

# 프론트엔드 빌드
npm run build

# 프로덕션 빌드 (Tauri 앱)
npm run tauri build

# Vite 프리뷰
npm run preview
```

## 코드 품질

### 코딩 스타일
| 항목 | 규칙 |
|------|------|
| 파일 크기 | 최대 800줄 (권장 200-400줄) |
| 함수 크기 | 최대 50줄 |
| 중첩 깊이 | 최대 4단계 |
| 네이밍 | camelCase (변수/함수), PascalCase (컴포넌트) |

### 보안 규칙
- API 키, 비밀번호 하드코딩 금지
- 사용자 입력 검증 필수
- 에러 메시지에 민감 정보 노출 금지
- SQL 쿼리에 파라미터 바인딩 사용

### 사용된 패턴
- **Toast 알림**: `react-hot-toast`를 통한 사용자 피드백
- **커스텀 훅**: `useFaceLoader`, `useProgressLoop` 등 로직 재사용
- **모듈화된 DB**: 기능별로 분리된 데이터베이스 함수
- **상수 중앙화**: `constants/index.ts`에서 관리

## 프라이버시 및 보안

### 완전한 로컬 처리
Photo Classifier는 **모든 데이터를 로컬에서만 처리**합니다.

| 기능 | 처리 위치 | 외부 전송 |
|------|----------|----------|
| 이미지 스캔 | 로컬 | ❌ 없음 |
| AI 분석 (Ollama) | 로컬 | ❌ 없음 |
| 얼굴 인식 (DeepFace) | 로컬 | ❌ 없음 |
| 데이터베이스 | 로컬 SQLite | ❌ 없음 |

### 데이터 저장
- **이미지 파일**: 원본 위치 그대로 유지 (복사/이동 없음)
- **메타데이터**: `%APPDATA%/photo-classifier/` (Windows) 또는 `~/Library/Application Support/photo-classifier/` (macOS)에 저장
- **AI 모델**: Ollama 기본 경로에 저장 (`~/.ollama/models/`)

### 인터넷 연결
- **필요 없음**: 앱 실행 및 모든 기능에 인터넷 연결 불필요
- **예외**: Ollama 모델 최초 다운로드 시에만 인터넷 필요

> 💡 클라우드 기반 AI 서비스와 달리, 민감한 사진이 외부로 유출될 걱정 없이 안전하게 사용할 수 있습니다.

## 라이선스

MIT License

## 기여

이슈 및 PR 환영합니다.

---

Made with Tauri + React + Rust
