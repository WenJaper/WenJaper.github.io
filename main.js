/* ============================================================
   WenJaper 个人网站 · 液态玻璃交互
   无依赖、无构建步骤；所有内容来自本文件顶部配置或 GitHub 公开 API。
   视觉体系（Phase 3 迁移 + 悬浮胶囊导航，B 平衡玻璃）：
   - 导航为悬浮圆角液态玻璃胶囊（不再通栏吸顶）；
   - 控制层（导航 / 幽灵按钮 / 状态卡 / 回顶）使用 .glassy 液态玻璃；
     内容层（统计 / 技能 / 作品 / 联系）保持实色卡片。
   - 降级链路：不支持 backdrop-filter → .no-glass 实色；
     Chromium → header 挂 .svg-refraction 叠加 SDF 折射（唯一折射件）；
     移动端 / 触屏 → 不开折射，blur 降为 12px。
   ============================================================ */

const GITHUB_USER = 'WenJaper';
const API_USER = `https://api.github.com/users/${GITHUB_USER}`;
const API_REPOS = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated&type=owner`;
const MAX_PROJECTS = 6;
const THEME_STORAGE_KEY = 'wenjaper-theme';

const $ = (selector) => document.querySelector(selector);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

async function getJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

/* ---------- 导航 ---------- */
function setupNavigation() {
  const toggle = $('#nav-toggle');
  const links = $('#nav-links');

  const closeMenu = () => {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '打开菜单');
  };

  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  });

  links.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.nav') && links.classList.contains('open')) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  const sections = [...document.querySelectorAll('main section[id]')];
  const navAnchors = [...links.querySelectorAll('a[href^="#"]')];
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navAnchors.forEach((anchor) => {
        anchor.classList.toggle('active', anchor.getAttribute('href') === `#${entry.target.id}`);
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((section) => observer.observe(section));
}

/* ---------- 滚动动画 / 回到顶部 ---------- */
function setupScrollEffects() {
  const revealItems = document.querySelectorAll('.reveal');
  // 含玻璃后代的容器改为纯位移入场（reveal-solid），避免祖先 opacity<1 截断 backdrop 采样
  revealItems.forEach((item) => {
    if (item.querySelector('.glassy')) item.classList.add('reveal-solid');
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  const toTop = $('#to-top');
  window.addEventListener('scroll', () => {
    toTop.classList.toggle('visible', window.scrollY > 400);
  }, { passive: true });
  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('#year').textContent = new Date().getFullYear();
}

/* ---------- 液态玻璃能力检测 ---------- */
function setupGlassSupport() {
  const root = document.documentElement;
  const supportsBlur = typeof CSS !== 'undefined' && CSS.supports
    && (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'));
  if (!supportsBlur) root.classList.add('no-glass');
}

/* ---------- 深浅主题：保留原有功能，不新增玻璃组件 ---------- */
function setupThemeToggle() {
  const toggle = $('#theme-toggle');
  if (!toggle) return;

  const media = window.matchMedia('(prefers-color-scheme: dark)');
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  } catch (error) {
    // 隐私模式或受限环境不允许存储时，仍可正常切换主题。
  }

  const hasSavedTheme = savedTheme === 'dark' || savedTheme === 'light';
  const initialTheme = hasSavedTheme ? savedTheme : (media.matches ? 'dark' : 'light');

  const applyTheme = (theme, persist = false) => {
    const dark = theme === 'dark';
    document.body.classList.toggle('dark', dark);
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式');

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', dark ? '#0b0d12' : '#f7f9fd');

    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
      } catch (error) {
        // 存储不可用不影响本次主题切换。
      }
    }
  };

  applyTheme(initialTheme);
  toggle.addEventListener('click', () => {
    applyTheme(document.body.classList.contains('dark') ? 'light' : 'dark', true);
  });

  if (!hasSavedTheme) {
    const onSystemThemeChange = (event) => applyTheme(event.matches ? 'dark' : 'light');
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onSystemThemeChange);
    else if (typeof media.addListener === 'function') media.addListener(onSystemThemeChange);
  }
}

/* ---------- 导航 SDF 折射（最小移植自实验室 Phase 2.5 验收方案） ----------
   真折射 = 圆角矩形 SDF 位移图 + feDisplacementMap：
   中心严格零位移，边缘带 smoothstep 向内压缩（无整面噪声位移）。
   背景扩散由滤镜内 feGaussianBlur(16) 承担，与 blur-only 态观感一致，
   因此折射 ON/OFF 的唯一差异就是边缘位移（可像素级验证）。 */
