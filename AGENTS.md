# 项目协作说明

公开站启用 [GitHub Actions 日报与月报](automation/actions.md)。接手时先查看线上运行状态和最新 main，无需再为公开站注册本地调度。以下本地任务适用于人工补充和原站维护。

## 换电脑或让其他 AI 接手

先读 [更新与迁移手册](automation/README.md)。安装 Node.js 22.18+ 或 24，运行 `npm ci`，再用 `npm run plan:daily` 或 `npm run plan:monthly` 查看当前任务。提示词、信息源与定时规则在 [automation](automation/)。默认支持只用 GitHub 更新公开站。

这是 Vite 静态站。用 Node.js 22 和 `npm ci` 安装，`npm run dev` 启动本地测试，`npm run validate:content` 校验内容，`npm run typecheck` 检查类型，`npm run build` 输出 `dist/`。

- 除非用户指定，部署类任务优先用 `dev` 测试。先检查 `.github/workflows/` 及已有托管流水线。生产站通过审核后的 `main` 构建，用 `npm run publish:pages` 推送静态产物到 `gh-pages`。
- 日报编辑 `content/records/`，日期用 Asia/Shanghai。模型和研究分别编辑 `content/models/` 与 `content/reports/`，复用已有事件 ID。评测来源与说明位于 `content/benchmarks/`。
- 保留发布日期、公开状态和来源。打开原文后总结方法、结果和限制，注明厂商测试、作者实验、研究预览或观点。改动同日记录时先读已有内容，再合并并去重。
- 站点的链接与资源路径要兼容 GitHub Pages 项目子目录。内容入口可用 `/?date=YYYY-MM-DD` 和 `/?view=models&model=<id>`，代码内部构造链接应保留站点的部署路径。
- 遵循 [贡献说明](CONTRIBUTING.md) 的数据、许可和凭证边界。
