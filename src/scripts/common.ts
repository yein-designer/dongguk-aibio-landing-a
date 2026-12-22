// 모든 페이지 공통: 안내 창 열고 닫기, 하단 알림, 스크롤 등장

export const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 화면 아래 알림 2초 (링크 복사 등) */
let noticeTimer = 0;
export function notice(text: string, ms = 2000) {
  const el = document.querySelector<HTMLElement>('[data-notice]');
  if (!el) return;
  el.textContent = text;
  el.classList.add('is-show');
  clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => el.classList.remove('is-show'), ms);
}

/** 안내 창: 연 버튼으로 초점이 돌아감, 창 밖 누르기·Esc·닫기로 닫힘 */
export function initModals() {
  let opener: HTMLElement | null = null;
  document.querySelectorAll<HTMLElement>('[data-modal-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = document.getElementById(btn.dataset.modalOpen!) as HTMLDialogElement | null;
      if (!d) return;
      opener = btn;
      d.showModal();
    });
  });
  document.querySelectorAll<HTMLDialogElement>('dialog').forEach((d) => {
    d.addEventListener('click', (e) => {
      if (e.target === d) d.close();
    });
    d.querySelectorAll('[data-modal-close]').forEach((b) => b.addEventListener('click', () => d.close()));
    d.addEventListener('close', () => {
      opener?.focus();
      opener = null;
    });
  });
}

/** 스크롤 등장 (F-10): 섹션 진입 시 위→아래 순서로 0.4초, 80ms 간격 */
export function initReveal() {
  const items = document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-reveal="load"])');
  if (reduceMotion() || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.05 },
  );
  items.forEach((el) => io.observe(el));
}

initModals();
initReveal();
