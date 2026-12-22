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

- 본문: Pretendard (`public/fonts/pretendard/`, 쓰는 굵기 400·600·700만, 라이선스 OFL 1.1 동봉)
  - 화면 표시가 늦어지지 않게 페이지를 다 불러온 뒤 적용합니다. 첫 방문 때 아주 잠깐 시스템 글꼴로 보였다가 바뀝니다.
- 첫 화면 큰 제목: **GFC Red Spirit Bold** (경남FC 전용서체)
  - 이 글꼴은 무료지만 **수정·재배포가 금지**라서, 글꼴 파일을 저장소·사이트에 넣지 않습니다.
  - 대신 글꼴 모양을 그대로 그린 그림 `src/assets/hero-title.svg`를 씁니다. 어느 컴퓨터에서나 시안과 같게 보이고, 화면 낭독기·검색에는 같은 문구가 글자로 들어갑니다.

### 제목 문구를 바꿀 때 (다시 만들기 명령)
1. `src/data/site.ts`에서 `copy.hero.제목` 문구를 고칩니다.
2. **GFC Red Spirit Bold가 설치된 컴퓨터**에서 터미널에 아래를 입력합니다.
   ```
   npm run make-title
   ```
3. `완료: "새 문구" → src/assets/hero-title.svg`가 나오면 끝입니다. `npm run dev`로 화면을 확인하고 커밋합니다.

- 글꼴이 다른 위치에 있으면 `GFC_FONT=글꼴파일경로 npm run make-title`처럼 위치를 알려 줍니다.
- 그림을 다시 만들지 않고 문구만 바꾸면, 화면이 깨지지 않도록 제목이 **Pretendard 글자**로 대신 보이고 개발 화면 터미널에 `[제목 그림] 문구가 달라요` 안내가 뜹니다.

## 내용 고치는 곳

| 고칠 것 | 파일 |
|---|---|
| 모집 기간·정원·연락처·선발 일정 등 모집 정보 | `src/data/site.ts`의 `site` |
| 섹션별 문구 (제목, 설명, 카드, FAQ) | `src/data/site.ts`의 `copy` |
| 지원서 항목·선택지·오류 문구·동의 문구 | `src/data/apply.ts` |
| 백엔드 연결 (저장·조회) | `site.ts`의 `백엔드주소` + `src/scripts/apply-api.ts` |
| 색·글자 크기·간격 | `src/styles/tokens.css` |
| 이미지 | `src/assets/img/` (빌드할 때 자동으로 압축·변환) |
| S2 카드 그림 움직임 (마우스 올림·화면에 보일 때) | `src/scripts/s2-motion.ts`(DNA 입자), `src/sections/S2Starts.astro`(칩 배선·칩). 그림을 바꾸면 `s2_ai_wires.png`·`s2_ai_chip.png`·`s2_bio.png`와 DNA 순서 지도 `s2_bio_order.png`(색이 형성 순서를 뜻함, 압축하지 않음)를 같이 교체 |
| 배포 주소 (공유 미리보기·사이트맵·robots에 쓰임) | `site.ts`의 `배포주소` (지금은 `https://example.com` 자리표시) |
| 공유 미리보기 이미지 (1200×630) · 파비콘 | `public/og.jpg` · `public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png` |
| 검색 설명 | `src/layouts/Base.astro`의 `description` |
| 첫 화면 큰 제목 문구 | `site.ts`의 `copy.hero.제목` 고친 뒤 `npm run make-title` (위 "글꼴" 참고) |

모집 기간 밖에는 위쪽 `지원하기` 버튼이 `사전알림 신청`으로 바뀝니다 (`site.모집시작`·`site.모집마감` 기준, 방문한 시점으로 계산).

## 지원서와 백엔드

- 지원서는 6단계입니다. 항목은 모두 임시 값이며 운영기관 확정 뒤 `src/data/apply.ts`만 고치면 됩니다.
- `백엔드주소`가 비어 있으면 **아무것도 저장하지 않고** 정해진 결과를 돌려줍니다. 화면 맨 위에 `시연용 화면: 입력 내용은 저장되지 않습니다`가 보입니다.
- 백엔드 개발자는 `apply-api.ts`의 6개 함수(`submitApplication`, `checkSubmitted`, `saveDraft`, `hasDraft`, `loadDraft`, `subscribeNotify`) 안쪽만 바꾸면 됩니다. 응답 모양: `{ result: "success" | "duplicate" | "closed" | "not_found" | "fail", data?, message? }`
- 다른 결과 화면 미리보기 (내 컴퓨터 `npm run dev`에서만): 주소 끝에 `?preview=success`, `?preview=duplicate`, `?preview=fail`, `?preview=closed`, `?preview=found`(조회·불러오기 결과 있음)를 붙입니다. `?preview`가 있으면 모집 기간에 따른 이동도 건너뜁니다. 예: `/apply/done/?preview=fail`, `/notify/?preview=success`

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
- [x] 지원서 6단계 (`/apply/`): 칸 검사, 임시저장, 나가기 확인, 요약, 제출
- [x] 제출 결과 (`/apply/done/`): 완료 / 이미 지원 / 실패
- [x] 지원 확인·이어쓰기 (`/apply/check/`)
- [x] 사전알림 신청 (`/notify/`, 모집 기간 밖에만)
- [x] 공유 이미지·검색 설정: 페이지별 제목·설명, 공유 미리보기, 파비콘, `robots.txt`, `sitemap.xml`, 지원서·결과·사전알림·404는 검색 제외(noindex)
- [x] 품질 점검 (Lighthouse 모바일, 2026-12-22): 랜딩 성능 97 · 접근성 100 / 지원서 100 · 100 / 지원 확인 96 · 100
  - 권장 사항 96점은 당시 GFC 글꼴 파일 404 하나 때문이었습니다. 제목을 그림으로 바꿔 이 요청은 없어졌습니다.
- [ ] 실제 휴대폰 확인, 키보드만으로 전체 조작 확인
