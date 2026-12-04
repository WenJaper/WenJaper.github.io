/* ============================================================
   WenJaper 个人网站 · 液态玻璃交互（Phase 1：契约 v2.0 实施）
   无依赖、无构建步骤；所有内容来自本文件顶部配置或 GitHub 公开 API。
   视觉体系：
   - 导航为悬浮圆角液态玻璃胶囊；控制层 .glassy（L1/L2 分档见 style.css）；
     内容层保持实色卡片（L3，不上玻璃）。
   - 降级链路：不支持 backdrop-filter → .no-glass 实色；
     Chromium → 结构检测 + 位移图生成校验 + 资源解码验证全部通过才挂折射类
     （dataset.sdfState: active / suspended / degraded，degraded 为终态保留 blur-only）；
     折射桌面与移动均保留（C3），参数按视口+Pointer 分两档（refractionTier）；
     能力检测替代 UA 嗅探须先经真实浏览器验证（1.8⑥ 纪律），验证前保留 UA 兜底。
   ============================================================ */

const GITHUB_USER = 'WenJaper';
const API_USER = `https://api.github.com/users/${GITHUB_USER}`;
const API_REPOS = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated&type=owner`;
const MAX_PROJECTS = 6;
const THEME_STORAGE_KEY = 'wenjaper-theme';

/* ---------- 全站动效：渐进增强开关 ----------
   CSS 默认所有内容可见；只有本脚本成功运行到这里才开启隐藏态与 JS 缓动。
   若后续初始化抛错，1.2s 兜底会撤销 data-reveal，避免首屏长时间空白。 */
const motionRoot = document.documentElement;
motionRoot.dataset.smoothScroll = 'ready';
motionRoot.dataset.reveal = 'ready';
setTimeout(() => {
  if (motionRoot.dataset.revealReady !== '1') motionRoot.removeAttribute('data-reveal');
}, 1200);

/* ---------- 锚点平滑滚动 ----------
   自写 RAF + easeInOutCubic（慢起 / 中段加速 / 慢收），覆盖原生 scroll-behavior；
   固定导航以实际底边补偿；用户滚轮、触摸、按键立刻接管，不与手动滚动打架。 */
let smoothScrollRaf = 0;

function cancelSmoothScroll() {
  if (!smoothScrollRaf) return;
  cancelAnimationFrame(smoothScrollRaf);
  smoothScrollRaf = 0;
}

function scrollToY(target) {
  cancelSmoothScroll();
  const doc = document.documentElement;
  const maxY = Math.max(0, doc.scrollHeight - window.innerHeight);
  const end = Math.max(0, Math.min(target, maxY));
  const start = window.scrollY || doc.scrollTop || 0;
  const distance = end - start;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || Math.abs(distance) < 2) {
    window.scrollTo(0, end);
    return;
  }
  const duration = Math.min(900, Math.max(360, 260 + Math.abs(distance) * 0.42));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let begin = 0;
  const step = (now) => {
    if (!begin) begin = now;
    const p = Math.min(1, (now - begin) / duration);
    window.scrollTo(0, start + distance * ease(p));
    smoothScrollRaf = p < 1 ? requestAnimationFrame(step) : 0;
  };
  smoothScrollRaf = requestAnimationFrame(step);
}

function scrollToAnchor(id) {
  const target = document.getElementById(id);
  if (!target) return false;
  const header = document.querySelector('.site-header');
  const offset = header ? Math.max(0, header.getBoundingClientRect().bottom) + 14 : 24;
  scrollToY(window.scrollY + target.getBoundingClientRect().top - offset);
  return true;
}

window.addEventListener('wheel', cancelSmoothScroll, { passive: true });
window.addEventListener('touchstart', cancelSmoothScroll, { passive: true });
window.addEventListener('pointerdown', cancelSmoothScroll, { passive: true });
window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
    cancelSmoothScroll();
  }
});

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0
    || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (!event.target.closest) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link || link.hasAttribute('download')) return;
  const hash = link.getAttribute('href');
  if (!hash || hash === '#') return;
  let id;
  try { id = decodeURIComponent(hash.slice(1)); } catch (error) { return; }
  if (!document.getElementById(id)) return;
  event.preventDefault();
  scrollToAnchor(id);
  if (location.hash !== hash) history.pushState(null, '', hash);
});

window.addEventListener('popstate', () => {
  if (!location.hash) { scrollToY(0); return; }
  try { scrollToAnchor(decodeURIComponent(location.hash.slice(1))); } catch (error) { /* 无效 hash 忽略 */ }
});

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
  const navEl = toggle.closest('.nav');
  const headerEl = toggle.closest('.site-header');

  const mobileMq = window.matchMedia('(max-width: 900px)');

  /* 独立阴影层（移动端菜单）：面板阴影不能放在面板自身——iOS Safari 等引擎的
     clip-path 不裁剪 box-shadow，水滴铺张过程中阴影从圆弧外露出形成"底部半圆
     深色晕"。改为 body 下的兄弟层承载阴影、与面板同几何、随 open/close 用同一
     560ms 同缓动淡入淡出：阴影全程连续，无突然出现/消失，跨引擎渲染一致。
     （不能用 wrapper + drop-shadow 替代：祖先 filter 会形成 backdrop root，
     再次杀死面板的 backdrop-filter 毛玻璃——Round 6 已验证过同类问题。） */
  const shadow = document.createElement('div');
  shadow.className = 'nav-links-shadow';
  shadow.setAttribute('aria-hidden', 'true');

  /* 面板搬出 header（仅移动端）：祖先 .site-header 的 backdrop-filter 会形成
     backdrop root，Chrome 实测其后代的 backdrop-filter 采样不到 header 矩形
     之外的内容——面板悬浮在 header 下方，blur/折射完全失效（只剩 tint 白底）。
     搬到 body 下 fixed 定位后毛玻璃与 SDF 折射正常。桌面搬回 .nav 行内布局。 */
  const positionPanel = () => {
    if (links.parentElement !== document.body) return;
    const hr = headerEl.getBoundingClientRect();
    // 等效于原 absolute left:0;right:0 + min-width:220 相对胶囊的几何
    const w = Math.max(220, hr.width);
    links.style.position = 'fixed';
    links.style.top = `${hr.bottom + 8}px`;
    links.style.left = `${hr.left}px`;
    links.style.width = `${w}px`;
    links.style.margin = '0';
    links.style.zIndex = '49'; // 低于 header(50)，不遮三条杠；盖住页面内容
    // 阴影层与面板同几何（z 48，垫在面板之下、页面内容之上）
    shadow.style.top = links.style.top;
    shadow.style.left = links.style.left;
    shadow.style.width = links.style.width;
    shadow.style.height = `${links.offsetHeight}px`;
  };
  const applyPanelPlacement = () => {
    if (mobileMq.matches) {
      if (headerEl && links.parentElement === navEl) {
        document.body.appendChild(links);
        document.body.appendChild(shadow);
        closeMenu(); // 跨断点迁移先收起：open/clip 状态不复位会造成面板直接常显
      }
      positionPanel();
    } else {
      if (shadow.parentElement) shadow.remove();
      if (links.parentElement !== navEl && navEl) {
        closeMenu();
        navEl.insertBefore(links, toggle.nextSibling);
        links.style.cssText = ''; // 清除 fixed 内联样式，回归桌面行内布局
      }
    }
  };

  /* 水滴铺张原点：clip-path circle 从三条杠按钮中心扩散摊开。
     --drop-x/y = 按钮中心相对面板坐标（可为负值 = 按钮在面板上方），
     --drop-r = 按钮中心到面板最远角的距离（铺张终点半径）。 */
  const setDropOrigin = () => {
    const tr = toggle.getBoundingClientRect();
    const lr = links.getBoundingClientRect();
    if (!lr.width || !lr.height) return;
    const x = tr.left + tr.width / 2 - lr.left;
    const y = tr.top + tr.height / 2 - lr.top;
    const r = Math.max(
      Math.hypot(x, y),
      Math.hypot(lr.width - x, y),
      Math.hypot(x, lr.height - y),
      Math.hypot(lr.width - x, lr.height - y)
    ) + 6;
    links.style.setProperty('--drop-x', `${x.toFixed(1)}px`);
    links.style.setProperty('--drop-y', `${y.toFixed(1)}px`);
    links.style.setProperty('--drop-r', `${r.toFixed(1)}px`);
  };

  const openMenu = () => {
    setDropOrigin();
    links.classList.remove('settled'); // 从完成态重新打开时先回到 full-circle 起点
    links.classList.add('open');
    shadow.classList.add('visible');   // 阴影层与铺张同节奏淡入（同一 560ms 缓动）
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', '关闭菜单');
  };

  const closeMenu = () => {
    // 两步收拢：先退 settled（clip: none → full circle，视觉无跳变），
    // 强制 reflow 后再撤 .open，让水滴从满幅平滑收回按钮中心
    links.classList.remove('settled');
    void links.offsetWidth;
    links.classList.remove('open');
    shadow.classList.remove('visible'); // 阴影随水滴收回同步淡出
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '打开菜单');
  };

  // 铺张动画结束 → 挂 settled 移除 clip-path：阴影还原为正常矩形柔影，
  // 规避部分浏览器 clip-path 不裁剪 box-shadow 造成的底部半圆深色晕
  links.addEventListener('transitionend', (event) => {
    if (event.target === links && event.propertyName === 'clip-path'
      && links.classList.contains('open')) {
      links.classList.add('settled');
    }
  });

  toggle.addEventListener('click', () => {
    if (links.classList.contains('open')) closeMenu();
    else openMenu();
  });

  window.addEventListener('resize', () => {
    positionPanel();
    if (links.classList.contains('open')) setDropOrigin();
  }, { passive: true });

  links.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });

  document.addEventListener('click', (event) => {
    // 面板在移动端被搬到 body 下：点击面板自身不算"外部点击"
    if (!event.target.closest('.nav') && !event.target.closest('.nav-links')
      && links.classList.contains('open')) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && links.classList.contains('open')) closeMenu();
  });

  applyPanelPlacement();
  mobileMq.addEventListener('change', applyPanelPlacement);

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

/* ---------- 滚动渐显 / 回到顶部 ---------- */
function setupScrollEffects() {
  motionRoot.dataset.revealReady = '1';

  // 只选内容块级元素，不给小文字、图标、导航做动画；Toolbox 无静态 reveal，一并纳入公共机制
  const revealItems = [...document.querySelectorAll(
    '.reveal, .tb-head h1, .tb-drawer, .tb-ws-title, .tb-flow'
  )].filter((el, index, arr) => arr.indexOf(el) === index);

  revealItems.forEach((el, index) => {
    if (!el.dataset.revealBound) {
      el.dataset.revealBound = '1';
      // 含玻璃后代的容器只做位移入场，避免 opacity<1 创建 backdrop root 导致空玻璃
      if (el.querySelector('.glassy')) el.classList.add('reveal-solid');
      el.classList.add('reveal');
    }
    // 同一 section 内轻微错开，最多 4 档 × 60ms，不出现逐项等待
    const section = el.closest('section') || document.body;
    const siblings = [...section.querySelectorAll('.reveal')].filter((x) => x.dataset.revealBound);
    el.style.transitionDelay = `${Math.min(Math.max(siblings.indexOf(el), 0), 4) * 60}ms`;
  });

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  } else {
    // 元素顶部进入视口 85% 处触发，只入场一次
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.01, rootMargin: '0px 0px -15% 0px' });
    revealItems.forEach((el) => observer.observe(el));

    // 首屏兜底：IO 回调延迟时，1s 后直接显示已在视口内的内容
    setTimeout(() => {
      revealItems.forEach((el) => {
        if (el.classList.contains('is-visible')) return;
        if (el.getBoundingClientRect().top < window.innerHeight * 0.9) {
          el.classList.add('is-visible');
          observer.unobserve(el);
        }
      });
    }, 1000);
  }

  const toTop = $('#to-top');
  if (toTop) {
    window.addEventListener('scroll', () => {
      toTop.classList.toggle('visible', window.scrollY > 400);
    }, { passive: true });
    toTop.addEventListener('click', () => scrollToY(0));
  }

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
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
    if (themeColor) themeColor.setAttribute('content', dark ? '#0b0d12' : '#faf9f6');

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

/* ---------- 导航 SDF 折射（移植自实验室 material-lab-optics V1：纯位移边缘折射） ----------
   真折射 = 圆角矩形 SDF 位移图 + feDisplacementMap：
   胶囊完全透明、中心严格零位移；只在圆边/边框窄带按非线性曲线向内采样。
   按 Round 2 Step 1 修复：X/Y 增益均衡，四边均有连续位移，中心仍不采样。
   滤镜链不含 feGaussianBlur / saturate —— 折射 ON/OFF 的唯一差异就是位移场。 */
const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';
/* SDF 折射参数：桌面档为基础档；mobile 子对象为移动档覆盖项（C3 落地 1.8①）。
   移动档初始值 = 标定起点（边缘更窄、强度更低以适配小面板与触屏帧率预算），
   Phase 1 在新背景上经 r3-grid-verify 四视口实测复核（1.3 联动义务）。 */
const REFRACTION = {
  margin: 48,       // 滤镜 region 外扩 px：覆盖最大位移，防边缘采样断层
  strength: 18,     // 最大背景位移 px（feDisplacementMap scale = strength × 2）
                    // Phase 2.3：14 -> 18，边缘带内位移增大，让顶部光影带在玻璃边缘产生可见弯折
  bandRatio: 0.30,  // 位移带 / min(w,h)：只占边缘窄带
  bandMin: 14,
  bandMax: 22,
  gamma: 2.20,      // t^gamma：位移强烈集中在边界，中心近零
  bulge: 0.06,      // 极轻微中段隆起，避免硬边
  xGain: 1.05,      // 四边均衡：X 不再明显强于 Y
  yGain: 1.00,      // 修复上下边：与 X 同量级，不提高整体 strength
  cornerGain: 1.20, // 圆角过渡自然，避免角部过冲
  tangentGain: 0.50,   // 切向"枝条"延伸：沿边框向两端的横向位移（相对法向比例）
  tangentGamma: 3.80,  // 切向集中在贴边薄层（外层 ~10% 深度最强，向内快速衰减）
  mobile: {
    strength: 10,
    bandRatio: 0.26,
    bandMin: 12,
    bandMax: 18,
    margin: 40,
  }
};

/* 分档判定第一维（SPEC §1.2.1 四维之一）：视口尺寸 + Pointer 类型共同决定档位归属。
   能力降级（第二维）由 no-glass/UA 兜底判定；性能优化（第三维）由 rAF 合并与
   重建频率控制承担——三维各司其职，不得合并为单一 isMobile 判断。 */
const TIER_MQ = '(max-width: 900px), (pointer: coarse)';
function refractionTier() {
  return window.matchMedia(TIER_MQ).matches
    ? { ...REFRACTION, ...REFRACTION.mobile }
    : REFRACTION;
}

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

/* 位移图生成（header / 菜单面板 / 按钮共用）：
   canvas 尺寸 = 元素 + 两侧 margin，元素矩形中心位于画布中心。
   R/G 通道 = X/Y 位移分量（127.5 = 零位移）：
   法向分量 t^gamma + bulge 非线性剖面把位移压向边缘，中心严格为零；
   切向"枝条"分量沿边框向两端摊开，t^tangentGamma 集中在贴边薄层。
   tier = 桌面档 / 移动档参数（C3 分档，见 refractionTier）。 */
function buildSdfMap(w, h, radius, tier) {
  const P = tier || REFRACTION;
  const m = P.margin;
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
  const band = clamp(Math.min(w, h) * P.bandRatio, P.bandMin, P.bandMax);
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
        nx = (qx / len) * (px < 0 ? -1 : 1);
        ny = (qy / len) * (py < 0 ? -1 : 1);
        corner = true;
      } else if (qx > qy) {            // 左右边缘更近
        dist = qx - r;
        nx = px < 0 ? -1 : 1;
      } else {                          // 上下边缘更近 / 内部
        dist = qy - r;
        ny = py < 0 ? -1 : 1;
      }
      let ux = 0, uy = 0;
      if (dist > -band) {              // 仅边缘带位移，中心严格为零
        const t = clamp(1 + dist / band, 0, 1); // 0 = 带内缘，1 = 玻璃边界
        const curve = Math.pow(t, P.gamma)
          * (1 + P.bulge * Math.sin(Math.PI * t));
        let fx = clamp(curve * P.xGain, 0, 1);
        let fy = clamp(curve * P.yGain, 0, 1);
        if (corner) {
          fx = clamp(fx * P.cornerGain, 0, 1);
          fy = clamp(fy * P.cornerGain, 0, 1);
        }
        ux = -nx * fx; uy = -ny * fy;  // 向内采样 = 边缘聚光放大
        /* 切向"枝条"分量：光沿边框向两端延伸（树干向左右长出枝条）。
           顶/底边带 → 水平分量（左半向左、右半向右，从中部向两端渐强）；
           左/右边带 → 竖直分量（上半向上、下半向下）；
           角部 → 法向旋转 90° 取远离中心一侧，与圆角走向衔接。
           强度按 t^tangentGamma 集中在贴边薄层，避免摊薄法向折射主体。 */
        const ft = Math.pow(t, P.tangentGamma) * P.tangentGain;
        if (ft > 0.001) {
          if (corner) {
            /* 角部切向权重（Phase 1.1 B1）：用角部局部坐标 qx/qy 的连续权重
               替代 abs(px)>abs(py) 硬切换，消除弧线/直边交界处的方向跳变。
               qx 主导（靠近左右顶点）→ 竖直分支；qy 主导（靠近上下顶点）→ 水平分支；
               45° 两轴各半。仅改切向权重，法向位移与全部折射参数不变。 */
            const denom = qx * qx + qy * qy || 1e-6;
            const wVertical = (qx * qx) / denom;
            const wHorizontal = (qy * qy) / denom;
            ux = clamp(ux + clamp(px / hw, -1, 1) * ft * wHorizontal, -1, 1);
            uy = clamp(uy + clamp(py / hh, -1, 1) * ft * wVertical, -1, 1);
          } else if (nx !== 0) {          // 左右边带：切向沿竖直
            uy = clamp(uy + clamp(py / hh, -1, 1) * ft, -1, 1);
          } else {                        // 顶底边带：切向沿水平
            ux = clamp(ux + clamp(px / hw, -1, 1) * ft, -1, 1);
          }
        }
      }
      d[idx] = Math.round(127.5 + ux * 127.5);
      d[idx + 1] = Math.round(127.5 + uy * 127.5);
      d[idx + 2] = 128;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv.toDataURL('image/png');
}

/* 滤镜节点构建（header / 菜单面板共用）：feImage(位移图) → feDisplacementMap（纯位移） */
function createSdfFilter(defs, id, scale) {
  const filter = document.createElementNS(SVG_NS, 'filter');
  filter.setAttribute('id', id);
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const feImg = document.createElementNS(SVG_NS, 'feImage');
  feImg.setAttribute('preserveAspectRatio', 'none');
  feImg.setAttribute('result', 'map');
  const feDisp = document.createElementNS(SVG_NS, 'feDisplacementMap');
  feDisp.setAttribute('in', 'SourceGraphic');
  feDisp.setAttribute('in2', 'map');
  feDisp.setAttribute('scale', String(scale));
  feDisp.setAttribute('xChannelSelector', 'R');
  feDisp.setAttribute('yChannelSelector', 'G');
  filter.append(feImg, feDisp);
  defs.appendChild(filter);
  return { filter, feImg };
}

function setupHeaderRefraction() {
  const header = document.querySelector('.site-header');
  const root = document.documentElement;
  if (!header || root.classList.contains('no-glass')) return;
  const defs = document.getElementById('sdf-defs');
  if (!defs || typeof ResizeObserver === 'undefined') return;

  /* 1.8⑥ 能力检测纪律：以能力检测替代 UA 嗅探为目标，但候选方案须先在真实浏览器
     验证可靠后才替换（设计候选 → 真实浏览器验证 → 确认后替换）；iOS Safari 的
     SVG-in-backdrop 能力无真机证据（BLOCKED），桌面 Chromium + 移动仿真均无法代表
     Safari 行为——验证前保留现有 UA 兜底逻辑，不得先删旧逻辑再假设新方案可靠。 */
  const ua = navigator.userAgent;
  const chromium = /Chrome|Chromium|Edg\//.test(ua) && !/Firefox|FxiOS/.test(ua);
  if (!chromium) return; // 其余引擎保持 blur-only（@supports 会误报 url() 支持，故用 UA 判定）

  // 幂等守卫：折射只初始化一次，防重复 filter 节点 / ResizeObserver / 媒体查询监听。
  // 刷新产生的是全新文档（defs 重新为空），不存在跨刷新残留。
  if (header.dataset.sdfReady) return;
  header.dataset.sdfReady = '1';
  header.dataset.sdfState = 'init';

  /* C3：桌面与移动均保留折射——不再按移动端断点挂起（旧 shouldApply 关断已废止），
     档位切换 = 以对应档参数重建位移图 + 更新 feDisplacementMap scale。 */

  // 悬浮胶囊的真实圆角来自计算样式（--nav-r: 20px），SDF 按它建模
  const parseRadiusPx = (el, w, h) => {
    const raw = getComputedStyle(el).borderTopLeftRadius;
    const v = parseFloat(raw) || 0;
    return Math.min(v, w / 2 - 1, h / 2 - 1);
  };

  // 滤镜节点（header 实例）：feImage(位移图) → feDisplacementMap（纯位移，无扩散/饱和）
  // 初始 scale 按加载时刻档位（移动端加载即移动档）；feDisp 引用供跨档更新 scale
  const initTier = refractionTier();
  let filter;
  let feImg; // rebuild 需要：提留在 try 外保持作用域可用
  let feDisp;
  try {
    ({ filter, feImg } = createSdfFilter(defs, 'sdf-lens', initTier.strength * 2));
    feDisp = filter.querySelector('feDisplacementMap');
  } catch (error) {
    header.dataset.sdfState = 'degraded';
    header.dataset.sdfReason = `filter-build:${error.message}`;
    return; // 滤镜构建失败：保持 blur-only，不注入任何资源
  }

  // 结构自检（检测层 1/3：结构检测——节点存在且参数正确）
  if (filter.childNodes.length !== 2
    || !filter.querySelector('feImage[result="map"]')
    || filter.querySelector('feDisplacementMap')?.getAttribute('scale') !== String(initTier.strength * 2)
    || filter.querySelector('feDisplacementMap')?.getAttribute('in') !== 'SourceGraphic') {
    header.dataset.sdfState = 'degraded';
    header.dataset.sdfReason = 'filter-structure-mismatch';
    return;
  }

  let lastW = 0, lastH = 0, lastScale = 0, rafId = 0;
  const rebuild = (tier) => {
    const w = header.offsetWidth, h = header.offsetHeight;
    if (w < 4 || h < 4) return null;
    const scale = tier.strength * 2;
    // 尺寸与档位均未变才跳过（跨档重建：margin/band/strength 均随档位变化）
    if (w === lastW && h === lastH && scale === lastScale && feImg.getAttribute('href')) {
      return feImg.getAttribute('href');
    }
    lastW = w; lastH = h; lastScale = scale;
    const t0 = performance.now();
    const url = buildSdfMap(w, h, parseRadiusPx(header, w, h), tier);
    // 生成结果校验：toDataURL 极端环境（内存不足 / 画布受限）可能返回空壳 URL
    if (!/^data:image\/png;base64,/.test(url) || url.length < 100) {
      throw new Error(`map-gen-invalid(len=${url.length})`);
    }
    feImg.setAttribute('href', url);
    feImg.setAttributeNS(XLINK_NS, 'xlink:href', url);
    feDisp.setAttribute('scale', String(scale)); // 跨档同步位移强度（scale 属 feDisplacementMap）
    const m = tier.margin;
    // region 外扩：覆盖最大位移，避免边缘采样被透明填充切断
    filter.setAttribute('x', `${(-m / w) * 100}%`);
    filter.setAttribute('y', `${(-m / h) * 100}%`);
    filter.setAttribute('width', `${((w + m * 2) / w) * 100}%`);
    filter.setAttribute('height', `${((h + m * 2) / h) * 100}%`);
    header.dataset.sdfRebuildMs = (performance.now() - t0).toFixed(1);
    return url;
  };

  /* 降级：任何初始化 / 资源检查失败 → 移除折射类，保留 blur-only 液态玻璃。
     布局（fixed / 圆角 / 居中）来自 .site-header 本身，与折射类无关，不受影响。
     degraded 为终态：本会话不再重试（失败属环境性，重试只会反复闪烁）。 */
  const degrade = (reason) => {
    header.dataset.sdfState = 'degraded';
    header.dataset.sdfReason = reason;
    header.classList.remove('svg-refraction');
  };

  /* 资源加载检测：feImage 无标准加载事件 API（不虚构滤镜内部状态），
     用同源解码器的 Image 解码同一 data URL 做代理验证——能解码 = feImage 输入有效。
     视觉层验证（像素 diff）只在开发期测试脚本中执行，不进入生产代码。
     probe 身份（generation）：每次验证递增。回调统一校验"状态仍 active + href 未换代 +
     身份最新"，过期 probe（suspended 污染 / 并发误降级的根源）静默退出并清理 timer，
     当前有效 probe 失败仍正常降级。 */
  let probeGen = 0;
  const verifyMapResource = (url, onOk) => {
    const gen = ++probeGen;
    let settled = false;
    const isStale = () =>
      settled                                        // 已结算（互斥）
      || header.dataset.sdfState !== 'active'        // suspended/degraded：本 probe 失效
      || feImg.getAttribute('href') !== url          // href 已被新 rebuild 换代
      || gen !== probeGen;                           // 已有更新的 probe
    const img = new Image();
    const timer = setTimeout(() => {
      if (isStale()) { settled = true; return; }
      settled = true;
      degrade('map-decode-timeout');
    }, 1500);
    img.onload = () => {
      if (isStale()) { settled = true; clearTimeout(timer); return; }
      settled = true;
      clearTimeout(timer);
      if (img.naturalWidth > 0) onOk();
      else degrade('map-decode-empty');
    };
    img.onerror = () => {
      if (isStale()) { settled = true; clearTimeout(timer); return; }
      settled = true;
      clearTimeout(timer);
      degrade('map-decode-error');
    };
    img.src = url;
  };

  const apply = () => {
    if (header.dataset.sdfState === 'degraded') return; // 已降级：保持 blur-only，不再尝试
    header.dataset.sdfState = 'active'; // C3：桌面/移动均激活，仅参数分档
    let url;
    try {
      url = rebuild(refractionTier());
    } catch (error) {
      degrade(`rebuild:${error.message}`);
      return;
    }
    if (url === null) return; // 尺寸未就绪，等 ResizeObserver 下一帧
    if (header.classList.contains('svg-refraction')) return; // 重建：href 原子替换，不摘类，无闪烁
    // 首次挂载：位移图资源验证通过后才挂类，避免 url() 指向坏资源导致 backdrop-filter 整条失效
    verifyMapResource(url, () => {
      if (header.dataset.sdfState === 'active') header.classList.add('svg-refraction');
    });
  };

  apply();
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(apply);
  });
  ro.observe(header);
  /* 档位切换（视口/指针跨越 900px/coarse 边界）：以新档参数重建（1.8⑤） */
  window.matchMedia(TIER_MQ).addEventListener('change', apply);
}

/* ---------- 导航细文字自适应底色（内容侧信号，替代实验室 canvas 像素采样） ----------
   正式站背景为 CSS 渐变 + SVG，Web 标准没有读取 backdrop 像素的 API，
   因此无法照搬实验室的 getImageData 密度检测。这里改用内容侧信号：
   在导航覆盖区取样，用 elementsFromPoint 判断下方是否为正文文字，
   按命中密度注入低上限底色（与静态 tint 相加后：浅 ≤0.16 / 深 ≤0.24），SDF 位移场完全不变。
   无文字经过时 alpha=0 —— 即实验室认可的纯位移对比模式。
   这不是环境反射，也不冒充像素读取。 */
function setupNavTextAdapt() {
  const header = document.querySelector('.site-header');
  if (!header || header.dataset.textAdaptReady) return;
  header.dataset.textAdaptReady = '1';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const TEXTY = 'p,h1,h2,h3,h4,h5,h6,dd,dt,li,a,span,small,strong,em,blockquote';
  let alpha = 0, target = 0, raf = 0;

  // 静态 tint 已占 0.10（浅）/ 0.14（深）；适配增量封顶使总 tint ≤0.16 / ≤0.24
  const cap = () => (document.body.classList.contains('dark') ? 0.10 : 0.06);

  const measure = () => {
    const r = header.getBoundingClientRect();
    let hit = 0, total = 0;
    for (let i = 1; i <= 7; i++) {
      for (let j = 1; j <= 2; j++) {
        const x = r.left + (r.width * i) / 8;
        const y = r.top + (r.height * j) / 3;
        const stack = document.elementsFromPoint(x, y);
        total++;
        // 穿透容器层找文字：只有到达背景层/根节点才终止。
        // 旧逻辑遇到 .stats 等非文字容器即 break，导致统计卡经过时永远 0 命中。
        for (const el of stack) {
          if (header.contains(el)) continue;
          if (el === document.documentElement || el === document.body) break;
          if (el.classList && el.classList.contains('bg-scene')) break;
          if (el.matches && el.matches(TEXTY) && (el.textContent || '').trim().length > 0) { hit++; break; }
        }
      }
    }
    // 命中率 35% 即达到上限，避免底色过厚遮挡折射
    target = Math.min(cap(), (hit / total) * (cap() / 0.35));
  };

  const paint = () => {
    alpha = reduce.matches ? target : alpha + (target - alpha) * 0.3;
    if (Math.abs(target - alpha) < 0.004) alpha = target;
    alpha = +alpha.toFixed(3);
    header.style.setProperty('--nav-adapt-alpha', alpha.toFixed(3));
    header.classList.toggle('nav-adapted', alpha > 0.03);
    raf = alpha === target ? 0 : requestAnimationFrame(paint);
  };

  // measure 也走 rAF 节流：scroll 事件密集时 elementsFromPoint×14 每帧至多一次
  let measureRaf = 0;
  const schedule = () => {
    if (measureRaf) return;
    measureRaf = requestAnimationFrame(() => {
      measureRaf = 0;
      measure();
      if (!raf) raf = requestAnimationFrame(paint);
    });
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', () => setTimeout(schedule, 0));
  schedule();
}

/* ---------- 用 GitHub 资料填充首屏数据 ---------- */
async function loadProfile() {
  /* 栏目页守卫：#stat-* 是 Home 02 区证据带专属挂点；无挂点时直接返回，
     避免一次无意义的 GitHub API 请求（契约 §3.6b：静态内容优先静态数据）。 */
  if (!document.getElementById('stat-repos')) return;
  try {
    const user = await getJson(API_USER);
    if (typeof user.public_repos === 'number') $('#stat-repos').textContent = user.public_repos;
    if (typeof user.followers === 'number') $('#stat-followers').textContent = user.followers;
    if (user.created_at) $('#stat-year').textContent = new Date(user.created_at).getFullYear();
  } catch (error) {
    // API 不可用（离线 / 限流）时保留 HTML 中的静态兜底数字
    console.info('GitHub 资料加载失败，使用静态内容。', error.message);
  }
}

/* ---------- 用公开仓库生成作品卡片 ----------
   Phase 2 Home 改造（2026-11-30）：首页作品区改为「精选大卡 + 证据带」，
   本函数不再被调用；函数体与 API_REPOS 常量保留，供 Phase 2 /projects/
   栏目页复用（禁止重复实现）。恢复调用前先恢复首页 project-grid 容器。 */
async function loadProjects() {
  /* 栏目页守卫：#project-grid 仅存在于 /projects/；缺失时静默返回，
     避免 Home/404 页因容器缺失走进 catch 打出误导性日志。 */
  if (!document.getElementById('project-grid')) return;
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

/* ---------- 深色模式控制器·滚动吸附（二号控制单元） ----------
   首屏内保持原位；原位滚出视口后，同一节点 fixed 贴靠主导航右侧（桌面）
   或停靠左下角（窄屏/触屏）。不复制节点，事件绑定随节点移动自然保留。
   水滴吸附动画：FLIP 定格起点 → WAAPI transform 滑向落点，途中沿运动
   方向拉伸（液滴表面张力），落点瞬间压扁回弹并扩散一圈附着光环；
   脱附（滚回首屏）沿原路径滑回，全程合成器驱动不触发重排。

   触发检测用 rAF 节流的 scroll/resize 判定（getBoundingClientRect 一次读），
   不用 IntersectionObserver：WebKit 在 iOS 动量滚动期间 IO 回调投递明显滞后
   （实测延迟到滚动结束才结算 = "滑到底部才吸附"），scroll+rAF 在滚动进行中
   每帧判定，触发时机与引擎无关、确定可靠。 */
function setupThemeDock() {
  const ctrl = document.querySelector('.theme-control');
  const anchor = document.querySelector('.hero-visual');
  const nav = document.querySelector('.site-header');
  const host = anchor ? anchor.closest('.container') : null; // hero-grid 容器（stacking context 宿主）
  if (!ctrl || !anchor || !nav || ctrl.dataset.dockReady) return;
  ctrl.dataset.dockReady = '1'; // 幂等守卫：防重复初始化 / 重复监听

  const compactMq = window.matchMedia('(max-width: 900px), (pointer: coarse)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 状态机：IN_PLACE（首屏原位）→ DOCKING（滑向吸附点）→ DOCKED（已吸附）
     → UNDOCKING（滑回原位）。同一时刻只有一个状态；反向操作先取消在途动画
     （先断 onfinish 再 cancel，杜绝旧回调覆盖新状态）；onfinish 校验状态后才
     提交，动画结束无额外位置变化、无 transform 残留（fill: backwards + 终帧
     = identity）。 */
  let state = 'IN_PLACE';
  let activeAnim = null; // 在途位移动画引用（滑行 / 滑回 / 落点压扁）

  const cancelAnim = () => {
    if (!activeAnim) return;
    activeAnim.onfinish = null;
    try { activeAnim.cancel(); } catch (error) { /* 已结束的动画 cancel 无害 */ }
    activeAnim = null;
  };

  /* 落点模式：side（贴导航右侧）/ compact（左下角停靠）。
     右侧可用空间必须容得下「12 间距 + 按钮自然宽 + 12 右边距」；不足就退回
     compact —— 既不把按钮压在导航胶囊上，也不把它挤出视口（2026-12-01 修复：
     窄桌面原先固定用 nav.right + 12，按钮被顶到视口外沿并压扁折行）。 */
  const dockMode = () => {
    if (compactMq.matches) return 'compact';
    const n = nav.getBoundingClientRect();
    const w = ctrl.offsetWidth || ctrl.getBoundingClientRect().width;
    return (window.innerWidth - n.right) >= w + 24 ? 'side' : 'compact';
  };

  const dockCoords = () => {
    if (dockMode() === 'compact') return { left: 16, top: null }; // bottom 交给 CSS（含安全区）
    const n = nav.getBoundingClientRect();
    const c = ctrl.getBoundingClientRect();
    return { left: n.right + 12, top: n.top + (n.height - c.height) / 2 };
  };

  const applyCoords = () => {
    const compact = dockMode() === 'compact';
    if (ctrl.classList.contains('docked')) ctrl.classList.toggle('docked-compact', compact);
    const c = dockCoords();
    ctrl.style.left = `${c.left}px`;
    if (c.top !== null) ctrl.style.top = `${c.top}px`;
    else ctrl.style.top = '';
  };

  /* 流内占位：吸附时按钮脱离文档流（fixed），移动端单列布局下 hero-visual
     高度立即塌缩（~54px），下方全部内容瞬间上跳——"停止滚动时抖动一下"的
     根源之一。插入同高原位占位块，吸附/归位全程页面布局零位移。 */
  const spacer = document.createElement('div');
  spacer.className = 'theme-dock-spacer';
  spacer.setAttribute('aria-hidden', 'true');

  /* 水滴滑行：从 (dx,dy) 偏移滑到 0。中段沿运动方向拉伸成椭圆（表面张力），
     终点前轻微收拢；结束后压扁回弹（附着）+ 附着光环。时长随距离缩放。 */
  const dropletTravel = (dx, dy, onDone) => {
    const dist = Math.hypot(dx, dy);
    if (reduced || dist < 2) { if (onDone) onDone(); return null; }
    const vertical = Math.abs(dy) >= Math.abs(dx);
    const sx = vertical ? 0.94 : 1.08;  // 途中沿运动方向拉长
    const sy = vertical ? 1.10 : 0.94;
    const dur = Math.round(Math.min(780, Math.max(460, dist * 0.85)));
    return ctrl.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(1)`, offset: 0 },
      { transform: `translate(${(dx * 0.45).toFixed(1)}px, ${(dy * 0.45).toFixed(1)}px) scale(${sx}, ${sy})`,
        offset: 0.55, easing: 'cubic-bezier(0.3, 0, 0.45, 1)' },
      { transform: 'translate(0px, 0px) scale(1)', offset: 1 }
    ], { duration: dur, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'backwards' });
  };

  const dock = () => {
    if (state === 'DOCKING' || state === 'DOCKED') return;
    ctrl.style.position = ''; ctrl.style.zIndex = ''; // 清除反向 FLIP 可能的残留内联
    const r0 = ctrl.getBoundingClientRect();          // 视觉起点（含在途 transform）
    cancelAnim();
    state = 'DOCKING';
    const compact = dockMode() === 'compact';
    spacer.style.height = `${ctrl.offsetHeight}px`;
    if (spacer.parentElement !== anchor) anchor.insertBefore(spacer, ctrl);
    ctrl.classList.add('docked');
    if (host) host.classList.add('nav-docked-host'); // 提升宿主层级，避免被统计卡片遮挡
    if (compact) ctrl.classList.add('docked-compact');
    ctrl.classList.remove('settled');
    applyCoords(); // 动画开始前定格目标点；动画期间不再重算（见 resize 守卫）
    const r1 = ctrl.getBoundingClientRect();
    const onDone = () => {
      if (state !== 'DOCKING') return; // 已被反向操作接管：不提交
      state = 'DOCKED';
      ctrl.classList.add('settled');
      /* 吸附期间视口若发生变化（iOS 地址栏收展等），经 settled 的 top/left/bottom
         过渡平滑吸收，落点无跳变。 */
      applyCoords();
      if (!reduced) {
        // 附着：撞击压扁 → 回弹 → 静止（水滴落在表面）+ 接触光环
        activeAnim = ctrl.animate([
          { transform: 'scale(1.14, 0.86)' },
          { transform: 'scale(0.95, 1.05)', offset: 0.45 },
          { transform: 'scale(1.02, 0.99)', offset: 0.75 },
          { transform: 'scale(1)' }
        ], { duration: 430, easing: 'ease-out' });
        ctrl.classList.add('dock-land');
        setTimeout(() => ctrl.classList.remove('dock-land'), 600);
      }
    };
    const anim = dropletTravel(r0.left - r1.left, r0.top - r1.top, onDone);
    activeAnim = anim;
    if (anim) anim.onfinish = () => { activeAnim = null; onDone(); };
  };

  const undock = () => {
    if (state === 'IN_PLACE' || state === 'UNDOCKING') return;
    const r0 = ctrl.getBoundingClientRect(); // 当前视觉位置（含在途 transform，先于取消读取）
    cancelAnim();
    state = 'UNDOCKING';
    ctrl.classList.remove('docked', 'docked-compact', 'settled', 'dock-land');
    if (host) host.classList.remove('nav-docked-host');
    ctrl.style.top = '';
    ctrl.style.left = '';
    if (spacer.parentElement === anchor) spacer.remove(); // 与归位同步，布局净变化为零
    if (reduced) { state = 'IN_PLACE'; return; }
    const r1 = ctrl.getBoundingClientRect(); // 流内归位（随页面滚动的槽位）
    const dx = r0.left - r1.left, dy = r0.top - r1.top;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) { state = 'IN_PLACE'; return; }
    /* 反向滑回：不钉住定位、纯 transform——元素留在流内随页面滚动，
       transform 从吸附位置平滑衰减到 0。终点=真实流内槽位，
       smooth scroll 途中触发也不会产生落点跳变（坐标不以视口钉扎）。 */
    const anim = ctrl.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(1)`, offset: 0 },
      { transform: `translate(${(dx * 0.4).toFixed(1)}px, ${(dy * 0.4).toFixed(1)}px) scale(0.97, 0.97)`,
        offset: 0.5, easing: 'cubic-bezier(0.3, 0, 0.45, 1)' },
      { transform: 'translate(0px, 0px) scale(1)', offset: 1 }
    ], { duration: Math.round(Math.min(700, Math.max(420, Math.hypot(dx, dy) * 0.8))),
         easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'backwards' });
    activeAnim = anim;
    anim.onfinish = () => {
      activeAnim = null;
      if (state === 'UNDOCKING') state = 'IN_PLACE';
    };
  };

  /* rAF 节流判定：滚动进行中每帧读一次 anchor 几何（无写入，无布局抖动）。
     2px 迟滞带防边界反复横跳；scrollY > 80 与旧逻辑保持一致。 */
  const evaluate = () => {
    const rect = anchor.getBoundingClientRect();
    const vh = window.innerHeight;
    const fullyOut = rect.bottom < -2;               // 原位离开视口 → 吸附
    const backIn = rect.bottom >= 0 && rect.top < vh; // 原位重新可见 → 归位
    if (fullyOut && window.scrollY > 80) dock();
    else if (backIn) undock();
  };
  let rafPending = 0;
  const scheduleEvaluate = () => {
    if (rafPending) return;
    rafPending = requestAnimationFrame(() => { rafPending = 0; evaluate(); });
  };

  window.addEventListener('scroll', scheduleEvaluate, { passive: true });
  window.addEventListener('resize', scheduleEvaluate, { passive: true });
  window.addEventListener('orientationchange', scheduleEvaluate, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleEvaluate); // iOS 动态视口
  }
  scheduleEvaluate(); // 初始判定（刷新落在页面中部等场景）

  /* 已吸附（DOCKED）中的视口变化：重算坐标，由 settled 过渡平滑吸收；
     DOCKING/UNDOCKING 期间不重算（任务书 B3：动画期间目标坐标不被打断）。 */
  window.addEventListener('resize', () => {
    if (state !== 'DOCKED') return;
    applyCoords();
  }, { passive: true });
}

/* ---------- 磁悬浮吸附按钮（Interaction Lab 移植）：磁吸 / 按压 / 涟漪 ---------- */
function setupMagneticButtons() {
  const SELECTOR = '.nav-toggle, .nav-cta, .theme-toggle, .to-top';
  const els = [...document.querySelectorAll(SELECTOR)];
  if (!els.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // 按压物理：pointerdown 下沉（90ms）/ 释放 spring 回弹（220ms），CSS class 驱动
  els.forEach((el) => {
    el.classList.add('magnetic');
    el.addEventListener('pointerdown', () => el.classList.add('pressed'), { passive: true });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) =>
      el.addEventListener(ev, () => el.classList.remove('pressed'), { passive: true }));
  });

  if (reduced) return;

  // 点击涟漪：按下点生成径向渐变圆，scale 1→24 淡出后自清理
  els.forEach((el) => {
    el.addEventListener('pointerdown', (e) => {
      const rect = el.getBoundingClientRect();
      const r = document.createElement('span');
      r.className = 'ripple';
      r.setAttribute('aria-hidden', 'true');
      r.style.left = `${e.clientX - rect.left}px`;
      r.style.top = `${e.clientY - rect.top}px`;
      el.appendChild(r);
      r.addEventListener('animationend', () => r.remove(), { once: true });
    }, { passive: true });
  });

  // 磁吸：仅精确指针（桌面）——按钮被指针轻微吸引，位移限幅 6px，lerp 缓动回弹
  if (!finePointer) return;
  const states = els.map((el) => ({ el, rect: null, cx: 0, cy: 0, tx: 0, ty: 0, active: false, raf: 0 }));
  const lerp = (st) => {
    st.cx += (st.tx - st.cx) * 0.18;
    st.cy += (st.ty - st.cy) * 0.18;
    st.el.style.setProperty('--mag-x', `${st.cx.toFixed(2)}px`);
    st.el.style.setProperty('--mag-y', `${st.cy.toFixed(2)}px`);
    if (Math.abs(st.tx - st.cx) > 0.1 || Math.abs(st.ty - st.cy) > 0.1) {
      st.raf = requestAnimationFrame(() => lerp(st));
    } else {
      st.raf = 0;
      if (!st.active) { // 回弹完成，清理
        st.el.style.setProperty('--mag-x', '0px');
        st.el.style.setProperty('--mag-y', '0px');
      }
    }
  };
  states.forEach((st) => {
    st.el.addEventListener('pointerenter', () => {
      st.rect = st.el.getBoundingClientRect(); // 进入时读一次
      st.active = true;
    });
    st.el.addEventListener('pointermove', (e) => {
      if (!st.rect) return;
      const dx = e.clientX - (st.rect.left + st.rect.width / 2);
      const dy = e.clientY - (st.rect.top + st.rect.height / 2);
      // 感应半径 = 对角线 × 0.6，位移 = 向量 × 0.18，限幅 6px
      const R = Math.hypot(st.rect.width, st.rect.height) * 0.6;
      if (Math.hypot(dx, dy) < R) {
        st.tx = clamp(dx * 0.18, -6, 6);
        st.ty = clamp(dy * 0.18, -6, 6);
      }
      if (!st.raf) st.raf = requestAnimationFrame(() => lerp(st));
    }, { passive: true });
    st.el.addEventListener('pointerleave', () => {
      st.active = false;
      st.tx = 0; st.ty = 0;
      if (!st.raf) st.raf = requestAnimationFrame(() => lerp(st));
    });
  });
}

/* ---------- 移动端菜单面板 SDF 折射：水滴铺张全程液态玻璃 ----------
   面板常驻渲染（clip-path 控制可见），位移图按面板真实尺寸建模。
   水滴 clip 从按钮中心扩散：clip 区域小 → 落在位移场中心（零位移），
   扩到面板边缘 → 边缘折射带浮现并对齐，全程玻璃折射无违和。
   C3：折射类仅在面板处于 body 悬挂态（折射生效前提）时挂载；
   桌面行内布局（≥900px）折射无 CSS 作用点，摘类避免死残留（1.8④）。 */
function setupMenuRefraction() {
  const links = document.querySelector('.nav-links');
  const defs = document.getElementById('sdf-defs');
  if (!links || !defs || typeof ResizeObserver === 'undefined') return;
  /* 1.8⑥ 纪律：能力检测替换 UA 前述同 header——候选方案未经真机验证前保留 UA 兜底 */
  const ua = navigator.userAgent;
  const chromium = /Chrome|Chromium|Edg\//.test(ua) && !/Firefox|FxiOS/.test(ua);
  if (!chromium) return; // 其余引擎保持 blur-only
  if (links.dataset.sdfReady) return;
  links.dataset.sdfReady = '1';
  links.dataset.sdfState = 'init';
  const initTier = refractionTier();
  let filter, feImg, feDisp;
  try {
    ({ filter, feImg } = createSdfFilter(defs, 'sdf-lens-menu', initTier.strength * 2));
    feDisp = filter.querySelector('feDisplacementMap');
  } catch (error) {
    links.dataset.sdfState = 'degraded';
    links.dataset.sdfReason = `filter-build:${error.message}`;
    return;
  }
  let lastW = 0, lastH = 0, lastScale = 0, rafId = 0;
  const rebuild = () => {
    const tier = refractionTier(); // 档位随视口/指针实时判定（C3 分档）
    const scale = tier.strength * 2;
    if (links.parentElement !== document.body) {
      // 桌面行内布局：折射类无作用点，摘除（1.8④ 断点迁移清理）；
      // 清零几何缓存——迁回移动端时强制全量重建，折射类必定恢复
      links.classList.remove('menu-refraction');
      if (links.dataset.sdfState !== 'degraded') links.dataset.sdfState = 'suspended';
      lastW = 0; lastH = 0; lastScale = 0;
      return;
    }
    try {
      const w = links.offsetWidth, h = links.offsetHeight;
      if (w < 40 || h < 40) return;
      // 几何与档位均未变且类在位 → 跳过重建（防重复初始化）
      if (w === lastW && h === lastH && scale === lastScale && links.classList.contains('menu-refraction')) return;
      lastW = w; lastH = h; lastScale = scale;
      const radius = Math.min(parseFloat(getComputedStyle(links).borderTopLeftRadius) || 16, w / 2 - 1, h / 2 - 1);
      const url = buildSdfMap(w, h, radius, tier);
      if (!/^data:image\/png;base64,/.test(url) || url.length < 100) throw new Error('map-gen-invalid');
      feImg.setAttribute('href', url);
      feImg.setAttributeNS(XLINK_NS, 'xlink:href', url);
      feDisp.setAttribute('scale', String(scale));
      const m = tier.margin;
      filter.setAttribute('x', `${(-m / w) * 100}%`);
      filter.setAttribute('y', `${(-m / h) * 100}%`);
      filter.setAttribute('width', `${((w + m * 2) / w) * 100}%`);
      filter.setAttribute('height', `${((h + m * 2) / h) * 100}%`);
      links.dataset.sdfState = 'active';
      links.classList.add('menu-refraction');
    } catch (error) {
      links.classList.remove('menu-refraction');
      links.dataset.sdfState = 'degraded';
      links.dataset.sdfReason = `map-gen:${error.message}`;
    }
  };
  /* RO 回调 rAF 合并（1.8③）：横竖屏切换 / iOS 地址栏伸缩连续触发时每帧至多一次 rebuild */
  new ResizeObserver(() => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(rebuild);
  }).observe(links);
  /* 跨档/跨断点迁移兜底：尺寸未变时 RO 不触发，显式重判挂载与档位 */
  window.matchMedia(TIER_MQ).addEventListener('change', () => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(rebuild);
  });
  rebuild();
}

/* ---------- 按钮级 SDF 边缘折射：主题开关 + 回到顶部 ----------
   两枚按钮都不在任何 backdrop root 内（header 的 backdrop-filter 会困住
   后代采样，见菜单面板 Round 6 教训），位移折射真实生效。
   按各自真实尺寸与圆角建位移图；Chromium 专用（1.8⑥ UA 兜底保留），
   resize/跨档重建，失败静默降级为 blur-only。
   C2 逐组件决策（1.7 后半）：两枚按钮体量小（≤44px），画布开销可忽略，
   边缘弯折在浅色新背景上可辨——**桌面与移动均启用**（移动走 mobile 档参数），
   C3 禁止仅因移动端统一关断，旧 768px/coarse 关断废止。
   C2 扩展接口（未来浮动工具栏等新玻璃控件）：HTML 声明
   data-sdf-lens="<滤镜id>" 即自动接入按钮级折射（位移图按真实尺寸/圆角
   建模，参数随桌面/移动档）；玻璃材质档位用 .glassy.l1/.l2/.l3 类声明。
   既有两枚按钮保持硬编码目标，不受本接口影响。 */
function setupButtonRefraction() {
  const root = document.documentElement;
  const defs = document.getElementById('sdf-defs');
  if (!defs || root.classList.contains('no-glass')) return;
  if (typeof ResizeObserver === 'undefined') return;
  const ua = navigator.userAgent;
  if (!/Chrome|Chromium|Edg\//.test(ua) || /Firefox|FxiOS/.test(ua)) return;

  /* 声明式目标（C2 扩展接口）：data-sdf-lens 属性值即滤镜 id，
     与硬编码目标合并后按元素去重（同元素只取首个目标，防双重初始化） */
  const declared = [...document.querySelectorAll('[data-sdf-lens]')]
    .filter((el) => !el.dataset.sdfReady)
    .map((el) => ({ el, id: el.dataset.sdfLens, key: el.dataset.sdfLens }));
  const targets = [
    { el: document.querySelector('.theme-toggle'), id: 'sdf-lens-theme', key: 'theme' },
    { el: document.querySelector('.to-top'), id: 'sdf-lens-totop', key: 'totop' },
    ...declared
  ].filter((t, i, arr) => {
    if (!t.el || t.el.dataset.sdfReady) return false;
    return arr.findIndex((o) => o.el === t.el) === i;
  });
  if (!targets.length) return;

  const parseRadiusPx = (el, w, h) => {
    const raw = getComputedStyle(el).borderTopLeftRadius;
    const v = parseFloat(raw) || 0;
    return Math.min(v, w / 2 - 1, h / 2 - 1);
  };

  const rebuilders = []; // 档位切换时统一触发（按钮尺寸跨档常不变，RO 不一定触发）
  targets.forEach((t) => {
    t.el.dataset.sdfReady = '1';
    t.el.dataset.sdfState = 'init';
    const initTier = refractionTier();
    let filter, feImg, feDisp, lastW = 0, lastH = 0, lastScale = 0, rafId = 0;
    try {
      ({ filter, feImg } = createSdfFilter(defs, t.id, initTier.strength * 2));
      feDisp = filter.querySelector('feDisplacementMap');
    } catch (error) {
      t.el.dataset.sdfState = 'degraded';
      return;
    }
    const rebuild = (tier) => {
      const w = t.el.offsetWidth, h = t.el.offsetHeight;
      if (w < 4 || h < 4) return;
      const scale = tier.strength * 2;
      if (w === lastW && h === lastH && scale === lastScale) return;
      lastW = w; lastH = h; lastScale = scale;
      try {
        const url = buildSdfMap(w, h, parseRadiusPx(t.el, w, h), tier);
        if (!/^data:image\/png;base64,/.test(url) || url.length < 100) {
          throw new Error(`map-gen-invalid(len=${url.length})`);
        }
        feImg.setAttribute('href', url);
        feImg.setAttributeNS(XLINK_NS, 'xlink:href', url);
        feDisp.setAttribute('scale', String(scale));
        const m = tier.margin;
        filter.setAttribute('x', `${(-m / w) * 100}%`);
        filter.setAttribute('y', `${(-m / h) * 100}%`);
        filter.setAttribute('width', `${((w + m * 2) / w) * 100}%`);
        filter.setAttribute('height', `${((h + m * 2) / h) * 100}%`);
        t.el.classList.add('btn-refraction');
        t.el.dataset.sdfState = 'active';
      } catch (error) {
        t.el.classList.remove('btn-refraction');
        t.el.dataset.sdfState = 'degraded';
        t.el.dataset.sdfReason = `map-gen:${error.message}`;
      }
    };
    /* RO 回调 rAF 合并（1.8③） */
    const scheduleRebuild = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => rebuild(refractionTier()));
    };
    new ResizeObserver(scheduleRebuild).observe(t.el);
    rebuild(initTier);
    rebuilders.push(scheduleRebuild);
  });
  /* 档位切换（1.8⑤）：以新档参数重建全部按钮 */
  window.matchMedia(TIER_MQ).addEventListener('change', () => {
    rebuilders.forEach((fn) => fn());
  });
}

setupNavigation();
setupScrollEffects();
setupGlassSupport();
setupThemeToggle();
setupThemeDock();
setupHeaderRefraction();
setupButtonRefraction();
setupNavTextAdapt();
setupMenuRefraction();
setupMagneticButtons();
loadProfile();
/* loadProjects：/projects/ 栏目页（Phase 3）恢复调用——函数内部含 #project-grid
   隐含依赖（赋值目标），非栏目页容器缺失时输出会失败，由调用页 DOM 保证。
   Home 不再调用（Phase 2 改为精选大卡+证据带）。 */
loadProjects();
