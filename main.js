/* ============================================================
   WenJaper 个人网站 · GooseHyperGlassCDN 液态玻璃接入
   组件库：https://glass.goose.cc.cd（一行 <script> 引入，零运行时依赖）
   严格遵循官方文档要求：
   1. <liquid-glass> 标签必须显式设置 CSS 宽高（Canvas 无宽高不渲染）；
   2. 数据一律用 JS API 注入（setTabs / setButtons / setState），禁止
      HTML 属性传 JSON；在元素渲染后的 requestAnimationFrame 内调用；
   3. SVG 图标必须带 viewport: 24（默认 960 会把图标缩成蚂蚁）；
   4. 交互事件统一 document 委托监听（lg-statechange / lg-buttontap / lg-back）；
   5. WebGL 上下文数量有限（8-16）：本站共 4 个组件；
      主题切换按官方 SPA 标准模式重建——先 remove() 释放旧上下文，
      再 append 进已在 DOM 的容器 → set mode → 传壁纸 → 注入数据；
   6. 多组件错峰插入（约 150ms 一个），避免首屏同步编译着色器卡顿。
   设计校准：dickwu/apple-design-skill（Apple HIG）——玻璃只上功能层，
   内容层保持实色；一屏只着一个主色按钮；标签 ≤5 个；44pt 触控目标。
   ============================================================ */

