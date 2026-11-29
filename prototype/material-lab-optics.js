/* Liquid Glass 光学实验 Round 1 · V0 基线 / V1 曲面 SDF 折射
   约束：只服务 prototype/material-lab-optics.html；不引入任何依赖；不改正式网站。 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var XLINK_NS = 'http://www.w3.org/1999/xlink';

  /* V1（反馈修正）：只做纯位移。胶囊透明、无扩散/染色/描边；
     位移只发生在圆角与边框附近，中心完全不采样。 */
  var PARAMS = {
    margin: 48,        // 滤镜 region 外扩覆盖 strength 位移
    strength: 14,      // 最大背景位移 px（feDisplacementMap scale = 28）
    bandRatio: 0.30,   // 位移带 / min(w,h)：只占边缘窄带
    bandMin: 14,
    bandMax: 22,
    gamma: 2.20,       // t^gamma：位移强烈集中在边界，中心近零
    bulge: 0.06,       // 极轻微中段隆起，避免硬边
    xGain: 1.05,       // 四边均衡：X 不再明显强于 Y
    yGain: 1.00,       // 修复上下边：与 X 同量级，不提高整体 strength
    cornerGain: 1.20   // 圆角过渡自然，避免角部过冲
  };

  var state = { version: 'v0', scene: 'grid', theme: 'light', proof: false };
  var metrics = {
    mapBuildMs: null, mapBytes: null, mapSize: null, filterRegion: null,
    envSampleMs: null, env: null, frameMs: null, viewport: null, dpr: 1,
    adaptAlpha: null, adaptDensity: null, textScroll: 0
  };
  var textOffset = 0;
  var scrollFrozen = false;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var stage = document.getElementById('stage');
  var nav = document.getElementById('glass-nav');
  var canvas = document.getElementById('bg-canvas');
  var ctx = canvas.getContext('2d', { willReadFrequently: true });
  var defs = document.getElementById('optics-defs');
  var caption = document.getElementById('scene-caption');
  var stateLine = document.getElementById('state-line');
  var metricsGrid = document.getElementById('metrics-grid');
  var envNote = document.getElementById('env-note');
  var feImage = null, feDisp = null, filter = null;
  var mapCache = { key: '', url: '' };
  var dpr = 1;

  function clamp(v, lo, hi) { return Math.min(Math.max(v, lo), hi); }

  /* ---------- 位移图：圆角矩形 SDF + 非线性曲面剖面 ---------- */
  function buildLensMap(w, h, radius) {
    var t0 = performance.now();
    var m = PARAMS.margin;
    var iw = Math.max(4, Math.round(w) + m * 2);
    var ih = Math.max(4, Math.round(h) + m * 2);
    var cv = document.createElement('canvas');
    cv.width = iw; cv.height = ih;
    var c = cv.getContext('2d');
    var img = c.createImageData(iw, ih);
    var data = img.data;
    var hw = w / 2, hh = h / 2;
    var ox = m + hw, oy = m + hh;
    var r = Math.min(radius, hw - 1, hh - 1);
    var band = clamp(Math.min(w, h) * PARAMS.bandRatio, PARAMS.bandMin, PARAMS.bandMax);

    for (var y = 0; y < ih; y++) {
      for (var x = 0; x < iw; x++) {
        var idx = (y * iw + x) * 4;
        var px = x + 0.5 - ox, py = y + 0.5 - oy;
        var ax = Math.abs(px), ay = Math.abs(py);
        var qx = ax - (hw - r), qy = ay - (hh - r);
        var dist, nx = 0, ny = 0, corner = false;
        if (qx > 0 && qy > 0) {
          var len = Math.hypot(qx, qy) || 1e-6;
          dist = len - r;
          nx = (qx / len) * (px < 0 ? -1 : 1);
          ny = (qy / len) * (py < 0 ? -1 : 1);
          corner = true;
        } else if (qx > qy) {
          dist = qx - r;
          nx = px < 0 ? -1 : 1;
        } else {
          dist = qy - r;
          ny = py < 0 ? -1 : 1;
        }

        var ux = 0, uy = 0;
        if (dist > -band) {
          var t = clamp(1 + dist / band, 0, 1);           // 0 = 带内缘，1 = 玻璃边界
          var curve = Math.pow(t, PARAMS.gamma) * (1 + PARAMS.bulge * Math.sin(Math.PI * t));
          var fx = clamp(curve * PARAMS.xGain, 0, 1);
          var fy = clamp(curve * PARAMS.yGain, 0, 1);
          if (corner) {
            fx = clamp(fx * PARAMS.cornerGain, 0, 1);
            fy = clamp(fy * PARAMS.cornerGain, 0, 1);
          }
          ux = -nx * fx;                                  // 向玻璃内部采样 = 边缘放大
          uy = -ny * fy;
        }
        /* 位移 = scale * (channel/255 - 0.5)，满偏 ±127.5 -> ±strength px。 */
        data[idx] = Math.round(127.5 + ux * 127.5);
        data[idx + 1] = Math.round(127.5 + uy * 127.5);
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    var url = cv.toDataURL('image/png');
    metrics.mapBuildMs = performance.now() - t0;
    metrics.mapBytes = url.length;
    metrics.mapSize = iw + '×' + ih;
    return url;
  }

  function installFilter() {
    if (filter) return;
    filter = document.createElementNS(SVG_NS, 'filter');
    filter.setAttribute('id', 'optics-lens');
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    feImage = document.createElementNS(SVG_NS, 'feImage');
    feImage.setAttribute('preserveAspectRatio', 'none');
    feImage.setAttribute('result', 'map');
    feDisp = document.createElementNS(SVG_NS, 'feDisplacementMap');
    feDisp.setAttribute('in', 'SourceGraphic');
    feDisp.setAttribute('in2', 'map');
    feDisp.setAttribute('scale', String(PARAMS.strength * 2));
    feDisp.setAttribute('xChannelSelector', 'R');
    feDisp.setAttribute('yChannelSelector', 'G');
    filter.append(feImage, feDisp);
    defs.appendChild(filter);
  }

  function getRadius() {
    var raw = parseFloat(getComputedStyle(nav).borderTopLeftRadius) || 0;
    return Math.min(raw, nav.offsetWidth / 2 - 1, nav.offsetHeight / 2 - 1);
  }

  function ensureMap() {
    var w = nav.offsetWidth, h = nav.offsetHeight;
    if (w < 4 || h < 4) return null;
    var key = w + 'x' + h + '@' + getRadius();
    if (mapCache.key !== key) {
      mapCache.url = buildLensMap(w, h, getRadius());
      mapCache.key = key;
      var m = PARAMS.margin;
      filter.setAttribute('x', (-m / w * 100) + '%');
      filter.setAttribute('y', (-m / h * 100) + '%');
      filter.setAttribute('width', ((w + m * 2) / w * 100) + '%');
      filter.setAttribute('height', ((h + m * 2) / h * 100) + '%');
      metrics.filterRegion = [-m, -m, w + m * 2, h + m * 2].map(Math.round).join(', ');
    }
    feImage.setAttribute('href', mapCache.url);
    feImage.setAttributeNS(XLINK_NS, 'xlink:href', mapCache.url);
    return mapCache.url;
  }

  /* ---------- 测试背景：四种场景，四版本共用 ---------- */
  function drawScene() {
    var rect = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.max(1, Math.round(rect.width * dpr));
    var ch = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var w = rect.width, h = rect.height;
    var dark = state.theme === 'dark';
    var bg = dark ? '#0b0d12' : '#f8fafc';
    var fg = dark ? 'rgba(226,232,240,0.92)' : 'rgba(15,23,42,0.92)';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (state.scene === 'grid') {
      ctx.strokeStyle = fg;
      for (var x = 0; x <= w; x += 24) {
        ctx.lineWidth = (x % 120 === 0) ? 2 : 1;
        ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); ctx.stroke();
      }
      for (var y = 0; y <= h; y += 24) {
        ctx.lineWidth = (y % 120 === 0) ? 2 : 1;
        ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke();
      }
      ctx.fillStyle = '#ef4444';
      for (var mx = 120; mx < w; mx += 120) ctx.fillRect(mx - 3, 37, 6, 6);
      caption.textContent = '黑白网格 · 24px 栅格 + 红色定位点（y=37）';
    } else if (state.scene === 'text') {
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = fg;
      var off = textOffset % 19;
      for (var li = 0, ty = -19 + off; ty < h; li++, ty += 19) {
        if (li % 11 >= 8) continue; // 段落间隙：滚动时 nav 会经过文字与空白
        ctx.fillText('Refraction test 0123456789  The quick brown fox jumps over the lazy dog · 折射位移验证', 14, ty);
      }
      caption.textContent = '细文字背景 · 12px / 19px 行距 + 段落间隙（滚动模拟）· 检查拉伸与可读性';
      metrics.textScroll = Math.round(textOffset);
    } else if (state.scene === 'blocks') {
      var lightPalette = ['#ef4444', '#3b82f6', '#111827', '#facc15', '#10b981', '#ffffff'];
      var darkPalette = ['#7f1d1d', '#1e3a8a', '#e2e8f0', '#ca8a04', '#065f46', '#0f172a'];
      var palette = dark ? darkPalette : lightPalette;
      for (var bx = 0, i = 0; bx < w; bx += 140, i++) {
        ctx.fillStyle = palette[i % palette.length];
        ctx.fillRect(bx, 0, 140, h / 2);
      }
      for (var bx2 = -50, j = 0; bx2 < w; bx2 += 180, j++) {
        ctx.fillStyle = palette[(j + 2) % palette.length];
        ctx.fillRect(bx2, h / 2, 180, h / 2);
      }
      /* 原色块在导航高度内是纵向纯色，无法暴露上下位移；加两条高对比横带作为测试夹具。
         四版本共用，不参与 V0/V1 差异，只让 Y 方向位移可观察。 */
      ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.fillRect(0, 18, w, 5);
      ctx.fillRect(0, 64, w, 5);
      caption.textContent = '高对比色块 · 含横向高对比带（检查四边折射与色彩混合）';
    } else {
      caption.textContent = '站点原始背景 · CSS 渐变 + 电路线（无像素读取）';
    }
    metrics.viewport = Math.round(rect.width) + '×' + Math.round(rect.height);
    metrics.dpr = dpr;
  }

  /* 真实读取背景像素：仅对 lab 自己绘制的 canvas 场景有效。
     站点场景是 CSS 渐变 + SVG，Web 标准没有读取 backdrop 像素的 API，如实标记不可用。 */
  function sampleEnv() {
    var t0 = performance.now();
    if (state.scene === 'site') {
      metrics.env = { available: false, reason: 'CSS gradient/SVG backdrop cannot be read by JS' };
      metrics.envSampleMs = 0;
      envNote.textContent = '环境采样限制：站点场景由 CSS 渐变 + SVG 绘制，浏览器不提供读取 backdrop 像素的 API；此处不以 IntersectionObserver 切色冒充反射。';
      return;
    }
    var sr = stage.getBoundingClientRect(), nr = nav.getBoundingClientRect();
    var x = clamp(Math.round((nr.left - sr.left) * dpr), 0, canvas.width - 1);
    var y = clamp(Math.round((nr.top - sr.top) * dpr), 0, canvas.height - 1);
    var w = clamp(Math.round(nr.width * dpr), 1, canvas.width - x);
    var h = clamp(Math.round(nr.height * dpr), 1, canvas.height - y);
    var data = ctx.getImageData(x, y, w, h).data;
    function mean(x0, y0, w0, h0) {
      var r = 0, g = 0, b = 0, n = 0;
      for (var yy = y0; yy < y0 + h0; yy += 2) {
        for (var xx = x0; xx < x0 + w0; xx += 2) {
          var k = (yy * w + xx) * 4;
          r += data[k]; g += data[k + 1]; b += data[k + 2]; n++;
        }
      }
      if (!n) return null;
      return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
    }
    metrics.env = {
      available: true,
      top: mean(0, 0, w, Math.max(1, Math.round(h * 0.25))),
      left: mean(0, 0, Math.max(1, Math.round(w * 0.12)), h),
      right: mean(Math.max(0, w - Math.round(w * 0.12)), 0, Math.max(1, Math.round(w * 0.12)), h),
      center: mean(Math.round(w * 0.3), Math.round(h * 0.35), Math.max(1, Math.round(w * 0.4)), Math.max(1, Math.round(h * 0.3)))
    };
    metrics.envSampleMs = performance.now() - t0;
    envNote.textContent = '环境采样：canvas 场景为真实 getImageData 像素读取（顶缘 / 左缘 / 右缘 / 中心）。按本轮反馈已取消环境反射与厚度模拟，读数仅作记录，不参与渲染。';
  }

  /* 文字场景自适应底色：只提高极低上限的 tint，绝不改动 backdrop-filter 位移场。
     只有 lab 自己绘制的 canvas 场景能读像素；站点 CSS 背景如实标记为不可用。 */
  function setAdaptAlpha(next) {
    nav.style.setProperty('--nav-adapt-alpha', next.toFixed(3));
    nav.classList.toggle('nav-adapted', next > 0.03);
    return next;
  }
  function smoothTo(target) {
    var cur = metrics.adaptAlpha || 0;
    var next = cur + (target - cur) * 0.25;
    if (Math.abs(target - cur) < 0.002) next = target;
    return setAdaptAlpha(+next.toFixed(3));
  }
  function updateAdapt() {
    if (state.proof) {
      metrics.adaptAlpha = setAdaptAlpha(0);
      metrics.adaptDensity = null;
      return;
    }
    if (state.version !== 'v1') {
      metrics.adaptAlpha = setAdaptAlpha(0);
      metrics.adaptDensity = null;
      return;
    }
    if (state.scene !== 'text') {
      metrics.adaptDensity = null;
      metrics.adaptAlpha = smoothTo(0);
      return;
    }
    var sr = stage.getBoundingClientRect(), nr = nav.getBoundingClientRect();
    var x = clamp(Math.round((nr.left - sr.left) * dpr), 0, canvas.width - 1);
    var y = clamp(Math.round((nr.top - sr.top) * dpr), 0, canvas.height - 1);
    var w = clamp(Math.round(nr.width * dpr), 1, canvas.width - x);
    var h = clamp(Math.round(nr.height * dpr), 1, canvas.height - y);
    var data;
    try { data = ctx.getImageData(x, y, w, h).data; } catch (e) { data = null; }
    if (!data) { metrics.adaptAlpha = setAdaptAlpha(0); metrics.adaptDensity = null; return; }
    var base = state.theme === 'dark' ? 12 : 248;
    var hit = 0, total = 0;
    for (var yy = 0; yy < h; yy += 4) {
      for (var xx = 0; xx < w; xx += 4) {
        var k = (yy * w + xx) * 4;
        var lum = 0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2];
        if (Math.abs(lum - base) > 24) hit++;
        total++;
      }
    }
    var density = total ? hit / total : 0;
    var cap = state.theme === 'dark' ? 0.24 : 0.16;   // 上限：保留折射可见
    metrics.adaptDensity = +density.toFixed(3);
    metrics.adaptAlpha = smoothTo(clamp(density * 2.0, 0, cap));
  }

  function renderMetrics() {
    var band = clamp(Math.min(nav.offsetWidth, nav.offsetHeight) * PARAMS.bandRatio, PARAMS.bandMin, PARAMS.bandMax);
    var items = [
      ['导航尺寸', nav.offsetWidth + '×' + nav.offsetHeight + ' px'],
      ['位移图尺寸', metrics.mapSize || '—'],
      ['位移图生成', metrics.mapBuildMs == null ? '—' : metrics.mapBuildMs.toFixed(1) + ' ms'],
      ['位移图体积', metrics.mapBytes == null ? '—' : (metrics.mapBytes / 1024).toFixed(1) + ' KB (base64)'],
      ['滤镜区域 (px)', metrics.filterRegion || '—'],
      ['V1 位移场', strengthText() + ' · 边缘带 ' + band.toFixed(0) + 'px · γ' + PARAMS.gamma + ' · 纯位移无扩散'],
      ['环境读取', metrics.env && metrics.env.available ? metrics.envSampleMs.toFixed(2) + ' ms · 真实像素' : '不可用（CSS 背景）'],
      ['文字适配底色', state.version !== 'v1' ? '仅 V1' :
        (state.scene === 'text' ? 'alpha ' + (metrics.adaptAlpha || 0).toFixed(3) + ' · 文字密度 ' + Math.round((metrics.adaptDensity || 0) * 100) + '%' :
          (state.scene === 'site' ? '不可用（CSS 背景）' : 'alpha 0.000（无文字）'))],
      ['rAF 帧间隔', metrics.frameMs == null ? '采样中…' : metrics.frameMs.toFixed(1) + ' ms（仅参考）'],
      ['视口 / DPR', metrics.viewport + ' @' + metrics.dpr + 'x']
    ];
    metricsGrid.innerHTML = items.map(function (it) {
      return '<div class="readout-item"><b>' + it[0] + '</b><span>' + it[1] + '</span></div>';
    }).join('');
    stateLine.textContent = state.version.toUpperCase() + ' · ' +
      ({ grid: '黑白网格', text: '细文字', blocks: '高对比色块', site: '站点原始背景' })[state.scene] +
      ' · ' + (state.theme === 'dark' ? '深色' : '浅色') +
      ' · ' + (state.proof ? '纯位移验证' : '常规模式');
  }

  function strengthText() {
    return 'strength ' + PARAMS.strength + 'px / scale ' + (PARAMS.strength * 2);
  }

  function apply() {
    document.body.classList.toggle('dark', state.theme === 'dark');
    document.body.classList.toggle('proof', state.proof);
    stage.dataset.scene = state.scene;
    nav.dataset.version = state.version;

    document.querySelectorAll('[data-version]').forEach(function (btn) {
      var on = btn.dataset.version === state.version;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('[data-scene]').forEach(function (btn) {
      var on = btn.dataset.scene === state.scene;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    var themeBtn = document.getElementById('theme-toggle');
    themeBtn.textContent = state.theme === 'dark' ? '切换到浅色' : '切换到深色';
    themeBtn.setAttribute('aria-pressed', String(state.theme === 'dark'));
    document.getElementById('proof-toggle').checked = state.proof;

    installFilter();
    if (state.version === 'v1') {
      var url = ensureMap();
      if (url) nav.classList.add('svg-refraction');
    } else {
      nav.classList.remove('svg-refraction');
    }
    drawScene();
    sampleEnv();
    updateAdapt();
    renderMetrics();
  }

  function bind() {
    document.querySelectorAll('[data-version]').forEach(function (btn) {
      btn.addEventListener('click', function () { state.version = btn.dataset.version; apply(); });
    });
    document.querySelectorAll('[data-scene]').forEach(function (btn) {
      btn.addEventListener('click', function () { state.scene = btn.dataset.scene; apply(); });
    });
    document.getElementById('theme-toggle').addEventListener('click', function () {
      state.theme = state.theme === 'dark' ? 'light' : 'dark'; apply();
    });
    document.getElementById('proof-toggle').addEventListener('change', function (e) {
      state.proof = e.target.checked; apply();
    });
    var resizeRaf = 0;
    new ResizeObserver(function () {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(function () {
        mapCache.key = '';
        apply();
      });
    }).observe(stage);
  }

  function frameProbe() {
    var ts = [], last = performance.now(), probed = false;
    function tick(t) {
      var dt = Math.min(50, t - last); last = t;
      if (!probed) {
        ts.push(dt);
        if (ts.length >= 90) {
          var sorted = ts.slice(5).sort(function (a, b) { return a - b; });
          metrics.frameMs = sorted[Math.floor(sorted.length / 2)];
          probed = true;
          renderMetrics();
        }
      }
      if (!document.hidden && state.scene === 'text' && state.version === 'v1' && !reduceMotion && !scrollFrozen) {
        textOffset = (textOffset + dt * 0.03) % 19;
        drawScene();
      }
      if (state.version === 'v1') updateAdapt();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  window.__optics = {
    state: state,
    params: PARAMS,
    metrics: metrics,
    ready: false,
    setState: function (next) {
      Object.keys(next).forEach(function (k) { if (k in state) state[k] = next[k]; });
      apply();
    },
    setScrollFrozen: function (v) { scrollFrozen = !!v; },
    getMetrics: function () { return JSON.parse(JSON.stringify(metrics)); },
    getRects: function () {
      var s = stage.getBoundingClientRect(), n = nav.getBoundingClientRect();
      return {
        stage: { x: s.x, y: s.y, w: s.width, h: s.height },
        nav: { x: n.x, y: n.y, w: n.width, h: n.height }
      };
    }
  };

  bind();
  apply();
  frameProbe();
  window.__optics.ready = true;
})();
