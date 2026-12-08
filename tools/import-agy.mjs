// 把 agy 产出的 JSON（docs/briefs/agy-out-N.json）写成 data/site.json + posts/<slug>.md
// 用法: node tools/import-agy.mjs docs/briefs/agy-out-1.json [--force]
import fs from 'node:fs';
const [file, flag] = process.argv.slice(2);
let raw = fs.readFileSync(file, 'utf8').trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
raw = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
const j = JSON.parse(raw);
if (j.site) { fs.writeFileSync('data/site.json', JSON.stringify(j.site, null, 2)); console.log('site.json'); }
for (const p of j.posts || []) {
  const f = `posts/${p.slug}.md`;
  if (fs.existsSync(f) && flag !== '--force') { console.log('skip (exists)', f); continue; }
  const fm = ['---', `title: ${p.title}`, `date: ${p.date}`, `tags: [${p.tags.join(', ')}]`, `summary: ${p.summary}`, '---', ''].join('\n');
  fs.writeFileSync(f, fm + p.body.trim() + '\n'); console.log(f);
}
