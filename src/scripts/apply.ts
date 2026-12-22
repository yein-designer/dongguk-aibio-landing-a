// P-02 지원서 동작: 단계 이동, 칸 검사, 자동·수동 임시저장, 나가기 확인, 요약, 제출 (F-14, F-17)
import { steps, step1Fields as s1, confirmField, msg, storeKey, type FieldDef } from '../data/apply';
import { submitApplication, saveDraft, type Keys, type Draft } from './apply-api';
import { reduceMotion } from './common';
import {
  digits, formatPhone, isPhone, len, setError, focusFirstError, initNumberInputs,
  initPasswordToggles, initConsent, initCounters, toast, busy, session, isOpenNow, previewing,
} from './form';

const root = document.querySelector<HTMLElement>('[data-apply]')!;
const form = root.querySelector<HTMLFormElement>('[data-form]')!;

// 모집 기간 밖에 직접 들어오면 사전알림으로 (F-13)
if (!isOpenNow(root.dataset.start!, root.dataset.end!) && !previewing()) location.replace('/notify/');

const $ = <T extends Element>(s: string, r: ParentNode = root) => r.querySelector<T>(s)!;
const sections = [...form.querySelectorAll<HTMLElement>('[data-step]')];
const title = $<HTMLElement>('[data-step-title]');
const count = $<HTMLElement>('[data-step-count]');
const progress = $<HTMLElement>('[data-step-progress]');
const fill = $<HTMLElement>('[data-step-fill]');
const prevBtn = $<HTMLButtonElement>('[data-prev]');
const saveBtn = $<HTMLButtonElement>('[data-save]');
const nextBtn = $<HTMLButtonElement>('[data-next]');
const dialog = document.getElementById('exit-dialog') as HTMLDialogElement;

const defs = new Map<string, FieldDef>(steps.flatMap((s) => s.fields.map((f) => [f.name, f] as const)));
let step = 1;
let dirty = false; // 입력이 있으면 새로고침·닫기에 브라우저 기본 경고
let leaving = false; // 우리가 직접 보내는 이동에는 경고를 띄우지 않음

/* ---------- 값 읽기·쓰기 ---------- */
const el = <T extends HTMLElement = HTMLInputElement>(name: string) => form.elements.namedItem(name) as unknown as T | null;
const val = (name: string) => {
  const e = form.elements.namedItem(name);
  if (e instanceof RadioNodeList) return e.value;
  return (e as HTMLInputElement | null)?.value ?? '';
};
const checked = (name: string) => [...form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)].map((i) => i.value);
const optLabel = (name: string, v: string) => {
  const f = defs.get(name);
  return f && 'options' in f ? f.options.find((o) => o.value === v)?.label ?? v : v;
};

/** 백엔드로 보낼 값 (문서 5의 3장 필드 이름) */
function collect(): Record<string, unknown> {
  const v: Record<string, unknown> = {
    agreeCheck: el(s1.agree.name)?.checked ?? false,
    name: val(s1.name.name).trim(),
    phoneNumber: digits(val(s1.phone.name)),
    tempPassword: val(s1.password.name),
  };
  defs.forEach((f) => {
    if (f.kind === 'checks') v[f.name] = checked(f.name);
    else if (f.kind === 'yearMonth') {
      const y = val(`${f.name}Year`), m = val(`${f.name}Month`);
      v[f.name] = y && m ? `${y}-${m}` : '';
    } else if (f.name === 'hasKdtHistory' || f.name === 'employmentSupport') {
      const s = val(f.name);
      v[f.name] = s === '' ? '' : s === 'true';
    } else v[f.name] = val(f.name).trim();
  });
  v[confirmField.name] = el(confirmField.name)?.checked ?? false;
  v.website = val('website');
  return v;
}

