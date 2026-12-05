/* Toolbox 交互：搜索 / 筛选 / 收藏，数据来自 data.js，收藏存 localStorage。 */
(function () {
  'use strict';

  var root = document.getElementById('drawer-app');
  if (!root || !window.TOOLBOX_DATA) return;

  var DATA = window.TOOLBOX_DATA;
  var STORAGE_KEY = 'wenjaper-toolbox-favorites';
  var resources = Array.from(DATA.resources || []);
  var categories = Array.from(DATA.categories || []);

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function loadFavorites() {
    try {
      var parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (error) {
      return new Set();
    }
  }

  var favorites = loadFavorites();
  var state = { query: '', category: 'all', mode: 'all', tag: '' };

  var els = {
    search: root.querySelector('#tb-search'),
    list: root.querySelector('#tb-list'),
    empty: root.querySelector('#tb-empty'),
    count: root.querySelector('#tb-count'),
    categories: root.querySelector('#tb-categories'),
    tags: root.querySelector('#tb-tags'),
    reset: root.querySelector('#tb-reset'),
  };

  // 卡片轨道与列表共用同一份筛选结果与收藏集合；只创建一个实例，事件委托在 stage 上。
  var gallery = window.ToolboxGallery && window.ToolboxGallery.create({
    stage: root.querySelector('#gallery-stage'),
    track: root.querySelector('#gallery-track'),
    count: root.querySelector('#gallery-count'),
    items: resources,
    favorites: favorites,
    showCategory: true,
    onFavorite: function (id) { toggleFavorite(id); },
  });

  function saveFavorites() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(favorites)));
    } catch (error) {
      /* 存储不可用时本次会话仍可收藏 */
    }
  }

  function toggleFavorite(id) {
    if (!id) return;
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    saveFavorites();
    // 收藏模式下集合变化会改变筛选结果，必须重建；其余情况只同步卡片星标，保持当前焦点。
    render(state.mode !== 'favorites');
  }

  function buildChips() {
    els.categories.innerHTML = categories.map(function (category) {
      return '<button class="tb-chip" type="button" data-tb-category="' + esc(category) + '" aria-pressed="false">' +
        esc(category) + '</button>';
    }).join('');

    var tags = [];
    resources.forEach(function (r) {
      (r.tags || []).forEach(function (tag) {
        if (tags.indexOf(tag) === -1) tags.push(tag);
      });
    });
    els.tags.innerHTML = tags.map(function (tag) {
      return '<button class="tb-chip" type="button" data-tb-tag="' + esc(tag) + '" aria-pressed="false">' + esc(tag) + '</button>';
    }).join('');
  }

  function filtered() {
    var query = state.query.trim().toLocaleLowerCase();
    return resources.filter(function (r) {
      if (state.mode === 'favorites' && !favorites.has(r.id)) return false;
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (state.tag && (r.tags || []).indexOf(state.tag) === -1) return false;
      if (query) {
        var haystack = [r.name, r.description, r.category, r.subcategory]
          .concat(r.tags || []).join(' ').toLocaleLowerCase();
        if (haystack.indexOf(query) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      return String(b.addedAt || '').localeCompare(String(a.addedAt || ''));
    });
  }

  function itemHtml(r) {
    var fav = favorites.has(r.id);
    var label = DATA.statusLabels[r.status] || r.status;
    return '<article class="tb-item">' +
      '<div class="tb-item-main">' +
        '<div class="tb-item-title">' +
          '<a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.name) + '</a>' +
          '<span class="tb-status">' + esc(label) + '</span>' +
        '</div>' +
        '<p class="tb-item-desc">' + esc(r.description) + '</p>' +
      '</div>' +
      '<button class="tb-fav" type="button" data-tb-fav="' + esc(r.id) + '" aria-pressed="' +
        (fav ? 'true' : 'false') + '" aria-label="' + (fav ? '取消收藏 ' : '收藏 ') + esc(r.name) + '">' +
        '<span aria-hidden="true">' + (fav ? '★' : '☆') + '</span>' + (fav ? '已收藏' : '收藏') + '</button>' +
    '</article>';
  }

  function syncButtons() {
    function sync(selector, attr, value) {
      Array.prototype.forEach.call(root.querySelectorAll(selector), function (button) {
        var active = button.getAttribute(attr) === value;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
    sync('[data-tb-mode]', 'data-tb-mode', state.mode);
    sync('[data-tb-category]', 'data-tb-category', state.category);
    sync('[data-tb-tag]', 'data-tb-tag', state.tag);
  }

  function render(preserveGalleryFocus) {
    var items = filtered();
    els.count.textContent = items.length + ' 项';
    els.list.innerHTML = items.map(itemHtml).join('');
    els.empty.hidden = items.length !== 0;
    if (gallery) {
      if (preserveGalleryFocus) gallery.setFavorites(favorites);
      else gallery.setItems(items, favorites);
    }
    syncButtons();
  }

  function resetFilters() {
    state.query = '';
    state.category = 'all';
    state.mode = 'all';
    state.tag = '';
    els.search.value = '';
    render();
  }

  els.search.addEventListener('input', function (event) {
    state.query = event.target.value;
    render();
  });

  root.addEventListener('click', function (event) {
    var target = event.target.closest('button');
    if (!target || !root.contains(target)) return;

    if (target.hasAttribute('data-tb-fav')) {
      toggleFavorite(target.getAttribute('data-tb-fav'));
      return;
    }
    if (target.hasAttribute('data-tb-mode')) {
      state.mode = target.getAttribute('data-tb-mode');
      render();
      return;
    }
    if (target.hasAttribute('data-tb-category')) {
      var category = target.getAttribute('data-tb-category');
      state.category = state.category === category ? 'all' : category;
      render();
      return;
    }
    if (target.hasAttribute('data-tb-tag')) {
      var tag = target.getAttribute('data-tb-tag');
      state.tag = state.tag === tag ? '' : tag;
      render();
      return;
    }
    if (target === els.reset) resetFilters();
  });

  buildChips();
  render();
})();
