# Frontend Studio

[English](README.en.md) · [在线图库](https://bilbilmyc.github.io/frontend-studio/) · [离线图库](https://github.com/bilbilmyc/frontend-studio/releases/download/v1.2.0/studio.html) · [更新日志](CHANGELOG.md)

给 Codex 和 Claude Code 的前端设计技能。先问清人在页面上要完成什么，再选产品形态和视觉预设。项目用 DESIGN.md 记录已确认的选择，后续会话沿用。修一个按钮时只处理相关范围。

[![六套图片压缩工具参考](skills/frontend-studio/assets/screenshots/overview.jpg)](https://bilbilmyc.github.io/frontend-studio/?scene=tool)

## 安装和更新

需要 Node.js 20+ 和 npm，能访问 npm 与 GitHub。新电脑运行一次即可。

```sh
npx frontend-studio init
```

已经用配套安装器或旧版 GitHub Release 命令装过的设备，直接更新。

```sh
npx frontend-studio update
```

[npm 启动器](https://www.npmjs.com/package/frontend-studio)每次运行都会查询 [GitHub 最新正式版](https://github.com/bilbilmyc/frontend-studio/releases/latest)，验证下载包的 SHA-256，再执行对应的安装器。即使 npx 使用缓存的启动器，也会重新查询技能版本。没有定时任务。首次出现 npx 安装提示时，请核对包名。使用 skills CLI 管理文件的设备请继续使用下方的 skills 更新命令。

默认同时安装到 Codex 和 Claude Code。只装一个就追加 `--agent=codex` 或 `--agent=claude-code`，后续更新和诊断保持同一选择。安装完成后开一个新会话，输入「我想做个处理图片的网站」，观察它是否先问输入、操作和期望的结果。也可以直接写 `$frontend-studio`。

| 操作 | 把命令末尾的 init 换为 |
|---|---|
| 检查文件一致性、默认规则、个人偏好和可选的 Python 浏览器环境 | `doctor` |
| 只读判断当前目录的包管理器 | `inspect .`。已确认的独立新目录用 `inspect ./my-app --new` |
| 预览变更 | `init --dry-run` 或 `update --dry-run` |
| 退回上一次安装器操作之前 | `restore` |
| 撤销安装器管理过的全部变更 | `uninstall`。曾手动安装旧版的机器会恢复旧版 |
| 对已有技能仅补 Codex 默认配置 | `init --configure-only --agent=codex` |

- Codex 安装到 `~/.agents/skills/frontend-studio`，Claude Code 安装到 `~/.claude/skills/frontend-studio`。支持 CODEX_HOME 与 CLAUDE_CONFIG_DIR。测试可设置 FRONTEND_STUDIO_HOME 将整个配置隔离到另一目录。
- 选中 Codex 时，安装器保留原有说明，在用户 AGENTS.md 中合并[默认规则](skills/frontend-studio/assets/templates/codex-defaults.md)。存在非空 AGENTS.override.md 时改用该文件。仅当共享目录已安装 frontend-design 或 frontend-ui-engineering 时，才把它们的 Codex 隐式调用设置为关闭。Claude Code 依靠技能描述匹配，安装器不改 CLAUDE.md。
- 初次安装会备份同名且可识别的旧版。备份和事务记录在 `~/.frontend-studio/`，只保存在本机。遇到链接、无法识别的目录、受管文件后续变更或备份损坏时会拒绝可能覆盖数据的操作。先查看错误和备份。restore 与 uninstall 按整次操作执行，支持 `--dry-run`，保留偏好与备份。
- 个人设置在 `~/.frontend-studio/preferences.json`。可在几台设备之间自行复制这一文件。见[字段说明](skills/frontend-studio/references/preferences.md)。更新不覆盖偏好，不联网同步个人配置。项目已确认的规则优先。

<details>
<summary>需要固定到 1.2.0 时使用 GitHub Release 包</summary>

```sh
npx --yes --allow-remote=root --package=https://github.com/bilbilmyc/frontend-studio/releases/download/v1.2.0/frontend-studio-1.2.0.tgz frontend-studio init
```

此命令直接使用指定发行包，适合复现特定版本。npm 12 的 `--allow-remote=root` 参数只用于本次远程包安装。旧版 npm 不支持时可以省略。安装器会拒绝直接降级。

</details>

## 只安装技能文件

适合已有全局规则、希望自己使用 skills 管理版本的环境。需 Git。与上面的安装器选择一条更新路径，避免两边同时管理同一目录。

```sh
npx --yes skills@1.11.0 add bilbilmyc/frontend-studio --skill frontend-studio -g -a codex -a claude-code --copy -y
npx --yes skills@1.11.0 update frontend-studio -g -y
```

该命令跟随仓库默认分支。它不写 Codex 的全局规则，也不调整其他技能。可以额外用上面的 `init --configure-only --agent=codex` 补上规则，之后继续用 skills 升级技能文件。需要固定版本时优先使用对应版本的 Release 包。

## 工程默认值

常规全新 Web 应用采用 **pnpm、React、TypeScript 严格模式、Vite 和原生 CSS 变量**。独立 HTML 小工具不需要安装依赖，内容站按部署和收录要求选择静态输出或服务端渲染。已有应用沿用原有框架和包管理器，给已有工程加页面也遵循这一规则。

| 目标 | 选择 |
|---|---|
| 全新独立应用 | 先按用户本次选择，再看个人偏好，缺省 pnpm |
| 工作区中的新成员 | 沿用实际工作区声明、版本和锁文件 |
| 已有工程 | 读取 `packageManager`、工作区、锁文件与 CI，识别 npm、pnpm、Yarn、Bun |
| 多份锁文件、声明冲突或缺少依据 | 先复核项目文档和实际构建命令，不自动切换或删除文件 |

可在 `~/.frontend-studio/preferences.json` 中增加 `"packageManager": "pnpm"`，也支持 `npm`、`yarn`、`bun`。升级旧版不改你的文件，缺少该字段时使用 pnpm。npx 只负责安装本技能。技能不会在安装时替其他项目装依赖或更换工具。

在本仓库运行 `node cli/studio.mjs inspect .` 可以看到 npm 和本仓库的 package-lock.json。运行 `node cli/studio.mjs inspect ./my-app --new` 可以查看新工程的选择，两条命令均不会创建文件。详见[工程初始化规范](skills/frontend-studio/references/engineering.md)。

## 选布局、试风格

- [企业官网](https://bilbilmyc.github.io/frontend-studio/?scene=company) · [产品介绍页](https://bilbilmyc.github.io/frontend-studio/?scene=landing) · [用户端产品](https://bilbilmyc.github.io/frontend-studio/?scene=product) · [单次小工具](https://bilbilmyc.github.io/frontend-studio/?scene=tool) · [创作工作台](https://bilbilmyc.github.io/frontend-studio/?scene=creative)
- [批处理工作台](https://bilbilmyc.github.io/frontend-studio/?scene=batch) · [资源浏览](https://bilbilmyc.github.io/frontend-studio/?scene=library) · [文档内容](https://bilbilmyc.github.io/frontend-studio/?scene=document) · [管理后台](https://bilbilmyc.github.io/frontend-studio/?scene=admin) · [监控看板](https://bilbilmyc.github.io/frontend-studio/?scene=monitor)

每种布局都能切换 Apple、Linear、Notion、Vercel、Material、专业桌面六套预设。可对照中英文、明暗外观与不同屏宽，复制选择到下一次对话。名称仅表示视觉方向。图库使用模拟数据，上传示例只读取文件名。下载 studio.html 可离线打开。技能自带 29 张参考图。

| 设计手册 | 可试的内容 |
|---|---|
| [交互组件](https://bilbilmyc.github.io/frontend-studio/?scene=components) | 密码校验、多选标签、排序分页、跨页移除、抽屉、提示 |
| [状态与恢复](https://bilbilmyc.github.io/frontend-studio/?scene=states) | 11 种状态、拖入、取消、断线与失败重试 |
| [指标与图表](https://bilbilmyc.github.io/frontend-studio/?scene=data) | 容量、时间窗、图表取值和零值、无数据、失败的区别 |
| [图标与动效](https://bilbilmyc.github.io/frontend-studio/?scene=icons) | 统一尺寸、表情边界、操作反馈和减少动态效果 |
| [设计正反例](https://bilbilmyc.github.io/frontend-studio/?scene=compare) | 同一任务在两种布局下的操作顺序 |

## 使用举例

> 我每天处理一百张图片，只关心上传失败和相册剩余空间。中文深色，电脑用，其余你定，先给方案。

一个合理的回答会把上传队列放在主区域，用一行显示相册和可用空间。成功项收起，失败项保留文件名、原因和重试入口。验收时模拟 3 张失败，确认已收到的 97 张不会重传。只要方案时不创建文件。

开发时可导出一套 CSS 并执行[界面检查](skills/frontend-studio/references/verification.md)。这些脚本需要 Python 3.10+，页面截图还需 Python Playwright 和 Chromium。脚本提供可复核的证据，仍需实际看截图和走一遍核心操作。

## 本地开发与测试

本仓库用 npm 管理依赖。新项目集成测试另需 PATH 中可用的 pnpm，CI 使用 12.6.0。运行测试前可在仓库外执行 `pnpm --version` 确认已就绪。

```sh
npm ci
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
npm run bundle
npm test
npm run test:npx
npm run test:project
npm run test:ui
```

`npm run bundle` 校验版本、图标、预设和引用，生成 dist/site、单文件图库、安装包及 SHA256SUMS.txt。npx 测试使用临时主目录、模拟旧版和本地 Git 提交，验证两种安装路径。浏览器检查 720 个画面组合及 120 个导出布局组合。发布后用 `npm run test:npx -- --public` 检查线上来源。

新项目集成测试在临时目录调用 pnpm 创建真实 React 项目，验证锁文件重装、类型错误拦截、lint、生产构建和浏览器交互。主分支通过 GitHub Actions 测试后部署 Pages。维护者可手动运行工作流并选中 draft 生成待核对的 Release 草稿。

`launcher/` 是独立发布的轻量入口。技能新版本只需发布带对应 tgz 资产的 GitHub 正式版，无需为每次技能更新重新发布 npm 包。入口代码变化时单独递增其 npm 版本。`npm run test:shortcuts -- --public` 在隔离目录从公开 npm 和 GitHub 验证安装、更新和诊断。请在最新 Release 与当前技能版本一致时运行。

项目采用 [MIT](LICENSE) 许可。[第三方声明](THIRD_PARTY_NOTICES.md)列出图库依赖。商标归各自权利人所有，本项目与示例品牌无隶属关系。
