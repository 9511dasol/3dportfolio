# 한다솔 포트폴리오 사이트

프론트엔드 · 백엔드 개발자 한다솔의 3D 인터랙티브 포트폴리오입니다.
대표 프로젝트의 상세 케이스 스터디, 직접 써 볼 수 있는 검색 데모, 문의 메일 기능을 담고 있습니다.

- 사이트: https://portfolio3d-coral.vercel.app/
- 포트폴리오 PDF: https://portfolio3d-coral.vercel.app/portfolio_HDS.pdf

## 주요 기능

| 구분 | 내용 |
|---|---|
| 첫 화면 | three.js(@react-three/fiber) 3D 도형, 타이핑 말풍선. WebGL을 못 쓰는 환경에서는 도형만 정적인 CSS 도형으로 대체하고 나머지 화면은 그대로 보여 줌 |
| 숫자로 보는 작업 | 프로젝트별 핵심 성과를 카운트업 카드로 표시 |
| 기술 스택 | 영역별 주력 · 경험 기술 정리 |
| 프로젝트 | 가로로 넘기는 슬라이드(스크롤 스냅) + 「그 외 프로젝트」. 화면 근처에 왔을 때만 불러옴 |
| 프로젝트 상세 | `/projects/:id` 케이스 스터디(MAIA · AIOT21 Stock · HRProject · FactoryLens). 문제 → 해결 → 결과, 이전 · 다음 이동 |
| 사이트 검색 (⌘K / Ctrl K) | 섹션 · 프로젝트 · 링크를 한 번에 찾는 팔레트. 한글 초성 검색(예: `ㅍㄹㅈ`), 띄어쓰기 무시, 일치 부분 강조 |
| AIOT21 종목 검색 데모 | 상세 페이지에서 직접 써 보는 종목 검색. 종목명 · 초성 · 코드(`:0059`) · 티커(`@a`) · 업종(`>ㅎㄷ`) 모드, 서버 없이 예시 종목으로 동작 |
| 외주 소개 (`/freelance`) | 위시켓 · 프리모아 · 직접 영업에 링크로 건네는 외주용 페이지. 대표 작업(문제 → 해결 → 결과) · 맡길 수 있는 일 · 진행 방식 · 문의 폼(작업 종류 선택). 홈 · 메뉴 · 검색에는 연결하지 않고 검색 엔진에도 내지 않음(noindex). three.js를 불러오지 않음 |
| 문의 메일 | Vercel 서버 함수(`api/contact.ts`)가 Resend로 메일 발송. 입력 검증 · 헤더 주입 차단 · 스팸 방지 필드 · IP당 10분 5회 제한 |

### 기기 · 접근성 대응

- 휴대폰(320px~) · 태블릿 · 가로 화면 · 큰 모니터(2560px)까지 반응형. 가로 스크롤 없음
- 검색 단축키: Apple 기기는 ⌘K, 그 외(Windows · Android 등)는 Ctrl K. 한글 입력 상태에서도 K 키 인식
- 터치 기기: 검색 버튼은 44px 원형, 화면 키보드 위로 결과 유지, 조합 중 Enter 처리, 누르기 영역 44px 이상
- 스크린리더용 라벨 · 포커스 이동 · `prefers-reduced-motion` 대응

## 기술 스택

- **프론트엔드**: React 18 · TypeScript 5(strict) · Vite 5 · React Router 7 · motion
- **3D**: three.js · @react-three/fiber · @react-three/drei
- **서버 함수**: Vercel Serverless Functions(Node) · Resend
- **테스트**: Vitest 3 · Testing Library · jsdom
- **품질 · 배포**: ESLint 9 · GitHub Actions CI · Vercel(`main` 푸시 시 자동 배포)

## 폴더 구조

```text
api/
  contact.ts              문의 메일 서버 함수 (+ contact.test.ts)
public/                   이미지 · PDF · 아이콘(favicon.svg / .ico, apple-touch-icon) · og.png
src/
  App.tsx                 홈(섹션 조립, 지연 로드, 앵커 이동)
  routes/                 라우팅(홈 · 프로젝트 상세 · 404)
  pages/                  ProjectDetail, NotFound
  components/
    hero/ services/ skill/ portfolio/ contact/   홈 섹션
    command/              ⌘K 사이트 검색(버튼 · 팔레트 · 플랫폼 감지)
    demo/                 AIOT21 종목 검색 데모
  data/
    projects.json / projects.ts   홈 프로젝트 목록
    cases/                프로젝트 상세(케이스 스터디) 본문
  lib/search/hangul.ts    한글 초성 검색 엔진
  test/                   테스트 공통 설정
```

## 실행 방법

Node 22 이상이 필요합니다.

```bash
npm install
```

```bash
npm run dev
```

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 배포용 빌드(`dist/`) |
| `npm run test` | 테스트 실행 |
| `npm run typecheck` | 타입 검사 |
| `npm run lint` | ESLint |
| `npm run check` | 타입 검사 → 린트 → 테스트 → 빌드를 한 번에 (CI와 같음) |

### 환경 변수 (문의 메일)

