// S2 두 출발점 카드 움직임 [확정, 2026-12-22 요청자]
// - PC(마우스): 카드에 마우스를 올릴 때마다 다시 재생. 평소에는 완성된 그림
// - 휴대폰·태블릿(마우스 없음): 카드가 화면에 들어오면 한 번 재생
// - 움직임 줄이기 설정을 켠 사람에게는 재생하지 않음
// 왼쪽 AI 칩은 CSS(.is-play), 오른쪽 DNA는 아래 캔버스 입자 그림
//
// DNA 형성 순서 (요청자 그림, 2026-12-22). 단계가 많이 겹쳐 빠르게 이어짐(전체 약 1.75초, 2026-12-22 요청: 더 빠르게·겹치게)
//   ① 앞 가닥: 왼쪽 위 → 가운데 → 아래 끝
//   ② 다른 가닥: 위 → 고리 → 오른쪽 아래 끝
//   ③ 흰 가로대: 위에서 아래로 차례로, 하나씩 왼쪽 → 오른쪽으로 그어짐
//   ④ 뒤쪽 흐린 DNA
//   ⑤ 노란 가로대가 마지막에 그어지고 노란 빛이 퍼짐
// 입자마다 몇 단계·몇 번째인지는 순서 지도(s2_bio_order.png)에 색으로 들어 있음
//   R = 단계 × 40, G = 그 단계 안 진행(0~255), B = 가로대 순서(위 → 아래)

type Dust = { ready: () => Promise<boolean>; play: () => Promise<void>; preload: () => void };

// 단계별 시작 시각과 길이(ms)
const STAGE: Record<number, [number, number]> = {
  1: [0, 700],
  2: [250, 700], // ①이 1/3쯤 그려졌을 때 시작
  3: [550, 600], // 가로대 전체가 차례로 시작하는 구간
  4: [800, 600],
  5: [1200, 250],
};
const RUNG = 220; // 가로대 하나가 그어지는 시간
const MOVE = 380; // 입자 하나가 근처에서 제자리로 모여드는 시간
export const DNA_END = 1750; // 전체 길이
const END = DNA_END;
const GLOW_FROM = 1250; // 노란 빛 번짐이 켜지기 시작하는 시각

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = src;
  });
}

