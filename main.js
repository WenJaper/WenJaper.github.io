/* ============================================================
   WenJaper 个人网站 · MVP 交互
   无依赖、无构建步骤；所有内容来自本文件顶部配置或 GitHub 公开 API。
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

setupNavigation();
setupScrollEffects();
loadProfile();
loadProjects();
