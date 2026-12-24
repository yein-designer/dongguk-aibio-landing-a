// 랜딩(P-01) 인터랙션: 섹션 탭, 커리큘럼, 프로젝트 탭, 넘겨보기, FAQ, 문의·공유
import { notice, reduceMotion } from './common';

/* ── 섹션 탭: 지금 보는 섹션 강조 (F-02) ── */
function initSectionTabs() {
  const nav = document.querySelector<HTMLElement>('[data-section-tabs]');
  if (!nav) return;
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-tab]')];
  const sections = links.map((a) => document.getElementById(a.dataset.tab!)).filter(Boolean) as HTMLElement[];
  const setActive = (id: string | null) => {
    links.forEach((a) => {
      const on = a.dataset.tab === id;
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
      if (on && nav.scrollWidth > nav.clientWidth) {
        nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: reduceMotion() ? 'auto' : 'smooth' });
      }
    });
  };
  let ticking = false;
  const update = () => {
    ticking = false;
    const line = nav.getBoundingClientRect().bottom + 24;
    let current: string | null = null;
    for (const s of sections) if (s.getBoundingClientRect().top <= line) current = s.id;
    // S5-2~S8은 다음 탭(지원 혜택) 섹션 전까지 `프로젝트`로 남는다
    setActive(current);
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

/* ── S4 커리큘럼 (F-04) ── */
function initCurriculum() {
  const root = document.querySelector<HTMLElement>('[data-curriculum]');
  if (!root) return;
  const segs = [...root.querySelectorAll<HTMLButtonElement>('[data-cur-seg]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-cur-panel]')];
  const accs = [...root.querySelectorAll<HTMLButtonElement>('[data-cur-acc]')];
  const handle = root.querySelector<HTMLElement>('[data-cur-handle]')!;
  const bar = root.querySelector<HTMLElement>('[data-cur-bar]')!;
  const names = accs.map((a) => a.textContent!.replace(/\s+/g, ' ').trim());
  let index = 0;
  // 처음에는 시안처럼 손잡이가 막대 왼쪽 끝, 칸은 채우지 않음 (내용은 01 공통기초)
  let untouched = true;
  const fills = segs.map((s) => s.querySelector<HTMLElement>('.cur__seg-fill'));
  const last = segs.length - 1;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let curX = 0; // 손잡이(채움 끝)의 지금 위치
  let raf = 0;

  const endX = (i: number) => {
    const s = segs[i];
    return s.offsetLeft + s.offsetWidth;
  };
  // 손잡이 위치 x까지 노랑을 한 줄로 이어 채움 [확정, 2026-12-22 요청자]
  // 칸마다 따로 채우지 않고 왼쪽부터 x까지 이어지게. '취업 연계'는 채움 대신 노란 점선이 같은 방향으로 그어지거나 지워짐
  const paint = (x: number) => {
    curX = x;
    handle.style.left = `${x}px`;
    segs.forEach((s, k) => {
      const r = Math.max(0, Math.min(1, (x - s.offsetLeft) / s.offsetWidth));
      if (k === last) s.style.setProperty('--end-p', String(r));
      else if (fills[k]) fills[k]!.style.transform = `scaleX(${r})`;
      s.classList.toggle('is-filled', k === last ? r > 0.5 : r >= 0.5);
    });
  };
  // 지금 위치에서 목표 위치까지 일정한 속도로 미끄러지며 채움
  const slideTo = (x: number) => {
    cancelAnimationFrame(raf);
    const from = curX, dist = Math.abs(x - from);
    if (reduce || dist < 1 || !bar.offsetWidth) { paint(x); return; }
    const dur = Math.max(300, Math.min(900, (dist / bar.offsetWidth) * 1100));
    const t0 = performance.now();
    const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      paint(from + (x - from) * ease(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  const placeHandle = () => { cancelAnimationFrame(raf); paint(untouched ? 0 : endX(index)); };

  const select = (i: number, fromAcc = false, initial = false) => {
    if (!initial) untouched = false;
    index = Math.max(0, Math.min(last, i));
    segs.forEach((s, k) => s.setAttribute('aria-pressed', String(k === index)));
    const mobile = window.matchMedia('(max-width: 1023px)').matches;
    panels.forEach((p, k) => {
      if (mobile && fromAcc) return;
      p.hidden = k !== index;
    });
    accs.forEach((a, k) => a.setAttribute('aria-expanded', String(!panels[k].hidden)));
    handle.setAttribute('aria-valuenow', String(index + 1));
    handle.setAttribute('aria-valuetext', names[index]);
    if (initial) placeHandle();
    else slideTo(endX(index));
  };

  segs.forEach((s, i) => s.addEventListener('click', () => select(i)));
  accs.forEach((a, i) =>
    a.addEventListener('click', () => {
      panels[i].hidden = !panels[i].hidden;
      a.setAttribute('aria-expanded', String(!panels[i].hidden));
    }),
  );
  handle.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); select(index + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); select(index - 1); }
    if (e.key === 'Home') { e.preventDefault(); select(0); }
    if (e.key === 'End') { e.preventDefault(); select(last); }
  });
  // 손잡이 끌기: 좌우 양방향, 끄는 동안 채움이 따라오고 놓은 위치의 칸이 선택됨
  handle.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(raf);
    untouched = false;
    handle.setPointerCapture(e.pointerId);
    handle.classList.add('is-dragging');
    const rect = bar.getBoundingClientRect();
    const move = (ev: PointerEvent) => paint(Math.max(0, Math.min(rect.width, ev.clientX - rect.left)));
    const up = (ev: PointerEvent) => {
      handle.classList.remove('is-dragging');
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      const x = ev.clientX - rect.left;
      let pick = last;
      for (let k = 0; k < segs.length; k++) {
        if (x < segs[k].offsetLeft + segs[k].offsetWidth) { pick = k; break; }
      }
      select(pick);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  });
  window.addEventListener('resize', placeHandle);
  select(0, false, true);
  // 섹션에 처음 도착하면 손잡이가 한 칸 움직여 '01 공통기초'를 채움 (그 전에 직접 골랐으면 그대로) [확정, 2026-12-22 요청자]
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    if (untouched && bar.offsetWidth) window.setTimeout(() => { if (untouched) select(0); }, 300);
  }, { threshold: 0.6 });
  io.observe(bar);
}