/** 불러온 값 채우기 (이어쓰기·다시 시도) */
function fillValues(v: Record<string, unknown>) {
  const setVal = (name: string, x: unknown) => {
    const e = form.elements.namedItem(name);
    if (!e || x === undefined || x === null) return;
    if (e instanceof RadioNodeList) {
      const arr = Array.isArray(x) ? x.map(String) : [String(x)];
      e.forEach((n) => ((n as HTMLInputElement).checked = arr.includes((n as HTMLInputElement).value)));
    } else if ((e as HTMLInputElement).type === 'checkbox') {
      const box = e as HTMLInputElement;
      box.checked = Array.isArray(x) ? x.map(String).includes(box.value) : x === true;
    } else (e as HTMLInputElement).value = String(x);
  };
  setVal(s1.agree.name, v.agreeCheck);
  setVal(s1.name.name, v.name);
  setVal(s1.phone.name, typeof v.phoneNumber === 'string' ? formatPhone(v.phoneNumber) : '');
  setVal(s1.password.name, v.tempPassword);
  setVal(s1.password.confirmName, v.tempPassword);
  defs.forEach((f) => {
    if (f.kind === 'yearMonth' && typeof v[f.name] === 'string') {
      const [y, m] = (v[f.name] as string).split('-');
      setVal(`${f.name}Year`, y);
      setVal(`${f.name}Month`, m);
    } else setVal(f.name, v[f.name]);
  });
  form.querySelectorAll('[data-count]').forEach((t) => t.dispatchEvent(new Event('input')));
}

const keys = (): Keys => ({ name: val(s1.name.name).trim(), phoneNumber: digits(val(s1.phone.name)), tempPassword: val(s1.password.name) });

/* ---------- 검사 ---------- */
function check(name: string): string {
  const v = val(name);
  if (name === s1.agree.name) return el(name)?.checked ? '' : s1.agree.err;
  if (name === confirmField.name) return el(name)?.checked ? '' : confirmField.err;
  if (name === s1.name.name) {
    const n = len(v);
    if (!n) return s1.name.errRequired;
    return n < s1.name.min || n > s1.name.max ? s1.name.errLength : '';
  }
  if (name === s1.phone.name) return isPhone(v) ? '' : s1.phone.err;
  if (name === s1.password.name) return /^\d{4,20}$/.test(v) ? '' : s1.password.err;
  if (name === s1.password.confirmName) {
    if (!v) return s1.password.err;
    return v === val(s1.password.name) ? '' : s1.password.errMismatch;
  }
  const f = defs.get(name);
  if (!f) return '';
  const need = f.errRequired ?? '';
  switch (f.kind) {
    case 'birth': {
      if (!/^\d{8}$/.test(v)) return need;
      const y = +v.slice(0, 4), m = +v.slice(4, 6), d = +v.slice(6, 8);
      const date = new Date(y, m - 1, d);
      const ok = date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d && y >= 1900 && date <= new Date();
      return ok ? '' : need;
    }
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) && v.trim().length <= f.max ? '' : need;
    case 'yearMonth':
      return val(`${f.name}Year`) && val(`${f.name}Month`) ? '' : need;
    case 'checks':
      return f.required && !checked(f.name).length ? need : '';
    case 'choice':
    case 'radio':
    case 'select':
      return f.required && !v ? need : '';
    case 'text':
    case 'textarea': {
      if (!f.required) return '';
      const n = len(v);
      if (!n) return need;
      return f.min && n < f.min ? f.errLength ?? need : '';
    }
    default:
      return '';
  }
}

const fieldBox = (name: string) => form.querySelector<HTMLElement>(`[data-field][data-name="${name}"]`);

function validateField(name: string) {
  const box = fieldBox(name);
  if (!box) return true;
  const err = check(name);
  setError(box, err);
  return !err;
}

/** 단계 검사: 통과하면 true, 아니면 첫 오류 칸으로 */
function validateStep(n: number, move = true) {
  const sec = sections[n - 1];
  const names = [...sec.querySelectorAll<HTMLElement>('[data-field]')].map((b) => b.dataset.name!);
  const ok = names.map(validateField).every(Boolean);
  if (!ok && move) focusFirstError(sec);
  return ok;
}