Vercel 프로젝트 설정에만 넣습니다. 저장소에는 키를 두지 않습니다.

| 이름 | 필수 | 설명 |
|---|---|---|
| `RESEND_API_KEY` | 예 | Resend API 키 |
| `CONTACT_TO` | 예 | 문의를 받을 주소 |
| `CONTACT_FROM` | 아니오 | 보내는 주소(없으면 Resend 테스트 발신자) |

환경 변수가 없으면 문의 함수는 503을 돌려주고, 화면에는 메일 주소로 직접 연락하라는 안내가 나옵니다.

## 테스트 · CI

- 테스트 14개 파일 · 279건: 초성 검색 엔진, 종목 검색, 플랫폼 감지, 검색 팔레트, 데모, 문의 폼, 문의 서버 함수(검증 · 제한 · 실패 처리), 데이터 무결성, WebGL 대체 화면, 외주 소개 페이지 · 상세 페이지 돌아가기 · 페이지 메타
- `.github/workflows/ci.yml`: `main` 푸시와 PR마다 타입 검사 · 린트 · 테스트 · 빌드

## 변경 이력

최근 작업이 위에 옵니다.

### 2026-12-21

- **외주 소개 페이지 `/freelance`** 추가: 대표 작업 4개 · 주력(관리자 화면 · 업무 자동화) / 가능(MVP · 웹사이트) · 진행 6단계 · 믿을 근거 · 문의 폼
  - 문의 서버 함수에 선택 항목 「작업 종류」(허용 목록 5개) — 메일 제목 `[외주 문의 · 작업 종류] 이름`, 없으면 기존과 같음
  - 하단 「한다솔 · 프론트엔드 · 백엔드 개발자 포트폴리오」 링크는 홈을 새 창으로 연다(외주 소개 창은 그대로)
  - 상세 페이지로 갔다가 「← 외주 소개로」로 돌아오면 보던 위치로 복귀, 뒤로 가기도 위치 유지
  - 카드 이미지는 WebP 640 · 1080px(srcset) — PNG 대비 약 87~94% 감소
  - 프리랜서 소개서 PDF(`public/freelance_HDS.pdf`) 추가
- **포트폴리오 PDF v11**: macOS 미리보기에서 카드 뒤에 보이던 회색 사각형 제거(흐린 그림자 → 얇은 그림자), 내용은 v10과 같음

### 2026-12-19

- **포트폴리오 PDF v10**: 표지 · 소개에 FastAPI 백엔드 반영
- **링크 미리보기 이미지(og.png)** 를 현재 첫 화면으로 다시 촬영, 메신저 캐시 회피용 `?v=2`
- **사이트 제목 · 설명**: 「한다솔 · 프론트엔드 · 백엔드 개발자 포트폴리오」, React · Next.js 프론트엔드부터 FastAPI 백엔드까지
- **DS 이니셜 아이콘**: `favicon.svg` · `favicon.ico`(16 · 32 · 48) · `apple-touch-icon.png`
- **WebGL 실패 대응**: 3D를 못 그리면 첫 화면 전체 대신 도형만 정적인 CSS 도형으로 대체(컨텍스트 손실 포함)
- **첫 화면 문구**: 말풍선 3줄을 풀스택 · 프론트엔드 · 백엔드가 모두 보이게 수정, 기술 줄 「React · Next.js · FastAPI」
- **첫 화면 사진 크기**를 화면 크기별로 고르게 조정(컴퓨터 72%, 태블릿 62%)
- **반응형 다듬기**: 작은 화면 배치, 누르기 영역 44px, 12px 미만 글자 정리, 검색 버튼이 다른 버튼을 가리던 문제, 사진 잘림, 프로젝트 구간을 건너뛰던 스크롤 스냅 문제 해결
- **TypeScript 전환 · 테스트 · CI**: 남은 JS/JSX와 서버 함수를 TypeScript로, Vitest 테스트와 GitHub Actions 추가
- **검색 기기 대응**: Apple ⌘ / 그 외 Ctrl, 한글 입력 상태의 K 키, 터치 키보드 Enter, 화면 키보드 위 결과 표시
- **⌘K 사이트 검색 팔레트와 AIOT21 종목 검색 데모** 추가
- **프로젝트 상세 페이지(케이스 스터디)** 추가
- 포트폴리오 내용 최신화와 기본 결함 수정
- **문의 메일을 Vercel 서버 함수로 전환**(브라우저에서 메일 서비스 키를 쓰지 않도록)

### 2026-12-03

- MAIA · AIOT21 프로젝트 추가와 전체 반응형 개선
- `.env` 추적 해제

### 2026-06

- 포트폴리오 PDF 교체, 아이콘 · SVG 수정
- 배지, 지연 로드, 데이터 불러오기 구조 추가
- Vite 청크 크기 경고 해결(라이브러리 번들 분리)

### 2024-12 ~ 2025-12

- 첫 버전: React + three.js 3D 포트폴리오(첫 화면 3D 도형, 서비스 · 포트폴리오 · 문의 섹션)
- 문의 전송 후 입력란 초기화, 자격증(정보처리기사) 표시 추가