/* ── S5 프로젝트 탭 (F-05): 좌우 화살표로 이동 ── */
function initTabs() {
  document.querySelectorAll<HTMLElement>('[data-tabs]').forEach((root) => {
    const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    // 오른쪽 내용의 등장 순서: 위에서 아래로, 왼쪽에서 오른쪽으로
    // 다음 것이 시작되기까지의 간격(ms). 순서표는 원+글자(150) 뒤 선(200)이 다 그어지면 다음 원
    const STEP: Record<string, number> = { x: 80, week: 350 };
    tabs.forEach((t) => {
      let at = 0;
      document.getElementById(t.getAttribute('aria-controls')!)
        ?.querySelectorAll<HTMLElement>('[data-rise]')
        .forEach((el) => {
          el.style.setProperty('--d', `${at}ms`);
          at += STEP[el.dataset.rise!] ?? 45;
        });
    });
    const activate = (i: number, focus = false) => {
      // 노란 선 방향: 아래 탭으로 가면 새 선이 위→아래로 그어지고 이전 선도 아래로 빠짐. 위 탭으로 가면 반대
      const prev = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      if (prev >= 0 && prev !== i) {
        const down = i > prev;
        tabs[i].style.setProperty('--bar-from', down ? 'top' : 'bottom');
        tabs[prev].style.setProperty('--bar-from', down ? 'bottom' : 'top');
      }
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const p = document.getElementById(t.getAttribute('aria-controls')!);
        if (!p) return;
        p.hidden = !on;
        // 다른 탭으로 바뀔 때만 내용이 차례로 올라옴 (같은 탭을 다시 누르면 그대로)
        if (prev !== i) p.classList.toggle('is-enter', on);
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activate(i));
      t.addEventListener('keydown', (e) => {
        const n = tabs.length;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); activate((i + 1) % n, true); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); activate((i - 1 + n) % n, true); }
        if (e.key === 'Home') { e.preventDefault(); activate(0, true); }
        if (e.key === 'End') { e.preventDefault(); activate(n - 1, true); }
      });
    });
  });
}

