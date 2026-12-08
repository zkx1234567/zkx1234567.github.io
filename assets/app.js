(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const app = $('#app');
  const { esc, render } = window.Markdown;
  const cache = {};
  const load = async (url, type = 'json') => {
    if (cache[url]) return cache[url];
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(url + ' ' + r.status);
    return (cache[url] = type === 'json' ? await r.json() : await r.text());
  };
  const fmtDate = d => { const t = new Date(d); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  const num = n => n >= 10000 ? (n / 10000).toFixed(1) + '万' : n.toLocaleString('zh-CN');
  const GENERIC_TAGS = new Set(['Web', 'Wallpaper', 'Customizable', 'Dynamic resolution', 'Everyone', 'Audio responsive', 'Approved']);
  const TAG_ZH = { Fantasy: '奇幻', 'Sci-Fi': '科幻', Vehicle: '载具', Landscape: '风景', Game: '游戏', Anime: '动漫', Sports: '体育', Relaxing: '治愈', Guys: '人物' };
  const LANG_COLOR = { JavaScript: '#e8c547', Python: '#4b7fb8', HTML: '#d9643a', TypeScript: '#3a78c8', CSS: '#7b5bb5' };

  // ---------- 主题 ----------
  $('#theme-btn').onclick = () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; localStorage.setItem('theme', t);
  };

  // ---------- 组件 ----------
  const postItem = p => `
    <article class="post-item">
      <time>${p.date}</time>
      <div>
        <h3><a href="#/post/${p.slug}">${esc(p.title)}</a></h3>
        <p class="muted">${esc(p.summary || '')}</p>
        <div class="tags">${(p.tags || []).map(t => `<a class="tag" href="#/posts?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>
      </div>
    </article>`;

  const repoCard = r => `
    <article class="card repo">
      <h3><a href="${r.url}" target="_blank" rel="noopener">${esc(r.name)}</a>${r.pinned ? '<span class="pin" title="置顶">★</span>' : ''}</h3>
      <p>${esc(r.description || '暂无描述')}</p>
      <div class="topics">${r.topics.slice(0, 4).map(t => `<span>${esc(t)}</span>`).join('')}</div>
      <div class="meta">
        ${r.language ? `<span><i class="dot" style="background:${LANG_COLOR[r.language] || 'var(--accent)'}"></i>${r.language}</span>` : ''}
        <span>★ ${r.stars}</span>
        <span>更新于 ${fmtDate(r.updated)}</span>
        ${r.homepage ? `<a class="btn-sm" href="${r.homepage}" target="_blank" rel="noopener">在线访问 ↗</a>` : ''}
      </div>
    </article>`;

  const wsCard = w => {
    const tags = w.tags.filter(t => !GENERIC_TAGS.has(t));
    return `
    <article class="card ws">
      <a class="ws-thumb" href="${w.url}" target="_blank" rel="noopener">
        <img src="${w.preview}" alt="${esc(w.title)}" loading="lazy" referrerpolicy="no-referrer">
      </a>
      <div class="ws-body">
        <h3><a href="${w.url}" target="_blank" rel="noopener">${esc(w.title)}</a></h3>
        <div class="meta">
          ${tags.map(t => `<span class="tag">${TAG_ZH[t] || esc(t)}</span>`).join('')}
          <span title="当前订阅">⬇ ${num(w.subscriptions)}</span>
          <span title="收藏">♥ ${num(w.favorited)}</span>
          <span>${fmtDate(w.created)}</span>
        </div>
      </div>
    </article>`;
  };

  // ---------- 页面 ----------
  async function home() {
    const [site, posts, gh, ws] = await Promise.all([load('data/site.json'), load('data/posts.json'), load('data/github.json'), load('data/workshop.json')]);
    const subs = ws.items.reduce((a, b) => a + b.subscriptions, 0);
    const topWs = [...ws.items].sort((a, b) => b.subscriptions - a.subscriptions).slice(0, 6);
    const pinned = gh.repos.filter(r => r.pinned).slice(0, 4);
    return `
      <section class="hero">
        <div class="hero-text">
          <p class="eyebrow">${esc(site.titleEn)}</p>
          <h1>${esc(site.title)}</h1>
          <p class="tagline">${esc(site.tagline)}</p>
          <p class="bio">${esc(site.bio)}</p>
          <div class="hero-links">
            <a class="btn" href="#/posts">读文章</a>
            <a class="btn ghost" href="https://github.com/${gh.user}" target="_blank" rel="noopener">GitHub ↗</a>
            <a class="btn ghost" href="https://steamcommunity.com/profiles/${ws.steamId}/myworkshopfiles/" target="_blank" rel="noopener">创意工坊 ↗</a>
          </div>
        </div>
        <dl class="stats">
          <div><dt>文章</dt><dd>${posts.length}</dd></div>
          <div><dt>开源仓库</dt><dd>${gh.repos.length}</dd></div>
          <div><dt>工坊作品</dt><dd>${ws.items.length}</dd></div>
          <div><dt>当前订阅</dt><dd>${num(subs)}</dd></div>
        </dl>
      </section>
      <section>
        <div class="sec-head"><h2>最近文章</h2><a href="#/posts">全部 →</a></div>
        <div class="post-list">${posts.slice(0, 4).map(postItem).join('')}</div>
      </section>
      <section>
        <div class="sec-head"><h2>创意工坊 · 人气作品</h2><a href="#/workshop">全部 ${ws.items.length} 个 →</a></div>
        <div class="grid ws-grid">${topWs.map(wsCard).join('')}</div>
      </section>
      <section>
        <div class="sec-head"><h2>开源项目</h2><a href="#/projects">全部 →</a></div>
        <div class="grid repo-grid">${pinned.map(repoCard).join('')}</div>
      </section>`;
  }

  async function postsPage(q) {
    const posts = await load('data/posts.json');
    const tag = q.get('tag');
    const tags = [...new Set(posts.flatMap(p => p.tags || []))];
    const list = tag ? posts.filter(p => (p.tags || []).includes(tag)) : posts;
    const byYear = {};
    list.forEach(p => (byYear[p.date.slice(0, 4)] ||= []).push(p));
    return `
      <header class="page-head"><h1>文章</h1><p class="muted">共 ${posts.length} 篇${tag ? `，标签「${esc(tag)}」下 ${list.length} 篇` : ''}</p></header>
      <div class="chips">
        <a class="chip ${tag ? '' : 'on'}" href="#/posts">全部</a>
        ${tags.map(t => `<a class="chip ${t === tag ? 'on' : ''}" href="#/posts?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}
      </div>
      ${Object.keys(byYear).sort().reverse().map(y => `<h2 class="year">${y}</h2><div class="post-list">${byYear[y].map(postItem).join('')}</div>`).join('')}`;
  }

  async function post(slug) {
    const posts = await load('data/posts.json');
    const i = posts.findIndex(p => p.slug === slug);
    if (i < 0) return notFound();
    const p = posts[i];
    const md = (await load(`posts/${slug}.md`, 'text')).replace(/^---[\s\S]*?\n---\s*\n/, '');
    const html = render(md);
    const toc = [...html.matchAll(/<h([23]) id="([^"]+)">(.*?)<\/h\1>/g)];
    const words = md.replace(/\s/g, '').length;
    const prev = posts[i + 1], next = posts[i - 1];
    document.title = p.title + ' · ' + (cache['data/site.json']?.title || '');
    return `
      <article class="article">
        <header class="article-head">
          <a class="back" href="#/posts">← 文章</a>
          <h1>${esc(p.title)}</h1>
          <p class="muted"><time>${p.date}</time> · 约 ${Math.max(1, Math.round(words / 450))} 分钟 · ${(p.tags || []).map(t => `<a class="tag" href="#/posts?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</p>
        </header>
        <div class="article-layout">
          <div class="prose">${html}</div>
          ${toc.length > 2 ? `<aside class="toc"><p>目录</p>${toc.map(m => `<a class="l${m[1]}" href="#/post/${slug}" data-anchor="${m[2]}">${m[3].replace(/<[^>]+>/g, '')}</a>`).join('')}</aside>` : ''}
        </div>
        <nav class="pager">
          ${prev ? `<a href="#/post/${prev.slug}"><small>上一篇</small>${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a class="r" href="#/post/${next.slug}"><small>下一篇</small>${esc(next.title)}</a>` : '<span></span>'}
        </nav>
      </article>`;
  }

  async function projects() {
    const gh = await load('data/github.json');
    const repos = [...gh.repos].sort((a, b) => (b.pinned - a.pinned) || (new Date(b.updated) - new Date(a.updated)));
    const langs = [...new Set(repos.map(r => r.language).filter(Boolean))];
    return `
      <header class="page-head"><h1>开源项目</h1>
        <p class="muted">来自 <a href="https://github.com/${gh.user}" target="_blank" rel="noopener">github.com/${gh.user}</a> 的公开仓库 · 同步于 ${fmtDate(gh.synced)}</p></header>
      <div class="chips" data-filter="repo">
        <button class="chip on" data-v="">全部</button>${langs.map(l => `<button class="chip" data-v="${l}">${l}</button>`).join('')}
      </div>
      <div class="grid repo-grid">${repos.map(r => `<div data-lang="${r.language || ''}">${repoCard(r)}</div>`).join('')}</div>`;
  }

  async function workshop(q) {
    const ws = await load('data/workshop.json');
    const sort = q.get('sort') || 'new';
    const items = [...ws.items].sort(sort === 'hot' ? (a, b) => b.subscriptions - a.subscriptions : (a, b) => b.created - a.created);
    const cats = [...new Set(ws.items.flatMap(w => w.tags.filter(t => !GENERIC_TAGS.has(t))))];
    const subs = ws.items.reduce((a, b) => a + b.subscriptions, 0);
    return `
      <header class="page-head"><h1>创意工坊作品</h1>
        <p class="muted">Wallpaper Engine 动态壁纸 · ${ws.items.length} 个作品 · 当前订阅合计 ${num(subs)} · 同步于 ${fmtDate(ws.synced)}</p></header>
      <div class="toolbar">
        <div class="chips" data-filter="ws">
          <button class="chip on" data-v="">全部</button>${cats.map(c => `<button class="chip" data-v="${c}">${TAG_ZH[c] || c}</button>`).join('')}
        </div>
        <div class="seg">
          <a class="${sort === 'new' ? 'on' : ''}" href="#/workshop?sort=new">最新</a>
          <a class="${sort === 'hot' ? 'on' : ''}" href="#/workshop?sort=hot">最多订阅</a>
        </div>
      </div>
      <div class="grid ws-grid">${items.map(w => `<div data-cat="${w.tags.join('|')}">${wsCard(w)}</div>`).join('')}</div>
      <p class="muted small note">部分作品为同人创作，仅供非商业欣赏；版权归原作者所有。</p>`;
  }

  async function about() {
    const [site, gh, ws] = await Promise.all([load('data/site.json'), load('data/github.json'), load('data/workshop.json')]);
    return `
      <article class="article narrow">
        <header class="article-head"><h1>关于</h1><p class="muted">${esc(site.taglineEn)}</p></header>
        <div class="prose">${render(site.about)}
          <h2 id="contact">在哪里找到我</h2>
          <ul>
            <li>GitHub：<a href="https://github.com/${gh.user}" target="_blank" rel="noopener">github.com/${gh.user}</a></li>
            <li>Steam 创意工坊：<a href="https://steamcommunity.com/profiles/${ws.steamId}/myworkshopfiles/" target="_blank" rel="noopener">我的作品</a></li>
          </ul>
          <blockquote><p>${esc(site.bioEn)}</p></blockquote>
        </div>
      </article>`;
  }

  const notFound = () => `<div class="empty"><h1>404</h1><p class="muted">这一页走丢了。<a href="#/">回首页</a></p></div>`;

  // ---------- 路由 ----------
  async function route() {
    const [pathPart, qs] = (location.hash.slice(1) || '/').split('?');
    const q = new URLSearchParams(qs || '');
    const seg = pathPart.split('/').filter(Boolean);
    const page = seg[0] || 'home';
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === (page === 'post' ? 'posts' : page)));
    const site = await load('data/site.json').catch(() => ({}));
    document.title = site.title ? `${site.title} · ${site.titleEn}` : '博客';
    try {
      const view = { home, posts: () => postsPage(q), post: () => post(decodeURIComponent(seg[1] || '')), projects, workshop: () => workshop(q), about }[page];
      app.innerHTML = view ? await view() : notFound();
    } catch (e) {
      console.error(e);
      app.innerHTML = `<div class="empty"><h1>加载失败</h1><p class="muted">${esc(String(e.message))}</p><p class="muted small">请通过本地服务器或 GitHub Pages 打开（直接双击 HTML 无法读取数据文件）。</p></div>`;
    }
    bind();
    if (!q.has('keep')) window.scrollTo(0, 0);
  }

  function bind() {
    app.querySelectorAll('.chips[data-filter]').forEach(box => box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      box.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b));
      const v = b.dataset.v, attr = box.dataset.filter === 'ws' ? 'cat' : 'lang';
      app.querySelectorAll(`[data-${attr}]`).forEach(el => {
        el.hidden = !!v && !el.dataset[attr].split('|').includes(v);
      });
    }));
    app.querySelectorAll('[data-anchor]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault(); document.getElementById(a.dataset.anchor)?.scrollIntoView({ behavior: 'smooth' });
    }));
  }

  // 页脚
  Promise.all([load('data/site.json'), load('data/github.json'), load('data/workshop.json')]).then(([s, g, w]) => {
    $('#brand-name').textContent = s.title;
    $('#foot-name').textContent = `© ${new Date().getFullYear()} ${s.title} · ${s.titleEn}`;
    $('#foot-gh').href = `https://github.com/${g.user}`;
    $('#foot-steam').href = `https://steamcommunity.com/profiles/${w.steamId}/myworkshopfiles/`;
    $('#foot-sync').textContent = `作品数据同步于 ${fmtDate(w.synced)}`;
  }).catch(() => {});

  addEventListener('hashchange', route);
  route();
})();