const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';
const REFRACTION = {
  margin: 48,     // 滤镜 region 外扩 px：覆盖 blur 3σ 与最大位移，防边缘材质断层
  band: 30,       // 边缘折射带宽度 px（实际按 min 边 24% 自适应，clamp 20–72）
  strength: 10,   // 最大位移 px（feDisplacementMap scale = strength × 2；Phase 2.5 验收默认值）
  diffusion: 16,  // 滤镜内背景扩散 px（与 --glass-blur 一致）
};

function setupHeaderRefraction() {
  const header = document.querySelector('.site-header');
  const root = document.documentElement;
  if (!header || root.classList.contains('no-glass')) return;
  const defs = document.getElementById('sdf-defs');
  if (!defs || typeof ResizeObserver === 'undefined') return;

  const ua = navigator.userAgent;
  const chromium = /Chrome|Chromium|Edg\//.test(ua) && !/Firefox|FxiOS/.test(ua);
  if (!chromium) return; // 其余引擎保持 blur-only（@supports 会误报 url() 支持，故用 UA 判定）

  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const shouldApply = () =>
    !window.matchMedia('(max-width: 768px)').matches
    && !window.matchMedia('(pointer: coarse)').matches;

  // 悬浮胶囊的真实圆角来自计算样式（--nav-r: 20px），SDF 按它建模
  const parseRadiusPx = (el, w, h) => {
    const raw = getComputedStyle(el).borderTopLeftRadius;
    const v = parseFloat(raw) || 0;
    return Math.min(v, w / 2 - 1, h / 2 - 1);
  };

  /* 位移图：canvas 尺寸 = 元素 + 两侧 margin，元素矩形中心位于画布中心。
     R/G 通道 = X/Y 位移分量（128 = 零位移）；距边缘 band 内沿法线向内压缩。 */
  const buildMap = (w, h, radius) => {
    const m = REFRACTION.margin;
    const iw = Math.max(4, Math.round(w) + m * 2);
    const ih = Math.max(4, Math.round(h) + m * 2);
    const cv = document.createElement('canvas');
    cv.width = iw; cv.height = ih;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(iw, ih);
    const d = img.data;
    const hw = w / 2, hh = h / 2;
    const ox = m + hw, oy = m + hh; // 元素矩形中心（canvas 坐标）
    const r = Math.min(radius, hw - 1, hh - 1); // 胶囊圆角（非通栏直角）
    const band = clamp(Math.min(w, h) * 0.24, 20, 72);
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
        if (dist > -band) {              // 仅边缘带位移，中心严格为零
          const t = clamp(1 + dist / band, 0, 1);
          let f = t * t * (3 - 2 * t); // smoothstep：C1 连续，内边界无变形分界线
          if (corner) f = Math.min(f * 1.15, 1); // 角部曲率增益（实验室验收参数）
          ux = -nx * f; uy = -ny * f;    // 向内：边缘压缩聚拢（真实玻璃边缘聚光方向）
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

  // 滤镜节点（全站唯一实例）：feGaussianBlur(扩散) → feImage(位移图) → feDisplacementMap
  const filter = document.createElementNS(SVG_NS, 'filter');
  filter.setAttribute('id', 'sdf-lens');
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const feBlur = document.createElementNS(SVG_NS, 'feGaussianBlur');
  feBlur.setAttribute('in', 'SourceGraphic');
  feBlur.setAttribute('stdDeviation', String(REFRACTION.diffusion));
  feBlur.setAttribute('result', 'diffused');
  const feImg = document.createElementNS(SVG_NS, 'feImage');
  feImg.setAttribute('preserveAspectRatio', 'none');
  feImg.setAttribute('result', 'map');
  const feDisp = document.createElementNS(SVG_NS, 'feDisplacementMap');
  feDisp.setAttribute('in', 'diffused');
  feDisp.setAttribute('in2', 'map');
  feDisp.setAttribute('scale', String(REFRACTION.strength * 2));
  feDisp.setAttribute('xChannelSelector', 'R');
  feDisp.setAttribute('yChannelSelector', 'G');
  filter.append(feBlur, feImg, feDisp);
  defs.appendChild(filter);

  let lastW = 0, lastH = 0, rafId = 0;
  const rebuild = () => {
    const w = header.offsetWidth, h = header.offsetHeight;
    if (w < 4 || h < 4) return;
    if (w === lastW && h === lastH) return; // 尺寸未变不重建，防重复初始化
    lastW = w; lastH = h;
    const t0 = performance.now();
    const url = buildMap(w, h, parseRadiusPx(header, w, h));
    feImg.setAttribute('href', url);
    feImg.setAttributeNS(XLINK_NS, 'xlink:href', url);
    const m = REFRACTION.margin;
    // region 外扩：blur 出界采样按透明填充会切掉边缘磨砂（实验室诊断实证）
    filter.setAttribute('x', `${(-m / w) * 100}%`);
    filter.setAttribute('y', `${(-m / h) * 100}%`);
    filter.setAttribute('width', `${((w + m * 2) / w) * 100}%`);
    filter.setAttribute('height', `${((h + m * 2) / h) * 100}%`);
    header.dataset.sdfRebuildMs = (performance.now() - t0).toFixed(1);
  };

  const apply = () => {
    if (!shouldApply()) {
      header.classList.remove('svg-refraction'); // 移动端/触屏：折射归零，回退 blur-only
      return;
    }
    rebuild();
    // 滤镜节点就绪后再挂类，避免 url() 短暂指向空滤镜导致整条声明失效
    header.classList.add('svg-refraction');
  };

  apply();
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      if (header.classList.contains('svg-refraction')) rebuild();
      else apply();
    });
  });
  ro.observe(header);
  window.matchMedia('(max-width: 768px)').addEventListener('change', apply);
  window.matchMedia('(pointer: coarse)').addEventListener('change', apply);
}

