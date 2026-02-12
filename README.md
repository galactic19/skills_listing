# Skills Listing App

Windows에서 실행되는 설치형(Electron) 앱입니다.  
AI Agent Skills를 `Global` / `Project`로 나눠 보여주고, 선택한 스킬을 `task(...)` 템플릿으로 바로 복사할 수 있습니다.

## 1. 빠른 사용법 (설치형 앱 사용자)

1. 앱 실행
2. 필요하면 `Browse`로 프로젝트 폴더 선택
3. 스킬 목록에서 `Select`로 필요한 스킬 선택
4. `prompt` 입력
5. `Copy task(...)` 클릭
6. 원하는 곳에 붙여넣기

복사 결과 예시:

```txt
task(
  category="",
  load_skills=["designer", "visual-design-foundations"],
  prompt="web-template 페이지를 designer 스킬의 가이드라인에 따라 개선해줘"
)
```

## 2. 화면 설명

- `Global Skills`: 사용자 전역으로 설치된 스킬
- `Project Skills`: 현재 선택한 프로젝트 내부 스킬
- `Task Composer`:
  - `category`: 기본은 빈값 (`""`)
  - `prompt`: 작업 지시문 입력
  - `Select All`: 현재 목록 전체 선택
  - `Clear`: 선택 해제
  - `Copy task(...)`: 현재 선택 + prompt로 템플릿 복사

## 3. 스캔 경로

Global:
- `%CODEX_HOME%\skills` (존재 시)
- `%USERPROFILE%\.codex\skills`
- `%USERPROFILE%\.agents\skills`

Project:
- `<선택한 프로젝트>\.codex\skills`
- `<선택한 프로젝트>\.agents\skills`
- `<선택한 프로젝트>\skills`

## 4. 설치 파일 빌드 (개발자용)

```powershell
npm install
npm run dist:win
```

생성 파일:
- `dist\Skills Listing Setup 1.0.0.exe`