/* ── 넘겨보기 (F-06): 이전·다음·점·끌기. 자동 넘김 없음 ── */
function initCarousels() {
  document.querySelectorAll<HTMLElement>('[data-carousel]').forEach((root) => {
    const mode = root.dataset.carousel;
    const track = root.querySelector<HTMLElement>('[data-carousel-track]')!;
    const slides = [...root.querySelectorAll<HTMLElement>('[data-carousel-slide]')];
    const dots = [...root.querySelectorAll<HTMLButtonElement>('[data-carousel-dots] button')];
    const prev = root.querySelector<HTMLButtonElement>('[data-carousel-prev]');
    const next = root.querySelector<HTMLButtonElement>('[data-carousel-next]');
    let index = 0;
    const n = slides.length;
    // 시안대로 끝과 처음이 이어진다 (화살표는 늘 켜짐)
    const go = (i: number) => {
      index = ((i % n) + n) % n;
      if (mode === 'stack') {
        slides.forEach((s, k) => {
          let pos = k - index;
          if (pos > n / 2) pos -= n;
          if (pos < -n / 2) pos += n;
          s.dataset.pos = String(Math.abs(pos) > 1 ? Math.sign(pos) * 2 : pos);
          s.setAttribute('aria-hidden', String(pos !== 0));
          s.inert = pos !== 0;
        });
      } else {
        track.style.transform = `translateX(${-index * 100}%)`;
        slides.forEach((s, k) => { s.setAttribute('aria-hidden', String(k !== index)); s.inert = k !== index; });
      }
      dots.forEach((d, k) => d.setAttribute('aria-current', String(k === index)));
    };
    prev?.addEventListener('click', () => go(index - 1));
    next?.addEventListener('click', () => go(index + 1));
    dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    });
    // 끌기·밀기
    let startX = 0;
    let dragging = false;
    track.addEventListener('pointerdown', (e) => { startX = e.clientX; dragging = true; });
    window.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
    });
    track.addEventListener('dragstart', (e) => e.preventDefault());
    go(0);
  });
}

/* ── FAQ (F-07) ── */
function initFaq() {
  const root = document.querySelector<HTMLElement>('[data-faq]');
  if (!root) return;
  const filters = [...root.querySelectorAll<HTMLButtonElement>('[data-faq-filter]')];
  const items = [...root.querySelectorAll<HTMLElement>('[data-faq-cat]')];
  const empty = root.querySelector<HTMLElement>('[data-faq-empty]')!;
  filters.forEach((f) =>
    f.addEventListener('click', () => {
      const cat = f.dataset.faqFilter!;
      filters.forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
      let shown = 0;
      items.forEach((it) => {
        const on = cat === '전체' || it.dataset.faqCat === cat;
        it.hidden = !on;
        if (on) shown++;
      });
      empty.hidden = shown > 0;
    }),
  );
  root.querySelectorAll<HTMLButtonElement>('.faq__q').forEach((q) =>
    q.addEventListener('click', () => {
      const open = q.getAttribute('aria-expanded') === 'true';
      q.setAttribute('aria-expanded', String(!open));
    }),
  );
}

/* ── 문의·공유 (F-08) ── */
function initHelp() {
  const kakao = document.querySelector<HTMLAnchorElement>('[data-kakao]');
  kakao?.addEventListener('click', (e) => {
    if (kakao.getAttribute('href') === '#') {
      e.preventDefault();
      notice('카카오톡 채널은 준비 중이에요');
    }
  });
  const btn = document.querySelector<HTMLButtonElement>('[data-copy-link]');
  const fallback = document.querySelector<HTMLElement>('[data-copy-fallback]');
  btn?.addEventListener('click', async () => {
    const url = location.origin + location.pathname;
    try {
      await navigator.clipboard.writeText(url);
      notice('링크를 복사했어요');
    } catch {
      if (fallback) {
        const touch = matchMedia('(pointer: coarse)').matches;
        fallback.textContent = `${url}\n${touch ? '주소를 길게 눌러 복사해 주세요' : '주소를 선택해 복사해 주세요'}`;
        fallback.style.whiteSpace = 'pre-line';
        fallback.hidden = false;
      }
    }
  });
}

initSectionTabs();
initCurriculum();
initTabs();
initCarousels();
initFaq();
initHelp();
