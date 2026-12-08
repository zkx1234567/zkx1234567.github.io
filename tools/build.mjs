// 扫描 posts/*.md 的 front matter → data/posts.json + feed.xml
// 写新文章：在 posts/ 新建 my-slug.md（头部 title/date/tags/summary），再运行 node tools/build.mjs
import fs from 'node:fs';
const site = JSON.parse(fs.readFileSync('data/site.json', 'utf8'));
const CFG = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));
const base = CFG.siteUrl || `https://${CFG.githubUser}.github.io/${CFG.repoName || 'blog'}/`;
const posts = fs.readdirSync('posts').filter(f => f.endsWith('.md')).map(f => {
  const src = fs.readFileSync('posts/' + f, 'utf8');
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const meta = { slug: f.slice(0, -3) };
  for (const line of (m ? m[1] : '').split(/\r?\n/)) {
    const k = line.match(/^(\w+):\s*(.*)$/); if (!k) continue;
    meta[k[1]] = k[1] === 'tags' ? k[2].replace(/^\[|\]$/g, '').split(',').map(s => s.trim()).filter(Boolean) : k[2].trim();
  }
  if (meta.draft === 'true') return null;
  return meta;
}).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync('data/posts.json', JSON.stringify(posts, null, 2));
const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
fs.writeFileSync('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${x(site.title)}</title><link>${base}</link><description>${x(site.tagline)}</description><language>zh-CN</language>
${posts.map(p => `<item><title>${x(p.title)}</title><link>${base}#/post/${p.slug}</link><guid>${base}#/post/${p.slug}</guid><pubDate>${new Date(p.date + 'T12:00:00+08:00').toUTCString()}</pubDate><description>${x(p.summary || '')}</description></item>`).join('\n')}
</channel></rss>
`);
console.log(`${posts.length} posts → data/posts.json, feed.xml`);