/* ---------- 可选：导航滚动收缩（默认关闭，需要时把开关改为 true） ---------- */
const NAV_CONDENSE_ENABLED = false;
function setupNavCondense() {
  if (!NAV_CONDENSE_ENABLED) return;
  const header = document.querySelector('.site-header');
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    header.classList.toggle('nav-condensed', y > lastY && y > 120);
    lastY = y;
  }, { passive: true });
}

/* ---------- 用 GitHub 资料填充首屏数据 ---------- */
async function loadProfile() {
  try {
    const user = await getJson(API_USER);
    if (user.avatar_url) $('#github-avatar').src = user.avatar_url;
    if (typeof user.public_repos === 'number') $('#stat-repos').textContent = user.public_repos;
    if (typeof user.followers === 'number') $('#stat-followers').textContent = user.followers;
    if (user.created_at) $('#stat-year').textContent = new Date(user.created_at).getFullYear();
  } catch (error) {
    // API 不可用（离线 / 限流）时保留 HTML 中的静态兜底数字与头像
    console.info('GitHub 资料加载失败，使用静态内容。', error.message);
  }
}

/* ---------- 用公开仓库生成作品卡片 ---------- */
async function loadProjects() {
  try {
    const repos = await getJson(API_REPOS);
    if (!Array.isArray(repos) || repos.length === 0) return;

    const cards = repos.slice(0, MAX_PROJECTS).map((repo) => {
      const updated = repo.pushed_at
        ? new Date(repo.pushed_at).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
        : '';
      return `
        <article class="project-card">
          <span class="project-tag">${escapeHtml(repo.language || 'Project')}</span>
          <h3>${escapeHtml(repo.name)}</h3>
          <p>${escapeHtml(repo.description || '这个项目还没有填写描述。')}</p>
          <div class="project-meta">
            <span>★ ${Number(repo.stargazers_count) || 0}</span>
            ${updated ? `<span>更新于 ${escapeHtml(updated)}</span>` : ''}
          </div>
          <a href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer">查看仓库 <span aria-hidden="true">→</span></a>
        </article>`;
    }).join('');

    $('#project-grid').innerHTML = cards;
  } catch (error) {
    // 失败时保留 HTML 中的默认卡片
    console.info('GitHub 仓库加载失败，使用静态作品卡片。', error.message);
  }
}

setupNavigation();
setupScrollEffects();
setupGlassSupport();
setupThemeToggle();
setupHeaderRefraction();
setupNavCondense();
loadProfile();
loadProjects();
