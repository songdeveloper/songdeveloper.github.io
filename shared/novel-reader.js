/* 通用小说阅读器：注入页头与章节页脚，统一主题 / 字号 / 进度条 / 键盘翻章
 *
 * 用法：在 <head> 内同步引入（脚本放在 meta theme-color 之后，避免主题闪烁）
 *   <link rel="stylesheet" href="https://songdeveloper.github.io/shared/novel-reader.css?v=1">
 *   <script src="https://songdeveloper.github.io/shared/novel-reader.js?v=1"
 *     data-book="锈墟" data-toc="index.html" data-setting="setting.html"
 *     data-chapter="5"
 *     data-prev="ch04.html" data-prev-title="第四章 过境"
 *     data-next="ch06.html" data-next-title="第六章 种子库"></script>
 *
 * 非章节页（目录 / 设定集）省略 data-chapter 及 prev/next 属性即可，只注入页头。
 * 页头按钮：小说名（回目录）、目录、设定集、A−、A+、深浅色切换。
 * 章节页脚：左侧「← 上一章名称」（首章显示「← 已是开篇」），
 *           右侧「下一章名称 →」（末章显示「敬请期待 →」）。
 */
(function () {
  var HTML = document.documentElement;
  var cs = document.currentScript;

  function attr(name, def) {
    var v = cs ? cs.getAttribute(name) : null;
    return (v === null || v === '') ? def : v;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var CFG = {
    book: attr('data-book', '小说'),
    bookHref: attr('data-book-href', 'index.html'),
    toc: attr('data-toc', 'index.html'),
    setting: attr('data-setting', 'setting.html'),
    chapter: attr('data-chapter', ''),
    prev: attr('data-prev', ''),
    prevTitle: attr('data-prev-title', ''),
    next: attr('data-next', ''),
    nextTitle: attr('data-next-title', '')
  };
  var hasChapter = CFG.chapter !== '';

  /* ---------- 主题（键名沿用 xiuxu-theme，兼容旧数据） ---------- */
  function getTheme() {
    var t = null;
    try { t = localStorage.getItem('xiuxu-theme'); } catch (e) {}
    if (t !== 'dark' && t !== 'light') {
      t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return t;
  }
  function applyTheme(t) {
    HTML.setAttribute('data-theme', t);
    var meta = document.getElementById('themeColor');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#161a17' : '#e3f1df');
    var btn = document.getElementById('themeToggle');
    if (btn) {
      btn.textContent = t === 'dark' ? '☀' : '☾';
      btn.title = t === 'dark' ? '切换到浅色模式' : '切换到深色模式';
      btn.setAttribute('aria-label', btn.title);
    }
  }
  applyTheme(getTheme());

  /* ---------- 字号（键名沿用 xiuxu-font-size） ---------- */
  var FS_MIN = 15, FS_MAX = 24;
  function currentSize() {
    var v = parseFloat(getComputedStyle(HTML).getPropertyValue('--reading-size'));
    return Math.round(v) || 18;
  }
  function renderSize() {
    var dec = document.getElementById('fontDec'), inc = document.getElementById('fontInc');
    if (!dec || !inc) return;
    var v = currentSize();
    dec.disabled = v <= FS_MIN;
    inc.disabled = v >= FS_MAX;
    dec.title = '减小字号（当前 ' + v + 'px）';
    inc.title = '增大字号（当前 ' + v + 'px）';
  }
  function applySize(v) {
    v = Math.max(FS_MIN, Math.min(FS_MAX, Math.round(v)));
    HTML.style.setProperty('--reading-size', v + 'px');
    try { localStorage.setItem('xiuxu-font-size', String(v)); } catch (e) {}
    renderSize();
  }
  (function () {
    var saved = null;
    try { saved = parseInt(localStorage.getItem('xiuxu-font-size'), 10); } catch (e) {}
    if (saved >= FS_MIN && saved <= FS_MAX) HTML.style.setProperty('--reading-size', saved + 'px');
  })();

  /* ---------- 页头 / 页脚 ---------- */
  function headerHTML() {
    return '<header class="topbar"><div class="inner">' +
      '<a class="bk" href="' + esc(CFG.bookHref) + '">' + esc(CFG.book) + '</a>' +
      '<div class="tools">' +
      '<a href="' + esc(CFG.toc) + '" class="tool-btn">目录</a>' +
      '<a href="' + esc(CFG.setting) + '" class="tool-btn">设定集</a>' +
      '<button id="fontDec" class="font-btn small" type="button" aria-label="减小字号" title="减小字号">A−</button>' +
      '<button id="fontInc" class="font-btn large" type="button" aria-label="增大字号" title="增大字号">A+</button>' +
      '<button id="themeToggle" class="theme-btn" type="button" aria-label="切换深色或浅色模式" title="切换深浅色"></button>' +
      '</div></div></header>';
  }
  function pagerHTML() {
    var prev = CFG.prev
      ? '<a id="prevLink" href="' + esc(CFG.prev) + '">← ' + esc(CFG.prevTitle || '上一章') + '</a>'
      : '<span class="off">← 已是开篇</span>';
    var next = CFG.next
      ? '<a id="nextLink" href="' + esc(CFG.next) + '">' + esc(CFG.nextTitle || '下一章') + ' →</a>'
      : '<span class="off">敬请期待 →</span>';
    return '<nav class="pager">' + prev + next + '</nav>';
  }

  function bind() {
    var tg = document.getElementById('themeToggle');
    if (tg) tg.addEventListener('click', function () {
      var next = HTML.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('xiuxu-theme', next); } catch (e) {}
      applyTheme(next);
    });

    var dec = document.getElementById('fontDec'), inc = document.getElementById('fontInc');
    if (dec) dec.addEventListener('click', function () { applySize(currentSize() - 1); });
    if (inc) inc.addEventListener('click', function () { applySize(currentSize() + 1); });

    /* 未手动选过主题时跟随系统深浅色变化 */
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onSystemChange = function () {
        var saved = null;
        try { saved = localStorage.getItem('xiuxu-theme'); } catch (e) {}
        if (saved !== 'dark' && saved !== 'light') applyTheme(getTheme());
      };
      if (mq.addEventListener) mq.addEventListener('change', onSystemChange);
      else if (mq.addListener) mq.addListener(onSystemChange);
    }

    /* 键盘左右翻章 */
    var prev = document.getElementById('prevLink');
    var next = document.getElementById('nextLink');
    if (prev || next) {
      document.addEventListener('keydown', function (e) {
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'ArrowLeft' && prev) location.href = prev.getAttribute('href');
        if (e.key === 'ArrowRight' && next) location.href = next.getAttribute('href');
      });
    }
  }

  function bindProgress() {
    var bar = document.getElementById('progress');
    if (!bar) return;
    var onScroll = function () {
      var h = HTML.scrollHeight - window.innerHeight;
      var p = h > 0 ? (window.scrollY / h) * 100 : 0;
      bar.style.width = Math.min(100, Math.max(0, p)) + '%';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  function mount() {
    if (!document.querySelector('.topbar')) {
      document.body.insertAdjacentHTML('afterbegin', headerHTML());
    }
    if (hasChapter) {
      var prog = document.createElement('div');
      prog.className = 'progress';
      prog.id = 'progress';
      document.body.insertBefore(prog, document.body.firstChild);

      var wrap = document.querySelector('.wrap') || document.body;
      var foot = wrap.querySelector('.foot');
      if (foot) foot.insertAdjacentHTML('beforebegin', pagerHTML());
      else wrap.insertAdjacentHTML('beforeend', pagerHTML());
    }
    applyTheme(getTheme());
    renderSize();
    bind();
    bindProgress();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