function makeDust(card: HTMLElement): Dust | null {
  const img = card.querySelector<HTMLImageElement>('[data-s2-dna]');
  const cv = card.querySelector<HTMLCanvasElement>('[data-s2-dust]');
  if (!img || !cv || !cv.dataset.order) return null;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;

  let orderImg: Promise<HTMLImageElement> | null = null;
  const preload = () => { orderImg ??= loadImage(cv.dataset.order!); };

  let raf = 0;
  let built = '';
  let w = 0;
  let h = 0;
  // 움직이는 입자: 목표 위치·출발 위치·색·나타나는 시각
  let tx: Float32Array, ty: Float32Array, sx: Float32Array, sy: Float32Array, at: Float32Array;
  let col: Uint32Array;
  // 가로대 자리 바탕 빛: 가로대가 그어지기 전에도 주변 옅은 빛과 같은 밝기로 깔아 둠(가로대 모양 그림자가 생기지 않게)
  let baseIdx: Uint32Array, baseA: Uint8Array;
  // 아주 옅은 빛(배경 번짐): 움직이지 않고 서서히 나타남. 노란 빛은 마지막에
  let faintIdx: Uint32Array, faintCol: Uint32Array, faintYellow: Uint8Array;
  let frame: ImageData;
  let buf: Uint32Array;

  const pixels = (src: CanvasImageSource, smooth: boolean) => {
    const oc = document.createElement('canvas');
    oc.width = w;
    oc.height = h;
    const o = oc.getContext('2d')!;
    o.imageSmoothingEnabled = smooth; // 순서 지도는 값이 섞이면 안 되어 가장 가까운 점으로
    o.drawImage(src, 0, 0, w, h);
    return o.getImageData(0, 0, w, h).data;
  };

  const build = (order: HTMLImageElement) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(1, Math.round(cv.clientWidth * dpr));
    h = Math.max(1, Math.round(cv.clientHeight * dpr));
    const key = `${w}x${h}`;
    if (built === key) return;
    cv.width = w;
    cv.height = h;
    const vis = pixels(img, true);
    const px = new Uint32Array(vis.buffer);
    const od = pixels(order, false);
    const reach = 22 * dpr; // 모여드는 거리
    const moving: number[] = [];
    const times: number[] = [];
    const still: number[] = [];
    const base: number[] = []; // 옅은 입자: 자기 단계 시각에 제자리에서 나타남(날아오지 않음)
    const faint: number[] = [];
    for (let i = 0; i < px.length; i++) {
      const a = vis[i * 4 + 3];
      if (a <= 2) continue;
      // 순서 지도에서 이 점(없으면 가까운 이웃 점)의 값을 읽음. 작은 점은 크기를 줄이며 비는 경우가 있음
      let o = i * 4;
      if (od[o + 3] <= 128 && a > 26) { // 옅은 빛(배경 번짐)은 이웃을 찾지 않음: 가로대 옆 빛이 가로대로 잡혀 늦게 켜지면 구멍처럼 보임
        const x0 = i % w, y0 = (i / w) | 0;
        search: for (let rr = 1; rr <= 2; rr++)
          for (let dy = -rr; dy <= rr; dy++)
            for (let dx = -rr; dx <= rr; dx++) {
              const xx = x0 + dx, yy = y0 + dy;
              if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
              const q = (yy * w + xx) * 4;
              if (od[q + 3] > 128 && od[q] >= 20) { o = q; break search; }
            }
      }
      let st = od[o + 3] > 128 ? Math.round(od[o] / 40) : 0;
      // 노란 입자는 이웃 값과 상관없이 마지막(노란 가로대) 단계로
      if (st && a > 26 && vis[i * 4] > vis[i * 4 + 2] + 80 && vis[i * 4 + 1] > vis[i * 4 + 2] + 40) st = 5;
      const t = od[o + 1] / 255;
      if (!STAGE[st]) {
        faint.push(i);
        continue;
      }
      const [s0, len] = STAGE[st];
      const when = st === 3 ? s0 + (od[o + 2] / 255) * len + t * RUNG : s0 + t * len;
      if (a <= 26) still.push(moving.length);
      if (st >= 3 && st !== 4) base.push(i);
      moving.push(i);
      times.push(when + Math.random() * 60);
    }
    const n = moving.length;
    tx = new Float32Array(n); ty = new Float32Array(n);
    sx = new Float32Array(n); sy = new Float32Array(n);
    at = Float32Array.from(times); col = new Uint32Array(n);
    baseIdx = Uint32Array.from(base);
    baseA = Uint8Array.from(base, (i) => Math.min(16, vis[i * 4 + 3]));
    for (let k = 0; k < n; k++) {
      const i = moving[k];
      const x = i % w, y = (i / w) | 0;
      tx[k] = x; ty[k] = y; col[k] = px[i];
      const an = Math.random() * Math.PI * 2, r = reach * (0.3 + 0.7 * Math.random());
      sx[k] = x + Math.cos(an) * r;
      sy[k] = y + Math.sin(an) * r;
    }
    for (const k of still) { sx[k] = tx[k]; sy[k] = ty[k]; }
    faintIdx = Uint32Array.from(faint);
    faintCol = new Uint32Array(faint.length);
    faintYellow = new Uint8Array(faint.length);
    for (let k = 0; k < faint.length; k++) {
      const i = faint[k];
      faintCol[k] = px[i];
      const r = vis[i * 4], g = vis[i * 4 + 1], b = vis[i * 4 + 2];
      faintYellow[k] = r > b + 40 && g > b + 20 ? 1 : 0;
    }
    frame = ctx.createImageData(w, h);
    buf = new Uint32Array(frame.data.buffer);
    built = key;
  };

  const ease = (t: number) => 1 - Math.pow(1 - t, 3);
  const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

  const draw = (t: number) => {
    buf.fill(0);
    const gAll = clamp01(t / GLOW_FROM);
    const gYellow = clamp01((t - GLOW_FROM) / (END - GLOW_FROM - 200));
    for (let k = 0; k < faintIdx.length; k++) {
      const c = faintCol[k];
      if (gAll <= 0) continue;
      let rgb = c & 0x00ffffff;
      if (faintYellow[k]) {
        // 노란 빛 자리: 끝나기 전까지는 같은 밝기의 회색(구멍처럼 비어 보이지 않게), 마지막에 노랑으로
        const R = c & 255, G = (c >>> 8) & 255, B = (c >>> 16) & 255;
        rgb = (R * gYellow + B * (1 - gYellow)) | (((G * gYellow + B * (1 - gYellow)) | 0) << 8) | (B << 16);
      }
      buf[faintIdx[k]] = rgb | ((((c >>> 24) * gAll) | 0) << 24);
    }
    for (let k = 0; k < baseIdx.length; k++) {
      const j = baseIdx[k], a = (baseA[k] * gAll) | 0;
      if ((buf[j] >>> 24) < a) buf[j] = 0x00c8c8c8 | (a << 24);
    }
    for (let k = 0; k < tx.length; k++) {
      const p = (t - at[k]) / MOVE;
      if (p <= 0) continue;
      const e = p >= 1 ? 1 : ease(p);
      const x = (sx[k] + (tx[k] - sx[k]) * e) | 0;
      const y = (sy[k] + (ty[k] - sy[k]) * e) | 0;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const c = col[k];
      // 모여드는 동안은 옅게, 자리에 오면 원래 밝기
      const a = (((c >>> 24) * (0.25 + 0.75 * e)) | 0) << 24;
      const j = y * w + x;
      if ((buf[j] >>> 24) < (a >>> 24)) buf[j] = (c & 0x00ffffff) | a;
    }
    ctx.putImageData(frame, 0, 0);
  };

  // 재생 준비. 순서 지도를 못 불러오면 false: 움직임 없이 완성 그림 그대로
  const ready = async () => {
    preload();
    try {
      const [order] = await Promise.all([orderImg!, img.complete ? Promise.resolve() : img.decode()]);
      build(order);
      return true;
    } catch {
      return false;
    }
  };

  const play = async () => {
    cancelAnimationFrame(raf);
    draw(0); // 지난 회차의 마지막 장면이 남아 비치지 않게
    card.classList.add('is-dna');
    const t0 = performance.now();
    await new Promise<void>((done) => {
      const tick = (now: number) => {
        const t = now - t0;
        draw(t);
        if (t < END) raf = requestAnimationFrame(tick);
        else { card.classList.remove('is-dna'); done(); } // 끝나면 원래 그림(선명한 이미지)으로 바꿈
      };
      raf = requestAnimationFrame(tick);
    });
  };

  return { ready, play, preload };
}

