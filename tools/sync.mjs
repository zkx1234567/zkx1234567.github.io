// 同步 GitHub 公开仓库 + Steam 创意工坊作品 → data/github.json, data/workshop.json
// 用法: node tools/sync.mjs   （零依赖，Node 18+）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
const UA = { 'User-Agent': 'personal-blog-sync' };
const save = (f, o) => fs.writeFileSync(path.join(ROOT, 'data', f), JSON.stringify(o, null, 2));

async function github() {
  // 只用未认证的公开接口：私有仓库永远不会被拉进来
  const r = await fetch(`https://api.github.com/users/${CFG.githubUser}/repos?per_page=100&sort=updated`,
    { headers: { ...UA, Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('GitHub ' + r.status);
  const repos = (await r.json())
    .filter(x => !x.private && !x.fork && !CFG.excludeRepos.includes(x.name))
    .map(x => ({
      name: x.name, description: x.description || '', url: x.html_url,
      homepage: x.homepage || (x.has_pages ? `https://${CFG.githubUser}.github.io/${x.name}/` : ''),
      language: x.language, stars: x.stargazers_count, forks: x.forks_count,
      topics: x.topics || [], created: x.created_at, updated: x.pushed_at,
      pinned: CFG.pinnedRepos.includes(x.name),
    }));
  save('github.json', { user: CFG.githubUser, synced: new Date().toISOString(), repos });
  console.log(`[github] ${repos.length} public repos`);
}

async function workshop() {
  const ids = new Set();
  for (let p = 1; p <= 20; p++) {
    const html = await (await fetch(`https://steamcommunity.com/profiles/${CFG.steamId}/myworkshopfiles/?numperpage=30&p=${p}`,
      { headers: UA, signal: AbortSignal.timeout(30000) })).text();
    const n = ids.size;
    for (const m of html.matchAll(/filedetails\/\?id=(\d+)/g)) ids.add(m[1]);
    if (ids.size === n) break;
  }
  const body = new URLSearchParams({ itemcount: String(ids.size) });
  [...ids].forEach((id, i) => body.append(`publishedfileids[${i}]`, id));
  const j = await (await fetch('https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/',
    { method: 'POST', body, signal: AbortSignal.timeout(30000) })).json();
  const items = (j.response.publishedfiledetails || [])
    .filter(f => f.result === 1 && f.creator === CFG.steamId && !f.banned && f.visibility === 0)
    .map(f => ({
      id: f.publishedfileid, title: f.title,
      url: `https://steamcommunity.com/sharedfiles/filedetails/?id=${f.publishedfileid}`,
      preview: f.preview_url, app: f.consumer_app_id,
      tags: (f.tags || []).map(t => t.tag),
      description: (f.description || '').replace(/\[\/?[^\]]+\]/g, '').trim().slice(0, 600),
      subscriptions: f.subscriptions | 0, favorited: f.favorited | 0, views: f.views | 0,
      created: f.time_created * 1000, updated: f.time_updated * 1000,
    }))
    .sort((a, b) => b.created - a.created);
  save('workshop.json', { steamId: CFG.steamId, synced: new Date().toISOString(), items });
  console.log(`[workshop] ${items.length} public items`);
}

const results = await Promise.allSettled([github(), workshop()]);
for (const r of results) if (r.status === 'rejected') { console.error(r.reason); process.exitCode = 1; }