// 칸을 벗어날 때 검사 (한 번 입력한 칸만), 고르는 칸은 바꿀 때
form.addEventListener('input', (e) => {
  dirty = true;
  const t = e.target as HTMLElement;
  t.closest<HTMLElement>('[data-field]')?.setAttribute('data-touched', '');
});
form.addEventListener('focusout', (e) => {
  const box = (e.target as HTMLElement).closest<HTMLElement>('[data-field]');
  if (!box || box.dataset.kind === 'choice' || box.dataset.kind === 'radio' || box.dataset.kind === 'checks') return;
  if (box.contains(e.relatedTarget as Node)) return; // 같은 묶음 안에서 옮길 때(연·월)
  if (box.hasAttribute('data-touched') || box.classList.contains('is-error')) validateField(box.dataset.name!);
  // 비밀번호를 고치면 확인 칸도 다시 본다
  if (box.dataset.name === s1.password.name && fieldBox(s1.password.confirmName)?.hasAttribute('data-touched')) validateField(s1.password.confirmName);
});
form.addEventListener('change', (e) => {
  dirty = true;
  const t = e.target as HTMLInputElement;
  const box = t.closest<HTMLElement>('[data-field]');
  if (!box) return;
  // `없음`을 고르면 나머지 해제, 다른 것을 고르면 `없음` 해제
  if (box.dataset.kind === 'checks' && t.checked) {
    const none = box.querySelector<HTMLElement>('[data-none]')?.dataset.none;
    box.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((c) => {
      if (c !== t && (t.value === none || c.value === none)) c.checked = false;
    });
  }
  if (t.type === 'radio' || t.type === 'checkbox' || box.classList.contains('is-error')) validateField(box.dataset.name!);
});

/* ---------- 단계 이동 ---------- */
function show(n: number, focus = true) {
  step = n;
  sections.forEach((s, i) => (s.hidden = i !== n - 1));
  title.textContent = steps[n - 1].title;
  count.textContent = `${n}/6`;
  fill.style.setProperty('--step', String(n));
  progress.setAttribute('aria-valuenow', String(n));
  progress.setAttribute('aria-valuetext', `6단계 중 ${n}단계, ${steps[n - 1].title}`);
  prevBtn.hidden = n === 1;
  saveBtn.hidden = n === 1;
  nextBtn.textContent = n === 6 ? msg.submit : msg.next;
  if (n === 6) buildSummary();
  if (focus) {
    window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
    title.focus({ preventScroll: true });
  }
}

/** 자동 임시저장 (알림 없음, 실패해도 막지 않음) */
function autoSave(nextStep: number) {
  void saveDraft(keys(), { step: nextStep, values: collect() } satisfies Draft);
}

prevBtn.addEventListener('click', () => show(step - 1));

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (step < 6) {
    if (!validateStep(step)) return;
    autoSave(step + 1);
    show(step + 1);
    return;
  }
  // 제출: 모든 단계를 다시 검사, 틀린 단계가 있으면 그 단계로
  for (let n = 1; n <= 6; n++) {
    if (!validateStep(n, false)) {
      if (n !== step) show(n);
      focusFirstError(sections[n - 1]);
      return;
    }
  }
  busy(nextBtn, true, msg.submitting);
  const values = collect();
  const res = await submitApplication(values);
  leaving = true;
  if (res.result === 'closed') {
    session.set(storeKey.closed, true);
    location.href = '/notify/';
    return;
  }
  if (res.result === 'fail') session.set(storeKey.retry, values);
  else session.del(storeKey.retry);
  session.set(storeKey.result, { status: res.result === 'duplicate' ? 'duplicate' : res.result === 'success' ? 'success' : 'fail' });
  location.href = '/apply/done/' + (import.meta.env.DEV ? location.search : '');
});

saveBtn.addEventListener('click', async () => {
  busy(saveBtn, true, msg.save);
  const res = await saveDraft(keys(), { step, values: collect() });
  busy(saveBtn, false);
  if (res.result === 'success') toast('ok', msg.saved[0], msg.saved[1]);
  else toast('fail', msg.saveFail[0], msg.saveFail[1]);
});

/* ---------- 나가기: ①은 바로, ②~⑥은 확인 창 ---------- */
let exitTo = '';
let exitFrom: HTMLElement | null = null;
document.querySelectorAll<HTMLAnchorElement>('[data-exit-link]').forEach((a) => {
  a.addEventListener('click', (e) => {
    if (step === 1) {
      leaving = true;
      return;
    }
    e.preventDefault();
    exitTo = a.href;
    exitFrom = a;
    dialog.showModal();
  });
});
dialog.addEventListener('close', () => exitFrom?.focus());
const exitSave = dialog.querySelector<HTMLButtonElement>('[data-exit-save]')!;
exitSave.addEventListener('click', async () => {
  busy(exitSave, true, msg.exitSave);
  const res = await saveDraft(keys(), { step, values: collect() });
  busy(exitSave, false);
  if (res.result === 'success') {
    leaving = true;
    location.href = exitTo;
  } else {
    exitFrom = null;
    dialog.close();
    toast('fail', msg.saveFail[0], msg.saveFail[1]);
  }
});

