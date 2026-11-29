/* ============================================================
   Liquid Glass Lab — Phase 2 原型逻辑
   模块：能力检测 / 背景系统 / FPS / 光学系统（SDF 折射 + 镜面高光）
        材质控制器 / 交互物理 / 导航 FLIP / GlassDock / 动效编排
   红线遵守：指针/滚动合并进 rAF；不逐帧 getBoundingClientRect
   （矩形缓存在 pointerenter/scroll 失效时重算）；动画只写
   transform / opacity / clip-path / 注册过的自定义属性。
   ============================================================ */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  /* ================= 1. 能力检测（运行时真实判定） ================= */
  const ua = navigator.userAgent;
  const caps = {
    isFirefox: /Firefox|FxiOS/i.test(ua),
    isIOS: /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    isCoarsePointer: matchMedia('(pointer: coarse)').matches,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    backdropFilter: false,
    chromiumRefraction: false,
  };
  caps.backdropFilter = CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)');
  /* Chromium 判定：window.chrome + UA 双信号（headless 模式下 window.chrome 可能缺失，
     用 UA 兜底；真实 Safari/Firefox 两个信号都不命中）。注意不能用
     @supports (backdrop-filter: url(#f)) —— Safari/Firefox 会误报 true（研究结论 ADR-4）。 */
  caps.chromiumRefraction = caps.backdropFilter && !caps.isFirefox && !caps.isIOS
    && (!!window.chrome || /Chrom(e|ium)|Edg\//.test(ua));

  window.__labCaps = caps;

  const setCap = (id, text) => { const li = $(id); if (li) li.textContent = text; };
  const engineName = caps.isFirefox ? 'Firefox（Gecko）' : caps.isIOS ? 'iOS WebKit' : (window.chrome ? 'Chromium 内核' : '未知内核');
  setCap('#capEngine', `引擎判定：${engineName}（UA 含 ${ua.includes('Edg') ? 'Edg' : ua.includes('Chrome') ? 'Chrome' : ua.includes('Firefox') ? 'Firefox' : ua.includes('Safari') ? 'Safari' : '其他'}）`);
  setCap('#capBackdrop', `backdrop-filter：${caps.backdropFilter ? '支持（blur-only 基类生效）' : '不支持 → html.no-glass 实色降级'}`);
  setCap('#capRefraction', caps.chromiumRefraction
    ? 'SVG 边缘折射：可用（feImage SDF 位移图 + feDisplacementMap，中心平整仅边缘弯光）'
    : 'SVG 边缘折射：本浏览器不可用（仅 Chromium 支持 backdrop-filter: url()）→ 自动回退 blur-only，此为浏览器能力边界，非静态模拟');
  setCap('#capReduced', `prefers-reduced-motion：${caps.reducedMotion ? 'reduce（动效默认关闭）' : 'no-preference'}`);
  setCap('#capPointer', `指针类型：${caps.isCoarsePointer ? 'coarse（触屏：触摸高光 + 按压反馈，禁用磁吸/光标光晕）' : 'fine（鼠标：磁吸 + 镜面跟随启用）'}`);

  if (!caps.backdropFilter) document.documentElement.classList.add('no-glass');

  /* ================= 2. 运动许可 ================= */
  const body = document.body;
  const motionToggle = $('#motionToggle');
  const motionAllowed = () => !body.classList.contains('motion-off') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (caps.reducedMotion) body.classList.add('motion-off');
  const syncMotionBtn = () => {
    const on = !body.classList.contains('motion-off');
    motionToggle.setAttribute('aria-pressed', String(on));
    motionToggle.textContent = on ? '动画 开' : '动画 关';
  };
  motionToggle.addEventListener('click', () => { body.classList.toggle('motion-off'); syncMotionBtn(); });
  syncMotionBtn();

  /* ================= 3. 背景系统 ================= */
  // 3.1 光斑子元素注入每个 bg-layer（transform 动画，CSS keyframes 驱动）
  $$('.bg-layer').forEach(layer => {
    ['b1', 'b2', 'b3', 'b4'].forEach(c => {
      const i = document.createElement('i');
      i.className = `blob ${c}`;
      i.setAttribute('aria-hidden', 'true');
      layer.appendChild(i);
    });
  });

  // 3.2 程序化生成"复杂图片"背景（离线、无网络依赖）
  const makePhotoBG = () => {
    const cv = document.createElement('canvas');
    cv.width = 960; cv.height = 640;
    const ctx = cv.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, '#1e3a8a');
    sky.addColorStop(0.45, '#7c3aed');
    sky.addColorStop(0.75, '#ec4899');
    sky.addColorStop(1, '#f59e0b');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 960, 640);
    // 太阳/月亮光晕
    const sun = ctx.createRadialGradient(700, 430, 10, 700, 430, 220);
    sun.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
    sun.addColorStop(0.4, 'rgba(251, 191, 36, 0.45)');
    sun.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, 960, 640);
    // 两层山体剪影
    ctx.fillStyle = 'rgba(30, 27, 75, 0.82)';
    ctx.beginPath();
    ctx.moveTo(0, 520); ctx.lineTo(140, 380); ctx.lineTo(300, 470);
    ctx.lineTo(430, 340); ctx.lineTo(620, 500); ctx.lineTo(760, 420);
    ctx.lineTo(960, 520); ctx.lineTo(960, 640); ctx.lineTo(0, 640);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(10, 10, 40, 0.92)';
    ctx.beginPath();
    ctx.moveTo(0, 600); ctx.lineTo(180, 480); ctx.lineTo(390, 580);
    ctx.lineTo(560, 470); ctx.lineTo(780, 590); ctx.lineTo(960, 500);
    ctx.lineTo(960, 640); ctx.lineTo(0, 640);
    ctx.closePath(); ctx.fill();
    // 胶片颗粒
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
      ctx.fillRect(Math.random() * 960, Math.random() * 640, 1, 1);
    }
    return cv.toDataURL('image/jpeg', 0.88);
  };
  document.documentElement.style.setProperty('--photo', `url(${makePhotoBG()})`);

  // 3.3 全局背景切换（六大环境，作用于所有舞台）
  const bgBtns = $$('[data-bg-choice]');
  const setBG = (key) => {
    body.dataset.bg = key;
    bgBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.bgChoice === key)));
  };
  bgBtns.forEach(b => b.addEventListener('click', () => setBG(b.dataset.bgChoice)));
  setBG('blobs');

  // 3.4 明暗环境切换（iOS 27：深色自动降透明，CSS data-env 驱动）
  const envToggle = $('#envToggle');
  envToggle.addEventListener('click', () => {
    const dark = document.documentElement.dataset.env === 'dark';
    document.documentElement.dataset.env = dark ? 'light' : 'dark';
    envToggle.setAttribute('aria-pressed', String(!dark));
    envToggle.textContent = dark ? '🌙 深色环境' : '☀️ 浅色环境';
  });

  // 3.5 材质方案切换（Phase 2.5：A 极致透明 / B 平衡 / C 强光学，作用于全局 tokens）
  const glassModeBtns = $$('#glassModeSeg .seg-btn');
  glassModeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      glassModeBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      document.documentElement.dataset.glassmode = btn.dataset.glassMode;
    });
  });
  document.documentElement.dataset.glassmode = 'b';

  // 3.6 导航形态切换（Phase 2.5：三组容器/pill 分离圆角）
  const navShapeBtns = $$('#navShapeSeg .seg-btn');
  navShapeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      navShapeBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      document.documentElement.dataset.navshape = btn.dataset.navShape;
    });
  });
  document.documentElement.dataset.navshape = 'b';

  /* ================= 4. FPS 计（rAF 真实帧率，暴露给测试脚本） ================= */
  const fpsValue = $('#fpsValue');
  const fpsSamples = [];
  window.__labFPS = fpsSamples;
  (() => {
    let frames = 0;
    let last = performance.now();
    const tick = (now) => {
      frames++;
      const span = now - last;
      if (span >= 500) {
        const fps = Math.round(frames * 1000 / span);
        fpsValue.textContent = String(fps);
        fpsSamples.push(fps);
        if (fpsSamples.length > 400) fpsSamples.shift();
        frames = 0; last = now;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })();

  /* ================= 5. 镜面高光系统（单 rAF 批处理） ================= */
  const specState = new Map(); // el -> {rect, x, y, tx, ty, angle, tAngle, o, tO}（元素量少，用 Map 以便遍历）
  const specQueue = new Set();
  let specRAF = 0;

  const flushSpec = () => {
    specRAF = 0;
    specQueue.forEach(el => {
      const st = specState.get(el);
      if (!st) return;
      // lerp：光点与光环都有"液体拖拽感"
      st.x += (st.tx - st.x) * 0.28;
      st.y += (st.ty - st.y) * 0.28;
      st.o += (st.tO - st.o) * 0.3;
      let dA = st.tAngle - st.angle;
      while (dA > 180) dA -= 360;
      while (dA < -180) dA += 360;
      st.angle += dA * 0.22;
      const g = st.glow, a = st.arc;
      if (g) {
        g.style.transform = `translate3d(${st.x - st.glowSize / 2}px, ${st.y - st.glowSize / 2}px, 0)`;
        g.style.opacity = st.o.toFixed(3);
      }
      if (a) a.style.transform = `rotate(${st.angle.toFixed(2)}deg)`;
      if (Math.abs(st.tx - st.x) > 0.5 || Math.abs(st.ty - st.y) > 0.5 || Math.abs(st.tO - st.o) > 0.01 || Math.abs(dA) > 0.5) {
        specQueue.add(el);
      } else {
        specQueue.delete(el);
      }
    });
    if (specQueue.size) specRAF = requestAnimationFrame(flushSpec);
  };
  const enqueueSpec = (el) => {
    specQueue.add(el);
    if (!specRAF) specRAF = requestAnimationFrame(flushSpec);
  };

  const specIntensityInput = $('#optSpecIntensity');
  const getSpecPeak = () => Number(specIntensityInput.value) / 100;

  // 注入高光层并绑定指针状态机（pointerenter 时才读一次 rect，符合红线）
  const mountSpec = (el, { arc = true } = {}) => {
    const glow = document.createElement('div');
    glow.className = 'g-spec';
    glow.setAttribute('aria-hidden', 'true');
    el.appendChild(glow);
    let arcEl = null;
    if (arc) {
      arcEl = document.createElement('div');
      arcEl.className = 'g-arc';
      arcEl.setAttribute('aria-hidden', 'true');
      el.appendChild(arcEl);
    }
    const size = parseFloat(getComputedStyle(glow).width) || 170;
    specState.set(el, {
      glow, arc: arcEl, glowSize: size, rect: null,
      x: 0, y: 0, tx: 0, ty: 0, o: 0, tO: 0, angle: 335, tAngle: 335, fixed: false,
    });

    el.addEventListener('pointerenter', () => {
      const st = specState.get(el);
      st.rect = el.getBoundingClientRect(); // 每次进入读一次，非每帧
      st.tO = getSpecPeak();
      enqueueSpec(el);
    });
    el.addEventListener('pointermove', (e) => {
      const st = specState.get(el);
      if (!st.rect) st.rect = el.getBoundingClientRect();
      const x = e.clientX - st.rect.left;
      const y = e.clientY - st.rect.top;
      if (st.fixed) {
        st.tx = (Number($('#optSpecX').value) / 100) * st.rect.width;
        st.ty = (Number($('#optSpecY').value) / 100) * st.rect.height;
      } else {
        st.tx = clamp(x, 0, st.rect.width);
        st.ty = clamp(y, 0, st.rect.height);
        st.tAngle = (Math.atan2(y - st.rect.height / 2, x - st.rect.width / 2) * 180 / Math.PI + 360 + 335) % 360;
      }
      enqueueSpec(el);
    }, { passive: true });
    el.addEventListener('pointerleave', () => {
      const st = specState.get(el);
      st.tO = 0;
      enqueueSpec(el);
    });
  };

  // 高光强度滑杆 → 全体 --spec-peak（opacity 目标值）
  const specIntensityOut = $('#optSpecIntensityOut');
  specIntensityInput.addEventListener('input', () => {
    specIntensityOut.textContent = `${specIntensityInput.value}%`;
  });

  // 高光位置模式：跟随指针 / 固定（固定时 X/Y 滑杆生效）
  const fixedSliders = $('#fixedSpecSliders');
  $$('#specMode .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('#specMode .seg-btn').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      const fixed = btn.dataset.specMode === 'fixed';
      fixedSliders.hidden = !fixed;
      specState.forEach(st => { st.fixed = fixed; });
    });
  });
  ['optSpecX', 'optSpecY'].forEach(id => {
    $(`#${id}`).addEventListener('input', () => {
      specState.forEach((st, el) => {
        if (!st.fixed || !st.rect) return;
        st.tx = (Number($('#optSpecX').value) / 100) * st.rect.width;
        st.ty = (Number($('#optSpecY').value) / 100) * st.rect.height;
        enqueueSpec(el);
      });
    });
  });

  /* ================= 6. 光学实验室：SDF 边缘折射（仅 Chromium） ================= */
  const defsSvg = $('.defs-svg');
  const NS = 'http://www.w3.org/2000/svg';
  const XLINK = 'http://www.w3.org/1999/xlink';

  /* 圆角矩形 SDF 位移图 v2（Phase 2.5）：
     - canvas 覆盖整个滤镜 region（元素 bbox 外扩 margin），SDF 矩形绘制在元素 bbox 对应位置
       → feImage 占满 region 时 1:1 对齐元素，折射/扩散覆盖完整圆角容器（含四边四角）。
     - R/G 通道 = 位移分量（128 = 0）；位移方向【向内】（边缘内容压缩聚拢，真实玻璃
       边缘的"厚度聚光"观感，替代旧版向外拉伸的塑料膜感）。
     - 剖面 smoothstep（C1 连续）：内边界位移值与导数同时为 0；角部曲率增益 ×1.15。
     - feDisplacementMap: P' = P + scale × (v - 0.5)，故 scale = 强度 × 2。 */
  const LENS_MARGIN = 48; // 滤镜 region 外扩像素：blur 16px 的 3σ=48、折射上限 40px 均在余量内

  const buildMapDataURL = (w, h, radius, band) => {
    const m = LENS_MARGIN;
    const iw = Math.max(4, Math.round(w) + m * 2);
    const ih = Math.max(4, Math.round(h) + m * 2);
    const cv = document.createElement('canvas');
    cv.width = iw; cv.height = ih;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(iw, ih);
    const d = img.data;
    const hw = w / 2, hh = h / 2;
    const ox = m + hw, oy = m + hh; // SDF 矩形中心（canvas 坐标）
    const r = Math.min(radius, hw - 1, hh - 1);
    for (let y = 0; y < ih; y++) {
      for (let x = 0; x < iw; x++) {
        const idx = (y * iw + x) * 4;
        const px = x + 0.5 - ox, py = y + 0.5 - oy;
        const ax = Math.abs(px), ay = Math.abs(py);
        const qx = ax - (hw - r), qy = ay - (hh - r);
        let dist, nx = 0, ny = 0, corner = false;
        if (qx > 0 && qy > 0) {          // 角部
          const len = Math.hypot(qx, qy) || 1e-6;
          dist = len - r;
          nx = (qx / len) * Math.sign(px || 1);
          ny = (qy / len) * Math.sign(py || 1);
          corner = true;
        } else if (qx > qy) {            // 左右边缘更近
          dist = qx - r;
          nx = Math.sign(px || 1);
        } else {                          // 上下边缘更近 / 内部
          dist = qy - r;
          ny = Math.sign(py || 1);
        }
        let ux = 0, uy = 0;
        if (dist > -band) {              // 仅边缘带位移
          const t = clamp(1 + dist / band, 0, 1);
          let f = t * t * (3 - 2 * t);   // smoothstep：C1 连续，内边界无"变形边界"
          if (corner) f = Math.min(f * 1.15, 1); // 角部曲率增益
          ux = -nx * f; uy = -ny * f;    // 向内：边缘压缩聚拢
        }
        d[idx] = Math.round(127.5 + ux * 127.5);
        d[idx + 1] = Math.round(127.5 + uy * 127.5);
        d[idx + 2] = 128;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL('image/png');
  };

  const refractRegistry = new Map(); // el -> {id, img, disp, blurEl, satVal}
  let lensSeq = 0;
  let diffusionPx = 8;               // 扩散滑杆当前值
  let refractionStrength = 10;       // 折射滑杆当前值（px，Phase 2.5 默认回调：14 → 10）

  const parseRadiusPx = (el, w, h) => {
    const raw = getComputedStyle(el).borderTopLeftRadius;
    const v = parseFloat(raw) || 16;
    return Math.min(v, w / 2 - 1, h / 2 - 1);
  };

  const regenerateLens = (rec) => {
    const el = rec.el;
    const w = el.offsetWidth, h = el.offsetHeight;
    if (w < 4 || h < 4) return;
    const radius = parseRadiusPx(el, w, h);
    // Phase 2.5：带宽扩大到 min 边 24%（20–72px），形变带更宽更柔
    const band = clamp(Math.min(w, h) * 0.24, 20, 72);
    const url = buildMapDataURL(w, h, radius, band);
    rec.img.setAttribute('href', url);
    rec.img.setAttributeNS(XLINK, 'xlink:href', url);
    // 滤镜 region 外扩 LENS_MARGIN（修复"边缘一圈材质断层"：blur/位移不再在元素
    // 边界卷积出界——Chromium 对出界输入按透明填充，会 Cutting 掉边缘磨砂。
    // 诊断实证见 PHASE25_DIAGNOSIS.md 问题 A / phase25-diag-region-*.png）
    rec.filter.setAttribute('x', `${(-LENS_MARGIN / w) * 100}%`);
    rec.filter.setAttribute('y', `${(-LENS_MARGIN / h) * 100}%`);
    rec.filter.setAttribute('width', `${(((w + LENS_MARGIN * 2) / w)) * 100}%`);
    rec.filter.setAttribute('height', `${(((h + LENS_MARGIN * 2) / h)) * 100}%`);
  };

  const applyRefraction = (el) => {
    if (!caps.chromiumRefraction) return;
    let rec = refractRegistry.get(el);
    if (!rec) {
      const id = `sdf-lens-${++lensSeq}`;
      const filter = document.createElementNS(NS, 'filter');
      filter.setAttribute('id', id);
      // region 不在此处硬编码——由 regenerateLens 按元素尺寸外扩 LENS_MARGIN 设置
      filter.setAttribute('color-interpolation-filters', 'sRGB');
      const blurEl = document.createElementNS(NS, 'feGaussianBlur');
      blurEl.setAttribute('in', 'SourceGraphic');
      blurEl.setAttribute('stdDeviation', String(diffusionPx));
      blurEl.setAttribute('result', 'diffused');
      const img = document.createElementNS(NS, 'feImage');
      img.setAttribute('preserveAspectRatio', 'none');
      img.setAttribute('result', 'map');
      const disp = document.createElementNS(NS, 'feDisplacementMap');
      disp.setAttribute('in', 'diffused');
      disp.setAttribute('in2', 'map');
      disp.setAttribute('scale', String(refractionStrength * 2));
      disp.setAttribute('xChannelSelector', 'R');
      disp.setAttribute('yChannelSelector', 'G');
      filter.append(blurEl, img, disp);
      defsSvg.appendChild(filter);
      rec = { id, el, filter, img, disp, blurEl };
      refractRegistry.set(el, rec);
      regenerateLens(rec);
      const ro = new ResizeObserver(() => {
        requestAnimationFrame(() => regenerateLens(rec));
      });
      ro.observe(el);
    }
    const sat = getComputedStyle(el).getPropertyValue('--sat') || '1.7';
    // 折射链不再外挂 blur()：扩散统一由滤镜内部的 feGaussianBlur（stdDeviation = 扩散滑杆）承担，
    // 避免"链条 blur + 滤镜内 blur"双重模糊，且保证扩散=0 时位移图直接作用于清晰背景。
    const chain = `url(#${rec.id}) saturate(${sat.trim()})`;
    el.style.backdropFilter = chain;
    el.style.webkitBackdropFilter = chain;
  };

  const removeRefraction = (el) => {
    el.style.backdropFilter = '';
    el.style.webkitBackdropFilter = '';
    el.style.setProperty('--blur', `${diffusionPx}px`);
  };

  const syncRefraction = () => {
    const on = $('#optRefract').checked && caps.chromiumRefraction;
    ['#optPanel', '#optPillRef'].forEach(sel => {
      const el = $(sel);
      if (!el) return;
      if (on) applyRefraction(el); else removeRefraction(el);
    });
    refractRegistry.forEach(rec => {
      rec.disp.setAttribute('scale', String(refractionStrength * 2));
      rec.blurEl.setAttribute('stdDeviation', String(diffusionPx));
    });
  };

  /* ---- 光学开关与滑杆接线 ---- */
  const opticalCaption = $('#opticalCaption');

  $('#optMapping').addEventListener('change', (e) => {
    $('.stage-optical').dataset.optMapping = e.target.checked ? 'on' : 'off';
  });
  const diffusionRange = $('#optDiffusionRange');
  const diffusionOut = $('#optDiffusionOut');
  diffusionRange.addEventListener('input', () => {
    diffusionPx = Number(diffusionRange.value);
    diffusionOut.textContent = `${diffusionPx}px`;
    if ($('#optRefract').checked && caps.chromiumRefraction) {
      refractRegistry.forEach(rec => rec.blurEl.setAttribute('stdDeviation', String(diffusionPx)));
    } else {
      ['#optPanel', '#optPillRef'].forEach(sel => $(sel)?.style.setProperty('--blur', `${diffusionPx}px`));
    }
  });
  $('#optRefract').addEventListener('change', syncRefraction);
  const refractStrengthInput = $('#optRefractStrength');
  const refractOut = $('#optRefractOut');
  refractStrengthInput.addEventListener('input', () => {
    refractionStrength = Number(refractStrengthInput.value);
    refractOut.textContent = `${refractionStrength}px`;
    refractRegistry.forEach(rec => rec.disp.setAttribute('scale', String(refractionStrength * 2)));
  });
  $('#optSpecular').addEventListener('change', (e) => {
    $('.stage-optical').dataset.optSpec = e.target.checked ? 'on' : 'off';
  });
  $('#optFresnel').addEventListener('change', (e) => {
    $('.stage-optical').dataset.optFresnel = e.target.checked ? 'on' : 'off';
  });
  $('#optDepth').addEventListener('change', (e) => {
    $('.stage-optical').dataset.optDepth = e.target.checked ? 'on' : 'off';
  });

  // 初始化各开关 dataset + 能力文案
  const optStage = $('.stage-optical');
  optStage.dataset.optMapping = 'on';
  optStage.dataset.optSpec = 'on';
  optStage.dataset.optFresnel = 'on';
  optStage.dataset.optDepth = 'on';

  if (!caps.chromiumRefraction) {
    $('#optRefract').checked = false;
    $('#optRefract').disabled = true;
    refractStrengthInput.disabled = true;
    opticalCaption.textContent = caps.isFirefox
      ? 'Firefox/Gecko 不支持 backdrop-filter: url() → 折射开关禁用，玻璃自动回退 blur-only 基类（真实能力边界，非降级模拟）。'
      : 'WebKit/iOS 不支持 backdrop-filter: url() → 折射开关禁用，玻璃自动回退 blur-only 基类（真实能力边界，非降级模拟）。';
  } else {
    opticalCaption.textContent = '折射运行中：feImage(SDF) + feDisplacementMap（Phase 2.5：向内压缩剖面，中心平整、四边四角连续弯光）。拖动强度滑杆（0–40px）实时观察。';
  }
  if (!caps.chromiumRefraction) {
    // 非折射环境直接同步 blur-only
    ['#optPanel', '#optPillRef'].forEach(sel => $(sel)?.style.setProperty('--blur', `${diffusionPx}px`));
  }

  /* ================= 7. Material Lab 控制器 ================= */
  const matCustom = $('#matCustom');
  const matOpacity = $('#matOpacity'), matOpacityOut = $('#matOpacityOut');
  const matBlur = $('#matBlur'), matBlurOut = $('#matBlurOut');
  const matSat = $('#matSat'), matSatOut = $('#matSatOut');
  const matDefaults = {
    clear: { a: 0.08, blur: 8, sat: 1.7 },
    regular: { a: 0.22, blur: 12, sat: 1.7 },
    tinted: { a: 0.46, blur: 16, sat: 1.7 },
  };
  const applyMatSliders = (a, blur, sat) => {
    matOpacity.value = a; matOpacityOut.textContent = Number(a).toFixed(2);
    matBlur.value = blur; matBlurOut.textContent = `${blur}px`;
    matSat.value = sat; matSatOut.textContent = Number(sat).toFixed(2);
    matCustom.style.setProperty('--tint-a', String(a));
    matCustom.style.setProperty('--blur', `${blur}px`);
    matCustom.style.setProperty('--sat', String(sat));
  };
  $$('#matSeg .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('#matSeg .seg-btn').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      const def = matDefaults[btn.dataset.materialChoice];
      matCustom.dataset.material = btn.dataset.materialChoice;
      applyMatSliders(def.a, def.blur, def.sat);
    });
  });
  matOpacity.addEventListener('input', () => {
    matOpacityOut.textContent = Number(matOpacity.value).toFixed(2);
    matCustom.style.setProperty('--tint-a', matOpacity.value);
  });
  matBlur.addEventListener('input', () => {
    matBlurOut.textContent = `${matBlur.value}px`;
    matCustom.style.setProperty('--blur', `${matBlur.value}px`);
  });
  matSat.addEventListener('input', () => {
    matSatOut.textContent = Number(matSat.value).toFixed(2);
    matCustom.style.setProperty('--sat', matSat.value);
  });
  $('#matReset').addEventListener('click', () => {
    matCustom.style.removeProperty('--tint-a');
    matCustom.style.removeProperty('--blur');
    matCustom.style.removeProperty('--sat');
    applyMatSliders(0.22, 12, 1.7);
    $$('#matSeg .seg-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.materialChoice === 'regular')));
  });

  /* ================= 8. Interaction Lab：磁吸 / 按压 / 涟漪 ================= */
  // 8.1 磁吸（fine pointer + 动效许可才启用）
  const magnets = $$('.magnetic');
  const magStates = magnets.map(el => ({ el, rect: null, cx: 0, cy: 0, tx: 0, ty: 0, active: false, raf: 0 }));
  const magLerp = (st) => {
    st.cx += (st.tx - st.cx) * 0.18;
    st.cy += (st.ty - st.cy) * 0.18;
    st.el.style.setProperty('--mag-x', `${st.cx.toFixed(2)}px`);
    st.el.style.setProperty('--mag-y', `${st.cy.toFixed(2)}px`);
    if (Math.abs(st.tx - st.cx) > 0.1 || Math.abs(st.ty - st.cy) > 0.1) {
      st.raf = requestAnimationFrame(() => magLerp(st));
    } else {
      st.raf = 0;
      if (!st.active) { // 回弹完成，清理
        st.el.style.setProperty('--mag-x', '0px');
        st.el.style.setProperty('--mag-y', '0px');
      }
    }
  };
  if (!caps.isCoarsePointer) {
    magStates.forEach(st => {
      st.el.addEventListener('pointerenter', () => {
        st.rect = st.el.getBoundingClientRect(); // 进入时读一次
        st.active = true;
      });
      st.el.addEventListener('pointermove', (e) => {
        if (!st.rect) return;
        const dx = e.clientX - (st.rect.left + st.rect.width / 2);
        const dy = e.clientY - (st.rect.top + st.rect.height / 2);
        // 感应半径 = 对角线 × 0.6，位移 = 向量 × 0.18，限幅 6px（MOTION_SPEC B-4）
        const R = Math.hypot(st.rect.width, st.rect.height) * 0.6;
        const d = Math.hypot(dx, dy);
        if (d < R) {
          st.tx = clamp(dx * 0.18, -6, 6);
          st.ty = clamp(dy * 0.18, -6, 6);
        }
        if (!st.raf) st.raf = requestAnimationFrame(() => magLerp(st));
      }, { passive: true });
      st.el.addEventListener('pointerleave', () => {
        st.active = false;
        st.tx = 0; st.ty = 0;
        if (!st.raf) st.raf = requestAnimationFrame(() => magLerp(st));
      });
    });
  }

  // 8.2 按压物理（pointerdown 下沉 90ms / 释放 spring 220ms，CSS class 驱动）
  $$('.pill-btn, .chip, .press-card, .dock-item').forEach(el => {
    el.addEventListener('pointerdown', () => el.classList.add('pressed'), { passive: true });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev =>
      el.addEventListener(ev, () => el.classList.remove('pressed'), { passive: true }));
  });

  // 8.3 点击涟漪（transform 动画，动画结束自清理）
  $$('.pill-btn, .chip, .press-card').forEach(el => {
    el.addEventListener('pointerdown', (e) => {
      if (!motionAllowed()) return;
      const rect = el.getBoundingClientRect();
      const r = document.createElement('span');
      r.className = 'ripple';
      r.setAttribute('aria-hidden', 'true');
      r.style.left = `${e.clientX - rect.left}px`;
      r.style.top = `${e.clientY - rect.top}px`;
      el.appendChild(r);
      r.addEventListener('animationend', () => r.remove());
    }, { passive: true });
  });

  /* ================= 9. Navigation Lab ================= */
  const navPlay = $('#navPlay');
  const labNav = $('#labNav');
  const navLinks = $$('#navLinks .nav-link');
  const indicator = $('#navIndicator');

  const moveIndicator = (btn, animate = true) => {
    if (!btn) return;
    if (!animate) indicator.style.transition = 'none';
    indicator.style.width = `${btn.offsetWidth}px`;
    indicator.style.transform = `translateX(${btn.offsetLeft}px)`;
    if (!animate) { void indicator.offsetHeight; indicator.style.transition = ''; }
  };
  const setActiveNav = (btn, animate = true) => {
    navLinks.forEach(l => l.classList.toggle('is-active', l === btn));
    moveIndicator(btn, animate);
  };
  const initialNav = () => setActiveNav($('#navLinks .nav-link.is-active') || navLinks[0], false);
  initialNav();
  if (document.fonts?.ready) document.fonts.ready.then(() => moveIndicator($('#navLinks .nav-link.is-active'), false));
  window.addEventListener('resize', () => moveIndicator($('#navLinks .nav-link.is-active'), false), { passive: true });

  navLinks.forEach(btn => {
    btn.addEventListener('click', () => {
      setActiveNav(btn);
      const page = $('#np' + btn.dataset.nav.slice(1));
      if (page) navPlay.scrollTo({ top: page.offsetTop, behavior: motionAllowed() ? 'smooth' : 'auto' });
    });
  });

  // 滚动方向形变（C-1：向下 >24px 收缩；向上回滚或到顶恢复）
  (() => {
    let lastY = 0;
    let pending = false;
    const flush = () => {
      pending = false;
      const y = navPlay.scrollTop;
      const dy = y - lastY;
      if (y > 24 && dy > 2) labNav.classList.add('nav-condensed');
      else if (dy < -4 || y <= 24) labNav.classList.remove('nav-condensed');
      lastY = y;
    };
    navPlay.addEventListener('scroll', () => {
      if (!pending) { pending = true; requestAnimationFrame(flush); }
    }, { passive: true });
  })();

  // 下拉菜单（与导航共享材质 + 逐项 stagger；菜单是胶囊的兄弟节点，避免被 overflow:hidden 裁剪）
  const navWrap = $('#navWrap');
  const moreBtn = $('#navMoreBtn');
  const navMenu = $('#navMenu');
  let menuOpen = false;
  const openMenu = () => {
    menuOpen = true;
    navMenu.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => navWrap.classList.add('open')));
    moreBtn.setAttribute('aria-expanded', 'true');
  };
  const closeMenu = () => {
    if (!menuOpen) return;
    menuOpen = false;
    navWrap.classList.remove('open');
    moreBtn.setAttribute('aria-expanded', 'false');
    navMenu.addEventListener('transitionend', () => { if (!menuOpen) navMenu.hidden = true; }, { once: true });
  };
  moreBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    menuOpen ? closeMenu() : openMenu();
  });
  document.addEventListener('pointerdown', (e) => {
    if (menuOpen && !navWrap.contains(e.target)) closeMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) { closeMenu(); moreBtn.focus(); }
  });

  /* ================= 10. GlassDock ================= */
  const dockToggle = $('#dockToggle');
  const labDock = $('#labDock');
  const dockPill = $('.dock-pill');
  const dockItems = $$('.dock-item');
  dockToggle.addEventListener('click', () => {
    const show = labDock.hidden;
    labDock.hidden = !show;
    dockToggle.setAttribute('aria-pressed', String(show));
    dockToggle.textContent = show ? '隐藏移动端 GlassDock' : '显示移动端 GlassDock';
  });
  // 悬停放大（dock 经典交互；触屏禁用，触摸按压走 :active）
  if (!caps.isCoarsePointer) {
    let dockRAF = 0;
    let mx = -1;
    const applyDock = () => {
      dockRAF = 0;
      dockItems.forEach(item => {
        const r = item.getBoundingClientRect(); // 仅在 pointermove 合并帧执行，非每帧常驻
        const c = r.left + r.width / 2;
        const d = Math.abs(mx - c);
        const inf = mx < 0 ? 0 : Math.exp(-(d * d) / (2 * 70 * 70));
        item.style.transform = `translate3d(0, ${(-9 * inf).toFixed(1)}px, 0) scale(${(1 + 0.3 * inf).toFixed(3)})`;
      });
    };
    dockPill.addEventListener('pointermove', (e) => {
      mx = e.clientX;
      if (!dockRAF) dockRAF = requestAnimationFrame(applyDock);
    }, { passive: true });
    dockPill.addEventListener('pointerleave', () => {
      mx = -1;
      if (!dockRAF) dockRAF = requestAnimationFrame(applyDock);
    });
  }

  /* ================= 11. Motion Lab ================= */
  const motionSeq = $('#motionSeq');
  const replayBtn = $('#replayBtn');
  replayBtn.addEventListener('click', () => {
    if (!motionAllowed()) return;
    motionSeq.classList.remove('is-live');
    void motionSeq.offsetWidth; // 强制 reflow 以重启动画
    motionSeq.classList.add('is-live');
  });
  // 首次进入视口自动播放
  const seqIO = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        motionSeq.classList.add('is-live');
        seqIO.disconnect();
      }
    });
  }, { threshold: 0.35 });
  seqIO.observe(motionSeq);

  // Reveal（stagger 70ms，只进一次）
  const revealPlay = $('#revealPlay');
  const tiles = $$('.tile', revealPlay);
  const tileIO = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add('in-view');
        tileIO.unobserve(en.target);
      }
    });
  }, { root: revealPlay, threshold: 0.3 });
  tiles.forEach(t => tileIO.observe(t));

  /* ================= 12. 光标光晕（B-1，单 rAF lerp） ================= */
  const cursorGlow = $('.cursor-glow');
  if (!caps.isCoarsePointer && !caps.reducedMotion) {
    let gx = innerWidth / 2, gy = innerHeight / 2, tx2 = gx, ty2 = gy, glowRAF = 0;
    const glowFlush = () => {
      gx += (tx2 - gx) * 0.12;
      gy += (ty2 - gy) * 0.12;
      cursorGlow.style.transform = `translate3d(${gx - 170}px, ${gy - 170}px, 0)`;
      if (Math.abs(tx2 - gx) > 0.5 || Math.abs(ty2 - gy) > 0.5) {
        glowRAF = requestAnimationFrame(glowFlush);
      } else {
        glowRAF = 0;
      }
    };
    document.addEventListener('pointermove', (e) => {
      tx2 = e.clientX; ty2 = e.clientY;
      cursorGlow.style.opacity = '1';
      if (!glowRAF) glowRAF = requestAnimationFrame(glowFlush);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => {
      cursorGlow.style.opacity = '0';
    });
  }

  /* ================= 13. 挂载高光层（在所有元素就绪后） ================= */
  $$('[data-spec]').forEach(el => mountSpec(el));

  /* ================= 14. 初始化折射（能力允许时） ================= */
  if (caps.chromiumRefraction && $('#optRefract').checked) {
    syncRefraction();
  }

})();
