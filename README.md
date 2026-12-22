# AI 观察室

公开站启用 [GitHub Actions 日报与月报](automation/actions.md)。接手时先查看线上运行状态和最新 main，无需再为公开站注册本地调度。以下本地任务适用于人工补充和原站维护。

## 换电脑或让其他 AI 接手

先读 [更新与迁移手册](automation/README.md)。安装 Node.js 22.18+ 或 24，运行 `npm ci`，再用 `npm run plan:daily` 或 `npm run plan:monthly` 查看当前任务。提示词、信息源与定时规则在 [automation](automation/)。默认支持只用 GitHub 更新公开站。

AI 技术日报、模型迭代、研究方向和能力评测。公开版是静态网页，读者用浏览器打开即可阅读。GitHub 保存代码和公开内容，可由维护者、研究者和不同 AI 工具共同供稿。

原 ChatGPT Sites 站点的日报等资料保存在云端 R2，站点的访问设置要求登录。新站从仓库里的 JSON 构建页面。维护者通过 GitHub 提交资料，访问网页的读者无需登录 ChatGPT 或获取 API 密钥。

## 本地开发

使用 Node.js 22。

```sh
npm ci
npm run dev
```

发布前运行以下命令，构建产物在 `dist/`。

```sh
npm run validate:content
npm run typecheck
npm run build
npm run preview
```

## 更新内容

| 目录 | 内容 |
| --- | --- |
| `content/records/YYYY-MM-DD.json` | 按北京时间归档的日报 |
| `content/models/<id>.json` | 用稳定编号定位的模型发布、版本、权重或系统卡事件 |
| `content/reports/<id>.json` | 方向研究和月报 |
| `content/benchmarks/snapshot.json` | 带版本、来源和实际测评配置的评测快照 |
| `content/benchmarks/notes.json` | 有原始来源的跨评测解读 |

在现有 JSON 格式上新增条目或修订对应文件，然后提交分支和 PR。已有日期、型号和文章 ID 继续复用。第一次接手可先读 [贡献说明](CONTRIBUTING.md) 与 [AGENTS.md](AGENTS.md)。从其他来源供稿也用相同的内容格式。

### 从原站导入

具备原 Sites 服务访问权限的维护者可在本地运行 `node scripts/import-sites.mjs`。程序从隐藏标准输入读取一行 JSON，字段为 `origin` 和 `token`。服务凭证由 Sites 现场获取，留在执行内存。程序会导入新目录条目，保留 GitHub 中同编号的内容。需要审核两份评测快照的更新时可加 `--replace-benchmarks`，再查看差异和出处。登录状态、浏览器收藏和阅读记录都不随公开资料迁移。

## 免费托管

公开站使用 GitHub Pages，从 `gh-pages` 的根目录发布静态产物。免费访问地址为 [AI 观察室](https://johnulinkng.github.io/-ai-update-/)。生产源码在 `main`，开发和预览在 `dev` 或主题分支。默认的 GitHub Pages 发布流程在静态产物推送后上线。

有推送权限的维护者完成审核后，切到与远端一致、无工作区修改的 `main`，执行以下命令。请先安装依赖并配置 Git 的 GitHub 登录及提交身份。

```sh
npm ci
npm run publish:pages
```

发布命令会校验内容、检查类型、构建并推送生成的静态文件，`source-commit.txt` 记录对应的源码版本。首次启用或迁移仓库时，管理员可在 **Settings → Pages → Build and deployment → Source** 选择 **Deploy from a branch**，然后选择 **gh-pages / (root)**。[GitHub 发布来源说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

| 托管 | 免费平台地址 | 从此仓库部署 |
| --- | --- | --- |
| GitHub Pages | `johnulinkng.github.io/-ai-update-/` | 公开仓库在 GitHub Free 可用，构建产物从发布分支上线。[GitHub Pages 限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) |
| Cloudflare Pages | 候选 `ai-observatory-hans.pages.dev` | 在 Cloudflare 连接仓库，设生产分支为 `main`，构建用 `npm run validate:content && npm run typecheck && npm run build`，产物目录用 `dist`，Node 用 22。实际地址取决于可用项目名。[Git 集成](https://developers.cloudflare.com/pages/get-started/git-integration/) · [免费额度](https://developers.cloudflare.com/pages/platform/limits/) |
| Vercel Hobby | 候选 `ai-observatory-hans.vercel.app` | 个人非商业项目可导入仓库，框架选 Vite，构建用 `npm run validate:content && npm run typecheck && npm run build`，产物目录用 `dist`，Node 用 22。实际地址取决于可用项目名。[Hobby 条款](https://vercel.com/docs/plans/hobby) · [域名配置](https://vercel.com/docs/domains/working-with-domains/add-a-domain) |

这些平台提供免费子域名。自己控制的独立域名可以以后接入；通常需要自行注册和续费。

## 第三方来源与署名

- **SWE-bench Verified** 来自 SWE-bench 团队的榜单。本站从原始榜单抽取 Verified 子集，转换成可按模型、Agent 配置和日期检索的快照，保留原分数和来源。榜单仓库使用 CC BY-NC 4.0，快照仅限非商业使用。[原始榜单及开发团队](https://www.swebench.com/) · [原始 JSON](https://github.com/SWE-bench/swe-bench.github.io/blob/master/data/leaderboards.json) · [仓库许可](https://github.com/SWE-bench/swe-bench.github.io/blob/master/LICENSE)
- **LiveBench 2.0** 使用官方公开数据和同版分类权重，评测快照保留对应版本和源地址。继续分发时遵循原始数据来源的许可。[LiveBench 官方站](https://livebench.ai/)
- **像素书房** 的 DeskSprite 来自 welltilln，MIT 许可。本站适配了交互操作并保留版权与许可证，许可证随组件和页面构建产物一起分发。[DeskSprite 源项目](https://github.com/welltilln/desksprite/tree/43c7437672ea589a0f184284f0900299be004e67) · [MIT 许可副本](components/reading-pet/LICENSE.txt)