window.addEventListener('beforeunload', (e) => {
  if (dirty && !leaving) {
    e.preventDefault();
    e.returnValue = '';
  }
});

/* ---------- ⑥ 요약 ---------- */
function buildSummary() {
  const v = collect();
  const s = (x: unknown) => (typeof x === 'string' && x ? x : '-');
  const b = String(v.birthday ?? '');
  const g = String(v.graduatedDate ?? '').split('-');
  const tools = (v.tools as string[]).map((t) => optLabel('tools', t)).join(', ');
  const lab = (n: string) => {
    const f = defs.get(n)!;
    return f.summaryLabel ?? f.label;
  };
  const bool = (n: string) => (v[n] === '' ? '-' : optLabel(n, String(v[n])));
  const groups: [number, [string, string][]][] = [
    [1, [['개인정보 동의', v.agreeCheck ? '동의' : '-'], ['이름', s(v.name)], ['연락처', formatPhone(String(v.phoneNumber))]]],
    [2, [
      [lab('birthday'), b.length === 8 ? `${b.slice(0, 4)}.${b.slice(4, 6)}.${b.slice(6)}` : '-'],
      [lab('gender'), optLabel('gender', String(v.gender)) || '-'],
      [lab('email'), s(v.email)],
      [lab('region'), s(v.region)],
    ]],
    [3, [
      [lab('learningCardStatus'), optLabel('learningCardStatus', String(v.learningCardStatus)) || '-'],
      [lab('hasKdtHistory'), bool('hasKdtHistory')],
      [lab('employmentSupport'), bool('employmentSupport')],
      [lab('applyRoute'), optLabel('applyRoute', String(v.applyRoute)) || '-'],
    ]],
    [4, [
      [lab('educationStatus'), optLabel('educationStatus', String(v.educationStatus)) || '-'],
      ['학교·전공', `${s(v.schoolName)} · ${s(v.major)}`],
      [lab('graduatedDate'), g.length === 2 ? `${g[0]}년 ${Number(g[1])}월` : '-'],
      [lab('background'), optLabel('background', String(v.background)) || '-'],
    ]],
    [5, [
      [lab('tools'), tools || '-'],
      [lab('certificate'), s(v.certificate)],
      [lab('experience'), s(v.experience)],
      [lab('motivation'), s(v.motivation)],
      [lab('strength'), s(v.strength)],
      [lab('otherEducation'), s(v.otherEducation)],
    ]],
  ];
  const marks = ['①', '②', '③', '④', '⑤'];
  const box = root.querySelector<HTMLElement>('[data-summary]')!;
  box.replaceChildren(
    ...groups.map(([n, rows]) => {
      const card = document.createElement('section');
      card.className = 'summary__card';
      const head = document.createElement('div');
      head.className = 'summary__head';
      const h = document.createElement('h2');
      h.className = 'summary__title';
      h.textContent = `${marks[n - 1]} ${steps[n - 1].title}`;
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'text-link';
      edit.textContent = msg.edit;
      edit.setAttribute('aria-label', `${steps[n - 1].title} ${msg.edit}`);
      edit.addEventListener('click', () => show(n));
      head.append(h, edit);
      const dl = document.createElement('dl');
      dl.className = 'summary__rows';
      rows.forEach(([k, x]) => {
        const row = document.createElement('div');
        row.className = 'summary__row';
        const dt = document.createElement('dt');
        dt.textContent = k;
        const dd = document.createElement('dd');
        dd.textContent = x;
        row.append(dt, dd);
        dl.append(row);
      });
      card.append(head, dl);
      return card;
    }),
  );
}

/* ---------- 시작 ---------- */
initNumberInputs(form);
initPasswordToggles(form);
initConsent(form);
initCounters(form);

// P-05 `불러오기`로 온 경우: 저장한 단계부터 / P-03 `다시 시도`로 온 경우: ⑥부터
const resume = session.get<Draft>(storeKey.resume);
const retry = session.get<Record<string, unknown>>(storeKey.retry);
if (resume?.values) {
  session.del(storeKey.resume);
  fillValues(resume.values);
  show(Math.min(Math.max(resume.step || 1, 1), 6), false);
} else if (retry && new URLSearchParams(location.search).has('retry')) {
  fillValues(retry);
  show(6, false);
  dirty = true;
} else show(1, false);
