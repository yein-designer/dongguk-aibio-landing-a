# 동국대학교 AI바이오 전주기 대응 인재양성 과정 — 모집 랜딩페이지 (A안)

교육과정 모집 랜딩페이지와 온라인 지원서입니다. 디자인은 A안(블랙 + 노랑)입니다.

> **안내** 모집 기간, 정원, 연락처, 강사 정보, 지원서 항목 등 화면의 많은 값이 아직 **임시 값**입니다.
> 운영기관 확인 후 바뀝니다. 임시 값은 `src/data/site.ts`에서 `가상: true`로 표시되어 있습니다.
> 강사 사진은 AI로 만든 예시 인물이고, 실습 공간·장비 사진은 Unsplash 사진입니다.

## 실행하기

Node.js 22 이상이 필요합니다.

```bash
npm install      # 처음 한 번
npm run dev      # 개발 화면 → http://localhost:4321
npm run build    # 배포용 파일 만들기 → dist/
npm run preview  # 만든 배포용 파일 미리 보기
```

## 글꼴

- 본문: Pretendard (npm 패키지로 포함, 따로 할 일 없음)
- 첫 화면 큰 제목: **GFC Red Spirit Bold**
  - 사용 권한 확인 전이라 이 저장소에는 **글꼴 파일을 넣지 않았습니다.**
  - 내 컴퓨터에서 보려면 `public/fonts/gfc/GFCRedSpirit-Bold.woff2` 위치에 파일을 두세요 (이 폴더는 저장소에 올라가지 않음).
  - 파일이 없으면 Pretendard Bold로 대신 보입니다.

## 내용 고치는 곳

| 고칠 것 | 파일 |
|---|---|
| 모집 기간·정원·연락처·선발 일정 등 모집 정보 | `src/data/site.ts`의 `site` |
| 섹션별 문구 (제목, 설명, 카드, FAQ) | `src/data/site.ts`의 `copy` |
| 색·글자 크기·간격 | `src/styles/tokens.css` |
| 이미지 | `src/assets/img/` (빌드할 때 자동으로 압축·변환) |

모집 기간 밖에는 위쪽 `지원하기` 버튼이 `사전알림 신청`으로 바뀝니다 (`site.모집시작`·`site.모집마감` 기준, 방문한 시점으로 계산).

## 폴더

```
src/
├─ data/site.ts        모집 정보와 문구 (한 곳에서 관리)
├─ styles/             tokens.css(디자인 값) · base.css(공통)
├─ layouts/Base.astro  모든 페이지 공통 틀
├─ components/         머리글·섹션 탭·바닥글·안내 창 등 부품
├─ sections/           랜딩 섹션 S1~S11
├─ scripts/            움직임과 동작 (탭, 넘겨보기, FAQ 등)
└─ pages/              페이지 (/, 404 …)
```

## 진행 상황

- [x] 랜딩 (S1~S11, 머리글·바닥글, 안내 창)
- [x] 404
- [ ] 지원서 (`/apply/`), 제출 완료, 지원 확인, 사전알림 신청
- [ ] 공유 이미지·검색 설정, 품질 점검