export function initS2() {
  const cards = [...document.querySelectorAll<HTMLElement>('[data-s2-card]')];
  if (!cards.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const FADE_FIRST = 300; // 처음 마우스를 올렸을 때(휴대폰은 화면에 들어왔을 때) 디졸브
  const FADE_LOOP = 500; // 반복 사이 디졸브
  const AI_END = 1550; // 왼쪽 칩: 배선 1초 + 칩 0.8초(0.75초에 시작)

  cards.forEach((card) => {
    const dust = makeDust(card);
    // 한 회차 재생: 완성 그림이 디졸브로 검정 배경이 된 뒤 처음부터 그려짐 [확정, 2026-12-24 요청자]. 끝날 때까지 기다림
    const play = async (fade: number) => {
      if (dust && !(await dust.ready())) return;
      card.classList.remove('is-play');
      void card.offsetWidth; // 칩 애니메이션을 먼저 완전히 떼야 칩도 디졸브됨(안 그러면 바로 사라짐)
      card.style.setProperty('--s2-fade', `${fade}ms`);
      card.classList.add('is-fade');
      await wait(fade);
      card.classList.remove('is-fade');
      void card.offsetWidth; // 애니메이션을 처음부터 다시 시작
      card.classList.add('is-play');
      if (dust) await dust.play();
      else await wait(AI_END);
    };
    // 마우스를 올린 동안 반복. 떼면 하던 회차까지만 마저 그리고 멈춤. 회차 사이에 완성 그림을 0.6초 보여 줌 [확정, 2026-12-22 요청자]
    let hovering = false;
    let running = false;
    const loop = async () => {
      if (running) return;
      running = true;
      let fade = FADE_FIRST;
      while (hovering) {
        await play(fade);
        fade = FADE_LOOP;
        if (hovering) await wait(600);
      }
      running = false;
    };
    // 순서 지도는 카드가 화면 가까이 왔을 때 미리 받아 둠
    if (dust) {
      const near = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { near.disconnect(); dust.preload(); }
      }, { rootMargin: '400px' });
      near.observe(card);
    }
    if (hover) {
      card.addEventListener('mouseenter', () => { hovering = true; loop(); });
      card.addEventListener('mouseleave', () => { hovering = false; });
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io.disconnect();
            play(FADE_FIRST);
          }
        },
        { threshold: 0.6 },
      );
      io.observe(card);
    }
  });
}
