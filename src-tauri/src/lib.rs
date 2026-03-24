use serde::{Deserialize, Serialize};
use sha2::{Sha256, Digest};
use std::fs;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::io::{Write, BufRead, BufReader};
use walkdir::WalkDir;
use base64::{Engine as _, engine::general_purpose};

#[derive(Debug, Serialize, Deserialize)]
pub struct ImageInfo {
    pub path: String,
    pub name: String,
    pub hash: String,
    pub size: u64,
    pub width: Option<u32>,
    pub height: Option<u32>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct OllamaStatus {
    pub running: bool,
    pub models: Vec<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct AnalysisResult {
    pub category: String,
    pub tags: Vec<String>,
    pub description: String,
    pub confidence: f32,
}

// 얼굴 인식 관련 타입
#[derive(Debug, Serialize, Deserialize)]
pub struct FaceLocation {
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DetectedFace {
    pub location: FaceLocation,
    pub embedding: String,
    pub confidence: f32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct FaceDetectionResult {
    pub success: bool,
    pub faces: Vec<DetectedFace>,
    pub count: i32,
    pub error: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct KnownEmbedding {
    pub person_id: i32,
    pub embedding: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct FaceCompareResult {
    pub success: bool,
    pub status: String,
    pub person_id: Option<i32>,
    pub similarity: f32,
    pub raw_similarity: Option<f32>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct FaceRecognitionStatus {
    pub available: bool,
    pub model: Option<String>,
    pub error: Option<String>,
}

// 이미지 파일 확장자 확인
fn is_image_file(path: &PathBuf) -> bool {
    let extensions = ["jpg", "jpeg", "png", "gif", "webp", "bmp", "tiff", "heic"];
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| extensions.contains(&ext.to_lowercase().as_str()))
        .unwrap_or(false)
}

// 파일 해시 계산
fn calculate_hash(path: &PathBuf) -> Result<String, String> {
    let bytes = fs::read(path).map_err(|e| e.to_string())?;
    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    let result = hasher.finalize();
    Ok(format!("{:x}", result))
}

// 폴더 스캔하여 이미지 목록 반환
#[tauri::command]
async fn scan_folder(folder_path: String) -> Result<Vec<ImageInfo>, String> {
    let mut images = Vec::new();

    for entry in WalkDir::new(&folder_path)
        .follow_links(true)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        let path = entry.path().to_path_buf();

        if path.is_file() && is_image_file(&path) {
            let metadata = fs::metadata(&path).map_err(|e| e.to_string())?;
            let hash = calculate_hash(&path)?;

            // 이미지 크기 가져오기 (선택적)
            let (width, height) = match image::image_dimensions(&path) {
                Ok((w, h)) => (Some(w), Some(h)),
                Err(_) => (None, None),
            };

            images.push(ImageInfo {
                path: path.to_string_lossy().to_string(),
                name: path.file_name()
                    .map(|n| n.to_string_lossy().to_string())
                    .unwrap_or_default(),
                hash,
                size: metadata.len(),
                width,
                height,
            });
        }
    }

    Ok(images)
}

// Ollama 상태 확인
#[tauri::command]
async fn check_ollama() -> Result<OllamaStatus, String> {
    let client = reqwest::Client::new();

    match client.get("http://localhost:11434/api/tags")
        .send()
        .await
    {
        Ok(response) => {
            if response.status().is_success() {
                let body: serde_json::Value = response.json().await
                    .map_err(|e| e.to_string())?;

                let models = body["models"]
                    .as_array()
                    .map(|arr| {
                        arr.iter()
                            .filter_map(|m| m["name"].as_str().map(String::from))
                            .collect()
                    })
                    .unwrap_or_default();

                Ok(OllamaStatus { running: true, models })
            } else {
                Ok(OllamaStatus { running: false, models: vec![] })
            }
        }
        Err(_) => Ok(OllamaStatus { running: false, models: vec![] }),
    }
}

// Ollama로 이미지 분석
#[tauri::command]
async fn analyze_image(
    image_path: String,
    model: String,
    user_tags: Option<Vec<String>>,
) -> Result<AnalysisResult, String> {
    let client = reqwest::Client::new();

    // 이미지 읽기 및 base64 인코딩
    let image_bytes = fs::read(&image_path).map_err(|e| e.to_string())?;
    let base64_image = general_purpose::STANDARD.encode(&image_bytes);

    // 사용자 태그 여부에 따라 다른 프롬프트 사용
    let prompt = if let Some(tags) = &user_tags {
        if !tags.is_empty() {
            let tags_str = tags.join(", ");
            format!(
                r#"Analyze this image. Select tags ONLY from this list: [{}]

Rules:
1. Only use tags from the provided list above
2. Do not create new tags
3. If no tags match, use empty array
4. Select all matching tags (can be multiple or zero)

Respond with ONLY a JSON object (no markdown, no explanation):
{{"category": "one of: landscape, food, people, animal, document, screenshot, selfie, travel, event, art, meme, other", "tags": ["matching tag from list"], "description": "한국어로 한 문장 설명", "confidence": 0.9}}"#,
                tags_str
            )
        } else {
            // 빈 태그 목록인 경우 기본 프롬프트
            r#"Analyze this image and respond with ONLY a JSON object (no markdown, no explanation):
{"category": "one of: landscape, food, people, animal, document, screenshot, selfie, travel, event, art, meme, other", "tags": ["tag1", "tag2", "tag3"], "description": "한국어로 한 문장 설명", "confidence": 0.9}"#.to_string()
        }
    } else {
        // 사용자 태그가 없으면 기본 프롬프트
        r#"Analyze this image and respond with ONLY a JSON object (no markdown, no explanation):
{"category": "one of: landscape, food, people, animal, document, screenshot, selfie, travel, event, art, meme, other", "tags": ["tag1", "tag2", "tag3"], "description": "한국어로 한 문장 설명", "confidence": 0.9}"#.to_string()
    };

    let request_body = serde_json::json!({
        "model": model,
        "messages": [{
            "role": "user",
            "content": prompt,
            "images": [base64_image]
        }],
        "stream": false,
        "options": {
            "temperature": 0.1
        }
    });

    let response = client.post("http://localhost:11434/api/chat")
        .json(&request_body)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let response_body: serde_json::Value = response.json().await
        .map_err(|e| e.to_string())?;

    let content = response_body["message"]["content"]
        .as_str()
        .ok_or("No content in response")?;

    // JSON 파싱 시도
    parse_analysis_response(content)
}

fn parse_analysis_response(content: &str) -> Result<AnalysisResult, String> {
    // 직접 JSON 파싱 시도
    if let Ok(result) = serde_json::from_str::<AnalysisResult>(content) {
        return Ok(result);
    }

    // JSON 블록 추출 시도
    let json_pattern = regex::Regex::new(r"\{[^{}]*\}").unwrap();
    if let Some(captures) = json_pattern.find(content) {
        if let Ok(result) = serde_json::from_str::<AnalysisResult>(captures.as_str()) {
            return Ok(result);
        }
    }

    // 파싱 실패 시 기본값 반환
    Ok(AnalysisResult {
        category: "other".to_string(),
        tags: vec![],
        description: "분석 실패".to_string(),
        confidence: 0.0,
    })
}

// 썸네일 생성
#[tauri::command]
async fn create_thumbnail(
    image_path: String,
    output_path: String,
    size: u32,
) -> Result<String, String> {
    let img = image::open(&image_path).map_err(|e| e.to_string())?;
    let thumbnail = img.thumbnail(size, size);
    thumbnail.save(&output_path).map_err(|e| e.to_string())?;
    Ok(output_path)
}

// Python 스크립트 경로 가져오기
fn get_python_script_path() -> PathBuf {
    let script_name = "face_recognition_sidecar.py";

    // 1. CARGO_MANIFEST_DIR (개발 환경에서 가장 신뢰성 있음)
    let manifest_path = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("python")
        .join(script_name);
    if manifest_path.exists() {
        return manifest_path;
    }

    // 2. 실행 파일 기준 상대 경로 (배포 환경)
    if let Ok(exe_path) = std::env::current_exe() {
        let mut path = exe_path;
        path.pop(); // 실행 파일명 제거

        // 배포 환경: exe와 같은 폴더의 python 하위
        let deployed_path = path.join("python").join(script_name);
        if deployed_path.exists() {
            return deployed_path;
        }

        // 개발 환경: target/debug 또는 target/release에서 src-tauri/python으로
        let dev_path = path.join("..").join("..").join("python").join(script_name);
        if dev_path.exists() {
            return dev_path.canonicalize().unwrap_or(dev_path);
        }
    }

    // 3. 현재 작업 디렉토리 기준
    let cwd_path = std::env::current_dir()
        .map(|p| p.join("src-tauri").join("python").join(script_name))
        .unwrap_or_default();
    if cwd_path.exists() {
        return cwd_path;
    }

    // 기본 반환 (존재하지 않을 수 있음)
    manifest_path
}

// Python 명령 실행 헬퍼
fn run_python_command(command: &serde_json::Value) -> Result<serde_json::Value, String> {
    let script_path = get_python_script_path();

    let mut child = Command::new("python")
        .arg(&script_path)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Python 실행 실패: {}", e))?;

    // 명령 전송
    let stdin = child.stdin.as_mut().ok_or("stdin 접근 실패")?;
    let cmd_str = serde_json::to_string(command).map_err(|e| e.to_string())?;
    writeln!(stdin, "{}", cmd_str).map_err(|e| e.to_string())?;

    // 응답 읽기
    let stdout = child.stdout.take().ok_or("stdout 접근 실패")?;
    let reader = BufReader::new(stdout);

    let mut result_line = String::new();
    for line in reader.lines() {
        let line = line.map_err(|e| e.to_string())?;
        // ready 메시지 건너뛰기
        if line.contains("\"status\":\"ready\"") || line.contains("\"status\": \"ready\"") {
            continue;
        }
        if line.starts_with('{') {
            result_line = line;
            break;
        }
    }

    // 프로세스 종료
    let _ = child.kill();

    if result_line.is_empty() {
        return Err("Python에서 응답 없음".to_string());
    }

    serde_json::from_str(&result_line).map_err(|e| format!("JSON 파싱 실패: {}", e))
}

// 얼굴 인식 상태 확인
#[tauri::command]
async fn check_face_recognition() -> Result<FaceRecognitionStatus, String> {
    // 먼저 Python이 있는지 확인
    let python_check = Command::new("python")
        .arg("--version")
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output();

    match python_check {
        Ok(output) => {
            if !output.status.success() {
                return Ok(FaceRecognitionStatus {
                    available: false,
                    model: None,
                    error: Some("Python 실행 실패. PATH 환경변수를 확인하세요".to_string()),
                });
            }
        }
        Err(e) => {
            return Ok(FaceRecognitionStatus {
                available: false,
                model: None,
                error: Some(format!("Python을 찾을 수 없습니다: {}", e)),
            });
        }
    }

    let script_path = get_python_script_path();
    if !script_path.exists() {
        return Ok(FaceRecognitionStatus {
            available: false,
            model: None,
            error: Some(format!("스크립트 없음: {}", script_path.display())),
        });
    }

    let command = serde_json::json!({
        "action": "ping"
    });

    match run_python_command(&command) {
        Ok(result) => {
            let success = result["success"].as_bool().unwrap_or(false);
            let model = result["model"].as_str().map(String::from);
            let error_msg = result["error"].as_str().map(String::from);
            Ok(FaceRecognitionStatus {
                available: success,
                model,
                error: if success { None } else { error_msg.or(Some("DeepFace 초기화 실패".to_string())) },
            })
        }
        Err(e) => Ok(FaceRecognitionStatus {
            available: false,
            model: None,
            error: Some(format!("Python 통신 오류: {}", e)),
        }),
    }
}

// 얼굴 감지
#[tauri::command]
async fn detect_faces(image_path: String) -> Result<FaceDetectionResult, String> {
    let command = serde_json::json!({
        "action": "detect_faces",
        "image_path": image_path
    });

    let result = run_python_command(&command)?;
    serde_json::from_value(result).map_err(|e| e.to_string())
}

// 얼굴 비교
#[tauri::command]
async fn compare_face(
    embedding: String,
    known_embeddings: Vec<KnownEmbedding>,
) -> Result<FaceCompareResult, String> {
    let command = serde_json::json!({
        "action": "compare_faces",
        "embedding": embedding,
        "known_embeddings": known_embeddings
    });

    let result = run_python_command(&command)?;
    serde_json::from_value(result).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            scan_folder,
            check_ollama,
            analyze_image,
            create_thumbnail,
            check_face_recognition,
            detect_faces,
            compare_face,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
