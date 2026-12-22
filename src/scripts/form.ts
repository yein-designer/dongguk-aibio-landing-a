// 지원서·지원 확인·사전알림 공통: 입력칸 동작, 오류 표시, 토스트, 문의 버튼
import { notice, reduceMotion } from './common';

export const digits = (s: string) => s.replace(/\D/g, '');

/** 01012345678 → 010-1234-5678 */
export function formatPhone(s: string) {
  const d = digits(s).slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}
export const isPhone = (s: string) => /^01\d{8,9}$/.test(digits(s));

/** 글자 수: 앞뒤 공백을 지운 뒤 띄어쓰기·줄바꿈 포함 */
export const len = (s: string) => s.trim().length;

/** 칸 아래 오류 표시 (빈 문자열이면 지움) */
export function setError(field: HTMLElement, text: string) {
  const box = field.closest<HTMLElement>('[data-field]') ?? field;
  const err = box.querySelector<HTMLElement>('[data-error]');
  box.classList.toggle('is-error', !!text);
  box.querySelectorAll<HTMLElement>('input, select, textarea').forEach((el) => {
    if (el.type === 'hidden') return;
    if (text) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  });
  if (err) err.textContent = text;
}

/** 첫 오류 칸으로 이동 */
export function focusFirstError(root: ParentNode) {
  const box = root.querySelector<HTMLElement>('[data-field].is-error');
  if (!box) return;
  const el = box.querySelector<HTMLElement>('input:not([type=hidden]), select, textarea');
  box.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' });
  el?.focus({ preventScroll: true });
}

/** 숫자만 받는 칸 (연락처는 010-0000-0000 모양으로) */
export function initNumberInputs(root: ParentNode = document) {
  root.querySelectorAll<HTMLInputElement>('input[data-digits]').forEach((el) => {
    el.addEventListener('input', () => {
      const max = Number(el.dataset.digits) || 99;
      const v = digits(el.value).slice(0, max);
      if (el.value !== v) el.value = v;
    });
  });
  root.querySelectorAll<HTMLInputElement>('input[data-phone]').forEach((el) => {
    el.addEventListener('input', () => {
      const v = formatPhone(el.value);
      if (el.value !== v) el.value = v;
    });
  });
}

/** 비밀번호 칸 눈 아이콘: 가림 ↔ 보임 */
export function initPasswordToggles(root: ParentNode = document) {
  root.querySelectorAll<HTMLButtonElement>('[data-pw-toggle]').forEach((btn) => {
    const input = btn.parentElement?.querySelector<HTMLInputElement>('input');
    if (!input) return;
    btn.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(show));
      btn.setAttribute('aria-label', show ? btn.dataset.hide! : btn.dataset.show!);
    });
  });
}

/** 동의 상자 `전문 보기` ↔ `전문 닫기` */
export function initConsent(root: ParentNode = document) {
  root.querySelectorAll<HTMLButtonElement>('[data-consent-toggle]').forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls')!);
    if (!panel) return;
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? btn.dataset.close! : btn.dataset.open!;
      panel.hidden = !open;
    });
  });
}

/** 긴 글 칸: `52/1,000` 표시, 상한이면 안내 */
export function initCounters(root: ParentNode = document) {
  root.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>('[data-count]').forEach((el) => {
    const box = el.closest<HTMLElement>('[data-field]');
    const out = box?.querySelector<HTMLElement>('[data-counter]');
    const max = el.maxLength;
    const update = () => {
      const n = len(el.value);
      if (out) {
        out.textContent = `${n.toLocaleString('ko-KR')}/${max.toLocaleString('ko-KR')}`;
        out.classList.toggle('is-max', el.value.length >= max);
      }
      const limit = box?.querySelector<HTMLElement>('[data-limit]');
      if (limit) limit.hidden = el.value.length < max;
    };
    el.addEventListener('input', update);
    update();
  });
}

/** 토스트 (헤더 아래 가운데, 2.5초). kind: ok | fail */
let toastTimer = 0;
export function toast(kind: 'ok' | 'fail', title: string, sub: string) {
  const el = document.querySelector<HTMLElement>('[data-toast]');
  if (!el) return;
  el.dataset.kind = kind;
  // 헤더 바로 아래 16px (맨 위에서는 시연용 안내 띠만큼 헤더가 내려가 있음)
  const header = document.querySelector('.site-header');
  if (header) el.style.top = `${Math.max(header.getBoundingClientRect().bottom, 0) + 16}px`;
  el.querySelector<HTMLElement>('[data-toast-title]')!.textContent = title;
  el.querySelector<HTMLElement>('[data-toast-sub]')!.textContent = sub;
  el.classList.remove('is-show');
  void el.offsetWidth; // 같은 토스트를 연달아 띄울 때 움직임을 다시 시작
  el.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('is-show'), 2500);
}

/** `1:1 문의하기`: 카카오톡 채널 새 창, 주소가 비어 있으면 알림 2초 (F-08) */
export function initKakao(root: ParentNode = document) {
  root.querySelectorAll<HTMLAnchorElement>('[data-kakao]').forEach((a) => {
    a.addEventListener('click', (e) => {
      if (a.getAttribute('href') === '#') {
        e.preventDefault();
        notice('카카오톡 채널은 준비 중이에요');
      }
    });
  });
}

/** 저장 중 버튼 (`제출 중…` / `확인 중…`) */
export function busy(btn: HTMLButtonElement, on: boolean, label?: string) {
  if (on) {
    btn.dataset.label = btn.textContent ?? '';
    btn.textContent = label ?? '';
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
  } else {
    btn.textContent = btn.dataset.label ?? btn.textContent;
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
  }
}

/** 탭 저장소 읽기·쓰기 (sessionStorage, 실패해도 멈추지 않음) */
export const session = {
  get<T>(k: string): T | null {
    try {
      const v = sessionStorage.getItem(k);
      return v ? (JSON.parse(v) as T) : null;
    } catch {
      return null;
    }
  },
  set(k: string, v: unknown) {
    try {
      sessionStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* 저장소가 막힌 브라우저 */
    }
  },
  del(k: string) {
    try {
      sessionStorage.removeItem(k);
    } catch {
      /* 무시 */
    }
  },
};

/** 모집 기간인지 (브라우저 시각 기준, F-13) */
export function isOpenNow(start: string, end: string) {
  const now = new Date();
  return now >= new Date(start) && now <= new Date(end);
}

/** 이름·연락처·임시 비밀번호 검사 (지원서 ①과 같은 규칙·문구). 통과하면 빈 문자열 */
export function checkKey(kind: 'name' | 'phone' | 'password', v: string, m: {
  name: { errRequired: string; errLength: string; min: number; max: number };
  phone: { err: string };
  password: { err: string };
}) {
  if (kind === 'name') {
    const n = len(v);
    if (!n) return m.name.errRequired;
    return n < m.name.min || n > m.name.max ? m.name.errLength : '';
  }
  if (kind === 'phone') return isPhone(v) ? '' : m.phone.err;
  return /^\d{4,20}$/.test(v) ? '' : m.password.err;
}

/** 내 컴퓨터 실행(npm run dev)에서 ?preview= 를 붙이면 모집 기간 이동을 건너뛴다 (화면 확인용) */
export const previewing = () => import.meta.env.DEV && new URLSearchParams(location.search).has('preview');
