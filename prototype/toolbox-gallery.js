/* ============================================================
   Toolbox Gallery · 共用横向椭圆卡片轨道交互
   数据源：正式页面与独立原型都读取 toolbox/data.js；本文件不新增资源事实。
   正式页面由 app.js 显式 create({ data-gallery-manual })，原型自动挂载。
   ============================================================ */
(function () {
  'use strict';

  // 品牌视觉只做展示层映射：名称/描述/链接一律来自 data.js，不新增任何资源事实
  const BRANDS = {
    'notegpt-ai-image-generator': { key: 'note', short: 'NoteGPT', mark: 'N' },
    'easemate-ai-image-generator': { key: 'ease', short: 'EaseMate', mark: 'E' },
    'mirage-ai': { key: 'mirage', short: 'Mirage AI', mark: 'M' },
  };

  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);

  const TAU = Math.PI * 2;
  const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pad = (n) => String(n).padStart(2, '0');
  const wrapAngle = (angle) => ((angle + Math.PI) % TAU + TAU) % TAU - Math.PI;

  function create(options) {
    const opts = options || {};
    const stage = opts.stage || document.getElementById('gallery-stage');
    const track = opts.track || document.getElementById('gallery-track');
    const count = opts.count || document.getElementById('gallery-count');
    if (!stage || !track || !count) return null;
    if (stage.__toolboxGallery) return stage.__toolboxGallery;

    let items = Array.isArray(opts.items) ? opts.items.slice() : [];
    let favorites = opts.favorites || null;
    const onFavorite = typeof opts.onFavorite === 'function' ? opts.onFavorite : null;
    const showCategory = !!opts.showCategory;

    let cards = [];
    let N = 0;
    let focus = 0;          // 连续焦点位置；整数表示某张卡片居中
    let tilt = 0;           // 拖动方向性倾斜（度），松手后归零
    let rx = 340;           // 椭圆水平半径
    let rz = 150;           // 椭圆纵深
    let dragDistance = 380; // 拖动多少像素切换约一张卡片
    let raf = 0;
    let drag = null;
    let suppressClick = false;

    const wrapIndex = (index) => ((index % N) + N) % N;

    function cardHtml(item, index) {
      const brand = BRANDS[item.id] || {
        key: 'note',
        short: String(item.name || '').split(/[（(]/)[0],
        mark: String(item.name || '').charAt(0),
      };
      const category = showCategory && item.category
        ? '<span class="gallery-category">' + esc(item.category) + '</span>'
        : '';
      let fav = '';
      if (favorites) {
        const active = favorites.has(item.id);
        fav = '<button class="gallery-fav" type="button" data-gallery-fav="' + esc(item.id) + '"' +
          ' aria-pressed="' + (active ? 'true' : 'false') + '"' +
          ' aria-label="' + (active ? '取消收藏 ' : '收藏 ') + esc(item.name) + '">' +
          '<span aria-hidden="true">' + (active ? '★' : '☆') + '</span></button>';
      }
      return '' +
        '<article class="gallery-card" data-index="' + index + '" data-brand="' + esc(brand.key) + '"' +
        ' role="option" aria-selected="false">' +
          '<div class="gallery-card__head">' +
            '<span class="gallery-mark" aria-hidden="true">' + esc(brand.mark) + '</span>' +
            '<span class="gallery-brand">' + esc(brand.short) + '</span>' + category + fav +
          '</div>' +
          '<h3 class="gallery-title">' + esc(item.name) + '</h3>' +
          '<p class="gallery-desc">' + esc(item.description) + '</p>' +
          '<a class="gallery-link" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">打开工具 <span aria-hidden="true">↗</span></a>' +
        '</article>';
    }

    function syncFavButtons() {
      if (!favorites) return;
      cards.forEach((card) => {
        const button = card.querySelector('.gallery-fav');
        if (!button) return;
        const id = button.getAttribute('data-gallery-fav');
        const item = items.find((entry) => String(entry.id) === id);
        const active = favorites.has(id);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
        button.setAttribute('aria-label', (active ? '取消收藏 ' : '收藏 ') + (item ? item.name : ''));
        button.innerHTML = '<span aria-hidden="true">' + (active ? '★' : '☆') + '</span>';
      });
    }

    function buildCards() {
      N = items.length;
      focus = 0;
      tilt = 0;
      stage.classList.toggle('is-empty', N === 0);
      if (!N) {
        track.innerHTML = '<p class="gallery-empty">没有匹配的资源。</p>';
        count.textContent = '00 / 00';
        cards = [];
        return;
      }
      track.innerHTML = items.map(cardHtml).join('');
      cards = Array.from(track.querySelectorAll('.gallery-card'));
    }

    function measure() {
      if (!N) return;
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
      if (!N) return;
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
      if (!N) return;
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
      if (!N) return;
      const base = Math.round(focus);
      let delta = index - base;
      // 最短循环路径，避免绕远路
      delta = ((delta + N / 2) % N + N) % N - N / 2;
      animateTo(base + delta);
    }

    stage.addEventListener('pointerdown', (event) => {
      if (!N) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      cancelAnimation();
      suppressClick = false;
      const control = event.target.closest('.gallery-fav');
      const card = control ? null : event.target.closest('.gallery-card');
      drag = {
        id: event.pointerId,
        startX: event.clientX,
        lastX: event.clientX,
        moved: false,
        cardIndex: card ? Number(card.dataset.index) : -1,
        favId: control ? control.getAttribute('data-gallery-fav') : null,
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
      const favId = drag.favId;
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
      if (favId && onFavorite) {
        // 触摸拖动后浏览器可能不再派发 click，收藏在 pointerup 直接处理。
        suppressClick = true;
        onFavorite(favId);
        suppressClick = true; // onFavorite 会重建卡片；仍需吞掉本次 click
        return;
      }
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
      const favButton = event.target.closest('.gallery-fav');
      if (favButton && onFavorite) {
        event.preventDefault();
        event.stopPropagation();
        onFavorite(favButton.getAttribute('data-gallery-fav'));
        return;
      }
      const card = event.target.closest('.gallery-card');
      if (card && Number(card.dataset.index) !== wrapIndex(Math.round(focus))) {
        event.preventDefault();
        focusCard(Number(card.dataset.index));
      }
    }, true);

    stage.addEventListener('keydown', (event) => {
      if (!N || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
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

    const instance = {
      setFavorites(nextFavorites) {
        favorites = nextFavorites || favorites;
        syncFavButtons();
      },
      setItems(nextItems, nextFavorites) {
        cancelAnimation();
        drag = null;
        suppressClick = false;
        stage.classList.remove('is-dragging');
        items = Array.isArray(nextItems) ? nextItems.slice() : [];
        if (nextFavorites) favorites = nextFavorites;
        buildCards();
        measure();
      },
    };
    stage.__toolboxGallery = instance;

    buildCards();
    measure();
    return instance;
  }

  window.ToolboxGallery = { create: create };

  // 独立原型：无 data-gallery-manual 标记时自动挂载；正式页面由 app.js 接管。
  function autoMount() {
    const stage = document.getElementById('gallery-stage');
    if (!stage || stage.hasAttribute('data-gallery-manual')) return;
    const data = window.TOOLBOX_DATA && window.TOOLBOX_DATA.resources;
    if (!Array.isArray(data) || data.length < 3) {
      const track = document.getElementById('gallery-track');
      if (track) track.innerHTML = '<p class="gallery-empty">未读取到 Toolbox 资源数据。</p>';
      return;
    }
    create({ stage: stage, items: data.slice(0, 3) });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoMount, { once: true });
  } else {
    autoMount();
  }
})();
