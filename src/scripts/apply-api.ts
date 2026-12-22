/**
 * 백엔드와 이야기하는 유일한 파일 (문서 5의 9장).
 *
 * - 화면 코드는 아래 6개 함수만 부른다. 백엔드가 준비되면 이 파일 안쪽만 바꾼다.
 * - 백엔드 주소(site.ts `백엔드주소`)가 비어 있으면 아무것도 저장하지 않고 정해진 결과를 돌려준다:
 *   제출·임시저장·사전알림 → success, 조회·불러오기·임시저장 확인 → not_found.
 * - 10초 안에 응답이 없으면 실패(fail)로 처리한다.
 * - 주소 경로(`/applications` 등)는 [제안]이다. 백엔드가 정하면 `paths`만 고친다.
 * - 브라우저 저장소(localStorage)에 지원 정보를 남기지 않는다.
 */
import { site } from '../data/site';

export type ApiResult<T = unknown> = {
  result: 'success' | 'duplicate' | 'closed' | 'not_found' | 'fail';
  data?: T;
  message?: string;
};

export type Keys = { name: string; phoneNumber: string; tempPassword: string };
export type Draft = { step: number; values: Record<string, unknown> };

const BASE = site.백엔드주소.trim();
export const isDemo = !BASE;
const TIMEOUT = 10_000;

const paths = {
  submit: '/applications',
  check: '/applications/check',
  saveDraft: '/drafts',
  hasDraft: '/drafts/exists',
  loadDraft: '/drafts/load',
  notify: '/notify',
};

/**
 * 화면 확인용 미리보기 (내 컴퓨터 실행 `npm run dev`에서만).
 * 주소 끝에 `?preview=duplicate` / `fail` / `closed` / `found` 를 붙이면 그 결과를 돌려준다.
 * 공개용 빌드에서는 이 코드가 빠진다.
 */
function previewResult(): ApiResult['result'] | null {
  if (!import.meta.env.DEV) return null;
  const p = new URLSearchParams(location.search).get('preview');
  if (p === 'duplicate' || p === 'fail' || p === 'closed') return p;
  if (p === 'found' || p === 'success') return 'success';
  return null;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function call<T>(path: string, body: unknown, demo: ApiResult<T>): Promise<ApiResult<T>> {
  const preview = previewResult();
  if (isDemo || preview) {
    await wait(400); // 실제 요청처럼 `제출 중…`이 잠깐 보이게
    return preview ? { ...demo, result: preview } : demo;
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const res = await fetch(BASE + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const json = (await res.json()) as ApiResult<T>;
    return json && typeof json.result === 'string' ? json : { result: 'fail' };
  } catch {
    return { result: 'fail' };
  } finally {
    clearTimeout(timer);
  }
}

/** 지원서 제출 → success(완료) / duplicate(이미 지원) / closed(마감) / fail */
export function submitApplication(values: Record<string, unknown>) {
  return call(paths.submit, values, { result: 'success' });
}

/** 제출 여부 조회 → success(data.submittedAt) / not_found / fail */
export function checkSubmitted(keys: Keys) {
  return call<{ submittedAt: string }>(paths.check, keys, {
    result: 'not_found',
    // 미리보기(`?preview=found`)에서 쓰는 예시 일시 [가상]
    data: { submittedAt: '2027-01-15T14:30:00+09:00' },
  });
}

/** 임시저장 → success / fail */
export function saveDraft(keys: Keys, draft: Draft) {
  return call(paths.saveDraft, { ...keys, ...draft }, { result: 'success' });
}

/** 임시저장이 있는지 → success / not_found / fail */
export function hasDraft(keys: Keys) {
  return call(paths.hasDraft, keys, { result: 'not_found' });
}

/** 임시저장 불러오기 → success(data: 단계·입력값) / not_found / fail */
export function loadDraft(keys: Keys) {
  // 미리보기(`?preview=found`)에서는 ②단계부터 이어서 쓰는 예시를 돌려준다
  return call<Draft>(paths.loadDraft, keys, { result: 'not_found', data: { step: 2, values: {} } });
}

/** 사전알림 신청 → success / duplicate / fail */
export function subscribeNotify(body: { name: string; phoneNumber: string; agreeCheck: boolean }) {
  return call(paths.notify, body, { result: 'success' });
}
