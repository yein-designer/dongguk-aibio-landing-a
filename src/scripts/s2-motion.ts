// S2 두 출발점 카드 움직임 [확정, 2026-12-22 요청자]
// - PC(마우스): 카드에 마우스를 올릴 때마다 다시 재생. 평소에는 완성된 그림
// - 휴대폰·태블릿(마우스 없음): 카드가 화면에 들어오면 한 번 재생
// - 움직임 줄이기 설정을 켠 사람에게는 재생하지 않음
// 왼쪽 AI 칩은 CSS(.is-play), 오른쪽 DNA는 아래 캔버스 입자 그림

type Dust = { play: () => void };

const DURATION = 1700; // 전체 길이(ms)
const MOVE = 900; // 입자 하나가 제자리로 오는 시간(ms)

function makeDust(card: HTMLElement): Dust | null {
  const img = card.querySelector<HTMLImageElement>('[data-s2-dna]');
  const cv = card.querySelector<HTMLCanvasElement>('[data-s2-dust]');
  if (!img || !cv) return null;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;

  let raf = 0;
  let built = '';
  let w = 0;
  let h = 0;
  // 움직이는 입자: 목표 위치·출발 위치·색·시작 시각
  let tx: Float32Array, ty: Float32Array, sx: Float32Array, sy: Float32Array, delay: Float32Array;
  let col: Uint32Array;
  // 아주 옅은 빛(배경 번짐)은 움직이지 않고 서서히 나타남
  let faintIdx: Uint32Array, faintCol: Uint32Array;
  let frame: ImageData;
  let buf: Uint32Array;

  const build = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(1, Math.round(cv.clientWidth * dpr));
    h = Math.max(1, Math.round(cv.clientHeight * dpr));
    const key = `${w}x${h}`;
    if (built === key) return;
    cv.width = w;
    cv.height = h;
    const oc = document.createElement('canvas');
    oc.width = w;
    oc.height = h;
    const o = oc.getContext('2d')!;
    o.drawImage(img, 0, 0, w, h);
    const px = new Uint32Array(o.getImageData(0, 0, w, h).data.buffer);
    const moving: number[] = [];
    const faint: number[] = [];
    for (let i = 0; i < px.length; i++) {
      const a = px[i] >>> 24;
      if (a > 26) moving.push(i);
      else if (a > 2) faint.push(i);
    }
    const n = moving.length;
    tx = new Float32Array(n); ty = new Float32Array(n);
    sx = new Float32Array(n); sy = new Float32Array(n);
    delay = new Float32Array(n); col = new Uint32Array(n);
    for (let k = 0; k < n; k++) {
      const i = moving[k];
      const x = i % w, y = (i / w) | 0;
      tx[k] = x; ty[k] = y; col[k] = px[i];
      // 카드 안 아무 곳에서나 출발해 제자리로 모임
      sx[k] = Math.random() * w;
      sy[k] = Math.random() * h;
      // 왼쪽 아래 → 오른쪽 위 순서로 모여 DNA가 그 방향으로 만들어짐 (+ 약간의 흔들림)
      const diag = (x / w) * 0.6 + (1 - y / h) * 0.4;
      delay[k] = diag * (DURATION - MOVE) * 0.85 + Math.random() * 120;
    }
    faintIdx = Uint32Array.from(faint);
    faintCol = new Uint32Array(faint.length);
    for (let k = 0; k < faint.length; k++) faintCol[k] = px[faint[k]];
    frame = ctx.createImageData(w, h);
    buf = new Uint32Array(frame.data.buffer);
    built = key;
  };

  const ease = (t: number) => 1 - Math.pow(1 - t, 3);

  const draw = (t: number) => {
    buf.fill(0);
    const g = Math.min(1, t / DURATION);
    for (let k = 0; k < faintIdx.length; k++) {
      const c = faintCol[k];
      buf[faintIdx[k]] = (c & 0x00ffffff) | ((((c >>> 24) * g) | 0) << 24);
    }
    for (let k = 0; k < tx.length; k++) {
      const p = (t - delay[k]) / MOVE;
      if (p <= 0) continue;
      const e = p >= 1 ? 1 : ease(p);
      const x = (sx[k] + (tx[k] - sx[k]) * e) | 0;
      const y = (sy[k] + (ty[k] - sy[k]) * e) | 0;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const c = col[k];
      // 날아오는 동안은 옅게, 자리에 오면 원래 밝기
      const a = (((c >>> 24) * (0.35 + 0.65 * e)) | 0) << 24;
      const j = y * w + x;
      if ((buf[j] >>> 24) < (a >>> 24)) buf[j] = (c & 0x00ffffff) | a;
    }
    ctx.putImageData(frame, 0, 0);
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    card.classList.remove('is-dna');
  };

  const play = async () => {
    cancelAnimationFrame(raf);
    try {
      if (!img.complete) await img.decode();
      build();
    } catch {
      return;
    }
    card.classList.add('is-dna');
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = now - t0;
      draw(t);
      if (t < DURATION + 60) raf = requestAnimationFrame(tick);
      else stop(); // 끝나면 원래 그림(선명한 이미지)으로 바꿈
    };
    raf = requestAnimationFrame(tick);
  };

  return { play };
}

export function initS2() {
  const cards = [...document.querySelectorAll<HTMLElement>('[data-s2-card]')];
  if (!cards.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  cards.forEach((card) => {
    const dust = makeDust(card);
    const play = () => {
      card.classList.remove('is-play');
      void card.offsetWidth; // 애니메이션을 처음부터 다시 시작
      card.classList.add('is-play');
      dust?.play();
    };
    if (hover) {
      card.addEventListener('mouseenter', play);
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io.disconnect();
            play();
          }
        },
        { threshold: 0.6 },
      );
      io.observe(card);
    }
  });
}