const GITHUB_USER = 'WenJaper';
const API_USER = `https://api.github.com/users/${GITHUB_USER}`;
const API_REPOS = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated&type=owner`;
const MAX_PROJECTS = 6;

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

/* ============================================================
   液态玻璃组件管理
   ============================================================ */

/* ---------- 导航标签（viewport: 24 为官方避坑要求，缺省 960 图标会缩成蚂蚁） ---------- */
const NAV_TABS = [
  { icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z', label: '首页', viewport: 24 },
  { icon: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z', label: '关于', viewport: 24 },
  { icon: 'M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z', label: '技能', viewport: 24 },
  { icon: 'M20 6h-8l-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z', label: '作品', viewport: 24 },
  { icon: 'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z', label: '联系我', viewport: 24 },
];

/* 按钮组：HIG 色彩预算——一屏只着一个主色按钮（blue），另一个用中性 surface */
const HERO_BUTTONS = [
  { id: 'projects', label: '查看作品', style: 'blue' },
  { id: 'contact', label: '联系我', style: 'surface' },
];

const SECTION_IDS = ['home', 'about', 'skills', 'projects', 'contact'];

/* 组件规格：主题切换重建时使用（官方 SPA 标准模式） */
const GLASS_SPECS = [
  { host: '#glass-nav-host', id: 'glass-nav', mode: 'single-bottom-tabs', style: 'width:min(92vw,560px);height:96px;border-radius:24px;overflow:hidden', wallpaper: true },
  { host: '#glass-actions-host', id: 'glass-actions', mode: 'buttons', style: 'width:min(100%,360px);height:140px;border-radius:22px;overflow:hidden', wallpaper: true },
  { host: '#glass-theme-host', id: 'glass-theme', mode: 'single-toggle', style: 'width:124px;height:104px;border-radius:22px;overflow:hidden', wallpaper: true },
];

let navEl = null;        // 当前导航组件实例（滚动侦同步用）
let spyTab = -1;         // 当前滚动侦识别的栏目
let spySyncing = false;  // 程序化 setState 期间抑制事件回环
let rebuilding = false;  // 主题重建期间忽略组件事件
let currentDark = false;
let rebuildGeneration = 0;
let rebuildTimers = [];

/* ---------- 壁纸快照：按原站背景场景重绘，而非只画三团近似色 ----------
   组件库不能直接采样 DOM。这里以 1440×900 设计基准复刻 bg-scene：
   同步线性底色、三处极光光斑、Hero 光晕和 SVG 电路走线。
   动态 blob 的呼吸动画无法通过静态 wallpaper 实时同步，故采用中间亮度快照。 */
const wallpaperCache = { light: null, dark: null };
function makeWallpaper(dark) {
  const key = dark ? 'dark' : 'light';
  if (wallpaperCache[key]) return wallpaperCache[key];
  const cv = document.createElement('canvas');
  cv.width = 1440; cv.height = 900;
  const ctx = cv.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, 1440, 900);
  if (dark) {
    base.addColorStop(0, '#0b0d12'); base.addColorStop(0.55, '#11141c'); base.addColorStop(1, '#0e1220');
  } else {
    base.addColorStop(0, '#f7f9fd'); base.addColorStop(0.55, '#eef2f9'); base.addColorStop(1, '#f2f0fb');
  }
  ctx.fillStyle = base; ctx.fillRect(0, 0, 1440, 900);
  const blob = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, 1440, 900);
  };
  const alpha = dark ? [0.22, 0.18, 0.16] : [0.34, 0.30, 0.27];
  blob(230, 238, 360, `rgba(99,102,241,${alpha[0]})`);
  blob(1238, 579, 360, `rgba(139,92,246,${alpha[1]})`);
  blob(575, 698, 360, `rgba(6,182,212,${alpha[2]})`);
  blob(1310, 90, 310, dark ? 'rgba(99,102,241,0.07)' : 'rgba(99,102,241,0.09)');
  ctx.save();
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = dark ? 'rgba(129,140,248,0.12)' : 'rgba(99,102,241,0.15)';
  const paths = [
    [[-20,140],[300,140],[360,200],[620,200]], [[1460,100],[1180,100],[1120,160],[960,160]],
    [[-20,760],[180,760],[240,820],[520,820]], [[1460,700],[1240,700],[1180,760],[900,760]],
    [[-20,420],[140,420],[200,480],[420,480]], [[1460,500],[1320,500],[1260,560],[1100,560]],
    [[760,940],[760,800],[820,740],[980,740]], [[620,-20],[620,120],[560,180],[420,180]],
  ];
  for (const p of paths) { ctx.beginPath(); ctx.moveTo(p[0][0],p[0][1]); for(let i=1;i<p.length;i++) ctx.lineTo(p[i][0],p[i][1]); ctx.stroke(); }
  ctx.strokeStyle = dark ? 'rgba(34,211,238,0.11)' : 'rgba(6,182,212,0.13)';
  const cyan = [[-20,600],[160,600],[220,660],[480,660]];
  ctx.beginPath(); cyan.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.stroke();
  const other = [[1460,260],[1260,260],[1200,320],[1020,320]];
  ctx.beginPath(); other.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.stroke();
  const vertical = [[880,-20],[880,100],[940,160],[1080,160]];
  ctx.beginPath(); vertical.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.stroke();
  ctx.fillStyle = dark ? 'rgba(129,140,248,0.18)' : 'rgba(99,102,241,0.18)';
  [[620,200],[960,160],[520,820],[900,760],[420,480],[1100,560],[980,740],[420,180],[100,640],[124,640],[148,640],[172,640]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fill();});
  ctx.restore();
  const url = cv.toDataURL('image/jpeg', 0.9);
  wallpaperCache[key] = url;
  return url;
}

/* ---------- 单个组件的注入（官方第 3 步：等一帧，确保组件挂载完毕） ---------- */
function hydrateGlass(spec, el, dark) {
  requestAnimationFrame(() => {
    if (spec.id === 'glass-nav' && typeof el.setTabs === 'function') {
      navEl = el;
      el.setTabs([NAV_TABS]); // single-bottom-tabs 读 config[0]（官方 API）
      if (spyTab > 0) el.setState({ selectedTab: spyTab }); // 重建后恢复滚动侦高亮
    }
    if (spec.id === 'glass-actions' && typeof el.setButtons === 'function') {
      el.setButtons(HERO_BUTTONS);
    }
    if (spec.id === 'glass-theme' && typeof el.setState === 'function') {
      el.setState({ toggleOn: dark }); // 重建后的开关与当前主题同步
    }
  });
}

/* ---------- 初始注入：静态标签已带 mode，这里补壁纸 + 数据（错峰 150ms） ---------- */
function initGlassComponents() {
  let step = 0;
  const next = (fn) => setTimeout(fn, (step++) * 150);
  const wp = makeWallpaper(currentDark);
  GLASS_SPECS.forEach((spec) => {
    if (!spec.wallpaper) return;
    const el = document.getElementById(spec.id);
    if (el) next(() => el.setAttribute('wallpaper', wp));
  });
  requestAnimationFrame(() => {
    GLASS_SPECS.forEach((spec) => {
      const el = document.getElementById(spec.id);
      if (el) hydrateGlass(spec, el, currentDark);
    });
    markFallbackNavOk();
  });
}

/* ---------- 主题切换：官方 SPA 标准模式重建全部组件 ----------
   1) 先 remove() 旧实例 → disconnectedCallback 释放 WebGL 上下文；
   2) 再 createElement → append 进已在 DOM 的容器（游离容器不触发
      connectedCallback，mode 会被丢弃）→ setAttribute('mode') → 壁纸 → 注入；
   3) 错峰 150ms。 */
function rebuildGlassComponents(dark) {
  rebuilding = true;
  const generation = ++rebuildGeneration;
  rebuildTimers.forEach(clearTimeout);
  rebuildTimers = [];
  document.querySelectorAll('liquid-glass').forEach((el) => el.remove());
  const wp = makeWallpaper(dark);
  GLASS_SPECS.forEach((spec, index) => {
    const timer = setTimeout(() => {
      if (generation !== rebuildGeneration) return;
      const host = document.querySelector(spec.host);
      if (!host) return;
      const el = document.createElement('liquid-glass');
      el.id = spec.id;
      el.style.cssText = spec.style;
      host.appendChild(el);
      el.setAttribute('mode', spec.mode);
      if (spec.wallpaper) el.setAttribute('wallpaper', wp);
      hydrateGlass(spec, el, dark);
    }, 250 + index * 150);
    rebuildTimers.push(timer);
  });
  const finish = setTimeout(() => {
    if (generation === rebuildGeneration) {
      rebuilding = false;
      rebuildTimers = [];
    }
  }, 250 + GLASS_SPECS.length * 150 + 400);
  rebuildTimers.push(finish);
}
function setTheme(dark) {
  if (dark === currentDark) return;
  currentDark = dark;
  try { localStorage.setItem('wenjaper-theme', dark ? 'dark' : 'light'); } catch (_) {}
  document.body.classList.toggle('dark', dark);
  rebuildGlassComponents(dark);
}

/* ---------- 事件接线：官方统一 document 委托监听 ---------- */
document.addEventListener('lg-statechange', (e) => {
  if (rebuilding) return; // 重建期间 setState 的回声事件全部忽略
  const detail = e.detail || {};
  const id = e.target && e.target.id;
  if (id === 'glass-theme' && 'toggleOn' in detail) {
    setTheme(!!detail.toggleOn);
    return;
  }
  if (id === 'glass-nav' && typeof detail.selectedTab === 'number') {
    if (spySyncing) return; // 滚动侦的程序化同步不再回触发滚动
    scrollToSection(detail.selectedTab);
  }
});

document.addEventListener('lg-buttontap', (e) => {
  const id = e.detail && e.detail.id;
  if (id === 'projects') scrollToSection(3);
  if (id === 'contact') scrollToSection(4);
});

/* 导航组件自带的返回箭头 → 回到顶部 */
document.addEventListener('lg-back', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

function scrollToSection(index) {
  const target = document.getElementById(SECTION_IDS[index]);
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- 滚动侦：程序化 setState 同步导航选中 pill ----------
   官方 setState 为浅合并并触发重建选中态；spySyncing 标志确保
   程序化同步派发的同步事件不会再次触发滚动（防回环）。 */
function setupScrollSpy() {
  if (!('IntersectionObserver' in window)) return;
  const sections = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const index = SECTION_IDS.indexOf(entry.target.id);
      if (index < 0 || index === spyTab) return;
      spyTab = index;
      if (rebuilding || !navEl || typeof navEl.setState !== 'function') return;
      spySyncing = true;
      navEl.setState({ selectedTab: index });
      spySyncing = false;
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((section) => observer.observe(section));
}

/* ---------- 降级导航：CDN 不可达 / 组件未注册时显形 ---------- */
function markFallbackNavOk() {
  const fallback = document.getElementById('fallback-nav');
  if (fallback) fallback.classList.add('sr-only');
}
function setupLibWatchdog() {
  const check = () => {
    const ok = window.customElements && customElements.get('liquid-glass');
    const fallback = document.getElementById('fallback-nav');
    if (!ok && fallback) { fallback.hidden = false; fallback.classList.remove('sr-only'); }
  };
  window.addEventListener('load', () => setTimeout(check, 2500));
  setTimeout(check, 5000);
}

/* ---------- 滚动动画 / 回到顶部 ---------- */
function setupScrollEffects() {
  const revealItems = document.querySelectorAll('.reveal');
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

try {
  const savedTheme = localStorage.getItem('wenjaper-theme');
  currentDark = savedTheme ? savedTheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
} catch (_) {
  currentDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
}
document.body.classList.toggle('dark', currentDark);

setupScrollEffects();
setupScrollSpy();
setupLibWatchdog();
initGlassComponents();
loadProfile();
loadProjects();
