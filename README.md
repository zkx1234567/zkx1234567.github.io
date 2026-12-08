# 光影晶格 · Light & Lattice

个人博客：文章 + GitHub 开源仓库 + Steam 创意工坊作品。纯静态、零依赖，可直接部署到 GitHub Pages。

## 目录
- `index.html` + `assets/`：站点（hash 路由：首页 / 文章 / 开源 / 创意工坊 / 关于）
- `posts/*.md`：文章（头部 front matter：title / date / tags / summary，`draft: true` 不发布）
- `data/site.json`：博客名、简介、关于页
- `data/github.json`、`data/workshop.json`：由 `tools/sync.mjs` 自动生成，别手改
- `site.config.json`：GitHub 用户名、SteamID、排除的仓库、置顶仓库、站点地址
- `docs/briefs/`：交给 Antigravity（agy）的写作 brief（仅本地，不进仓库）

## 常用命令（Node 18+）
```
node tools/sync.mjs     # 拉取公开仓库 + 公开工坊作品
node tools/build.mjs    # 重建 data/posts.json 和 feed.xml（写完新文章后运行）
node tools/serve.mjs    # 本地预览 http://localhost:8990
node tools/import-agy.mjs docs/briefs/agy-out-N.json   # 导入 agy 写的文章
```

## 分工
- Claude：站点结构、样式、数据同步脚本
- Antigravity（gemini-4-neon-high）：博客名、简介、关于页与首批 5 篇文章

## 隐私
同步只用 GitHub 未认证公开接口和 Steam 公开工坊，私有仓库不会进来；`excludeRepos` 可再排除公开但不想展示的仓库。
