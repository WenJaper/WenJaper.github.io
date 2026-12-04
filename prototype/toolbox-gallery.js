/* ============================================================
   Toolbox Gallery · 独立原型交互
   数据来自正式 toolbox/data.js（只读，不修改）；本文件只服务
   prototype/toolbox-gallery.html，不进入正式 Toolbox。
   ============================================================ */
(function () {
  'use strict';

  const stage = document.getElementById('gallery-stage');
  const track = document.getElementById('gallery-track');
  const count = document.getElementById('gallery-count');
  const data = window.TOOLBOX_DATA && window.TOOLBOX_DATA.resources;

  if (!stage || !track || !count) return;
  if (!Array.isArray(data) || data.length < 3) {
    track.innerHTML = '<p class="gallery-noscript">未读取到 Toolbox 资源数据。</p>';
    return;
  }

  // 品牌视觉只做展示层映射：名称/描述/链接一律来自 data.js，不新增任何资源事实
  const BRANDS = {
    'notegpt-ai-image-generator': { key: 'note', short: 'NoteGPT', mark: 'N' },
    'easemate-ai-image-generator': { key: 'ease', short: 'EaseMate', mark: 'E' },
    'mirage-ai': { key: 'mirage', short: 'Mirage AI', mark: 'M' },
  };

  const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);

  const resources = data.slice(0, 3);
  track.innerHTML = resources.map((item, index) => {
    const brand = BRANDS[item.id] || { key: 'note', short: item.name.split(/[（(]/)[0], mark: item.name.charAt(0) };
    return '' +
      '<article class="gallery-card" data-index="' + index + '" data-brand="' + esc(brand.key) + '" role="option" aria-selected="false">' +
        '<div class="gallery-card__head">' +
          '<span class="gallery-mark" aria-hidden="true">' + esc(brand.mark) + '</span>' +
          '<span class="gallery-brand">' + esc(brand.short) + '</span>' +
        '</div>' +
        '<h3 class="gallery-title">' + esc(item.name) + '</h3>' +
        '<p class="gallery-desc">' + esc(item.description) + '</p>' +
        '<a class="gallery-link" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">打开工具 <span aria-hidden="true">↗</span></a>' +
      '</article>';
  }).join('');

  const cards = Array.from(track.querySelectorAll('.gallery-card'));
  const N = cards.length;
  const TAU = Math.PI * 2;
  const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');

  let focus = 0;          // 连续焦点位置；整数表示某张卡片居中
  let tilt = 0;           // 拖动方向性倾斜（度），松手后归零
  let rx = 340;           // 椭圆水平半径
  let rz = 150;           // 椭圆纵深
  let dragDistance = 380; // 拖动多少像素切换约一张卡片
  let raf = 0;
  let drag = null;
  let suppressClick = false;

  const wrapAngle = (angle) => ((angle + Math.PI) % TAU + TAU) % TAU - Math.PI;
  const wrapIndex = (index) => ((index % N) + N) % N;
  const pad = (n) => String(n).padStart(2, '0');

  function measure() {
    const width = stage.clientWidth;
    const cardW = width < 700
      ? Math.round(Math.min(260, width * 0.66))
      : Math.round(Math.min(320, width * 0.34));
    stage.style.setProperty('--card-w', cardW + 'px');
    rx = width < 700
      ? Math.max(130, width * 0.46)
      : Math.max(240, Math.min(width * 0.42, 400));
    rz = cardW * (width < 700 ? 0.36 : 0.46);
    dragDistance = Math.max(160, rx * 1.12);
    render();
  }

  function render() {
    const step = TAU / N;
    cards.forEach((card, index) => {
      const angle = wrapAngle((index - focus) * step);
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const depth = (cos + 1) / 2; // 中心 1，侧面 0.25，背面 0
      const x = sin * rx;
      const y = (1 - cos) * 7;
      const z = (cos - 1) * rz;
      const rotateY = sin * 26;
      const scale = 0.84 + 0.16 * cos;
      const rotateZ = tilt * (0.3 + depth * 0.7);
      const opacity = 0.46 + 0.54 * depth;
      const brightness = 0.86 + 0.14 * depth;

      card.style.transform =
        'translate(-50%, -50%) translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, ' + z.toFixed(1) + 'px)' +
        ' rotateY(' + rotateY.toFixed(2) + 'deg) rotateZ(' + rotateZ.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
      card.style.opacity = opacity.toFixed(3);
      card.style.filter = 'brightness(' + brightness.toFixed(3) + ')';
      card.style.zIndex = String(10 + Math.round(depth * 20));
      card.setAttribute('aria-selected', index === wrapIndex(Math.round(focus)) ? 'true' : 'false');
    });
    count.textContent = pad(wrapIndex(Math.round(focus)) + 1) + ' / ' + pad(N);
  }

  function cancelAnimation() {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function animateTo(target) {
    cancelAnimation();
    const from = focus;
    const fromTilt = tilt;
    const delta = target - from;

    if (reduceMq.matches || Math.abs(delta) < 0.001) {
      focus = wrapIndex(Math.round(target));
      tilt = 0;
      render();
      return;
    }

    // easeOutCubic：起步有重量，收尾安静贴合中心
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const duration = Math.min(620, 300 + Math.abs(delta) * 190);
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const e = ease(p);
      focus = from + delta * e;
      tilt = fromTilt * (1 - e);
      render();
      if (p < 1) {
        raf = requestAnimationFrame(step);
      } else {
        raf = 0;
        focus = wrapIndex(Math.round(target));
        tilt = 0;
        render();
      }
    };
    raf = requestAnimationFrame(step);
  }

  function focusCard(index) {
    const base = Math.round(focus);
    let delta = index - base;
    // 三张卡片的最短循环路径，避免绕远路
    delta = ((delta + N / 2) % N + N) % N - N / 2;
    animateTo(base + delta);
  }

  stage.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    cancelAnimation();
    suppressClick = false;
    const card = event.target.closest('.gallery-card');
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      moved: false,
      cardIndex: card ? Number(card.dataset.index) : -1,
      samples: [{ x: event.clientX, t: performance.now() }],
    };
    // 按下时不接管指针：否则 click 会被重定向到画廊，中心卡片外链无法打开。
    // 只有确认是横向拖动后才 setPointerCapture。
    stage.classList.add('is-dragging');
    stage.focus({ preventScroll: true });
  });

  stage.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.lastX;
    if (!drag.moved && Math.abs(event.clientX - drag.startX) > 6) {
      drag.moved = true;
      suppressClick = true;
      try { stage.setPointerCapture(event.pointerId); } catch (error) { /* 合成事件无需捕获 */ }
    }
    if (drag.moved) {
      event.preventDefault(); // 横向拖动时不让浏览器接管手势
      focus -= dx / dragDistance;
      const now = performance.now();
      drag.samples.push({ x: event.clientX, t: now });
      if (drag.samples.length > 8) drag.samples.shift();
      const first = drag.samples[0];
      const velocity = (event.clientX - first.x) / Math.max(1, now - first.t);
      tilt = Math.max(-4, Math.min(4, -velocity * 2.4));
      render();
    }
    drag.lastX = event.clientX;
  }, { passive: false });

  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const moved = drag.moved;
    const cardIndex = drag.cardIndex;
    const samples = drag.samples;
    try { stage.releasePointerCapture(drag.id); } catch (error) { /* 已释放则忽略 */ }
    stage.classList.remove('is-dragging');
    drag = null;

    if (moved) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const velocity = (last.x - first.x) / Math.max(1, last.t - first.t); // px/ms
      const projected = focus - (velocity / dragDistance) * 180;
      const base = Math.round(focus);
      const target = Math.max(base - 1, Math.min(base + 1, Math.round(projected)));
      animateTo(target);
      return;
    }

    tilt = 0;
    if (cardIndex >= 0 && cardIndex !== wrapIndex(Math.round(focus))) {
      suppressClick = true; // 侧卡点击只聚焦，不打开外链
      focusCard(cardIndex);
    }
  }

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  stage.addEventListener('click', (event) => {
    if (suppressClick) {
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
      return;
    }
    const card = event.target.closest('.gallery-card');
    if (card && Number(card.dataset.index) !== wrapIndex(Math.round(focus))) {
      event.preventDefault();
      focusCard(Number(card.dataset.index));
    }
  }, true);

  stage.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    animateTo(Math.round(focus) + (event.key === 'ArrowRight' ? 1 : -1));
  });

  reduceMq.addEventListener('change', () => {
    cancelAnimation();
    tilt = 0;
    focus = wrapIndex(Math.round(focus));
    render();
  });

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; measure(); });
  }, { passive: true });

  measure();
})();
