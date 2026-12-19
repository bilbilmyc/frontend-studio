# Frontend Studio

[English](README.en.md) · [在线图库](https://bilbilmyc.github.io/frontend-studio/) · [离线图库](https://github.com/bilbilmyc/frontend-studio/releases/download/v2.0.0/studio.html) · [更新日志](CHANGELOG.md)

给 Codex 和 Claude Code 的前端设计技能。先问清人在页面上要完成什么，再选产品形态和视觉预设。项目用 DESIGN.md 记录已确认的选择，后续会话沿用。修一个按钮时只处理相关范围。

[![六套图片压缩工具参考](skills/frontend-studio/assets/screenshots/overview.jpg)](https://bilbilmyc.github.io/frontend-studio/?scene=tool)

本地开发版可在构建后直接打开 dist/studio.html。在线图库、npx 默认版本和下列发行下载地址以对应版本发布完成为准。

## 安装和更新

需要 Node.js 20+、npm 和能访问 GitHub 的网络。打开终端，运行

```sh
npx frontend-studio install
```

第一次运行时，npx 可能询问 `Ok to proceed? (y)`，输入 `y` 回车即可下载启动器。随后会显示运行环境、版本检查、下载或复用缓存、SHA-256 校验与解包、启动向导这五步。若只看到旧版的 `latest stable` 提示，下次可用 `npx frontend-studio@latest install` 刷新启动器。

在向导里按序号选择，回车接受当前默认项。最后会列出实际路径和调用方式，确认后才安装。输入 `q` 可取消。`init` 保留为同一向导的兼容入口。

| 选择 | 可选项 | 默认 |
|---|---|---|
| 安装目标 | Codex、Claude Code、两者 | Codex |
| 安装范围 | 当前用户、当前项目 | 当前用户 |
| 调用方式 | 按任务自动匹配、仅手动调用 | 自动匹配 |

**安装、更新、回滚和卸载均不修改任何 AGENTS.md、AGENTS.override.md、CLAUDE.md 或其他技能。** 已有的全局规则保持原状，即使来自 1.2.0 或更早的安装器也不会自动清除或补回。旧参数 `--configure-only` 已移除。

自动匹配允许客户端按任务选择技能，不保证优先触发。手动模式只更改本技能自己的声明，Codex 用 `$frontend-studio`，Claude Code 用 `/frontend-studio`。其他已有指令仍可能影响客户端行为。切换后请开新会话。

### 下载、重试和离线使用

下载时会显示已收到的 MB 数和百分比，等待较久时也会显示耗时。版本查询和安装包下载遇到超时、断流、临时限流或服务端故障时，每步最多尝试 3 次。断流后从头下载，只在校验通过后启动安装器。网络重试不会重复执行安装。若报错，请根据提示检查 `api.github.com`、`github.com` 或 `release-assets.githubusercontent.com` 的访问情况。

`install`、`init` 和 `update` 会把校验过的发行包存到 `~/.frontend-studio/cache/`，预览时不写入。在线运行会重新查询正式版，对照 GitHub 提供的大小和 SHA-256 复核文件，匹配时直接复用，损坏时重新下载。取消向导会保留下载缓存，技能与配置不变。

本机已缓存 npm 启动器和发行包时，断网也可运行

```sh
npx --offline frontend-studio install --offline
```

第一个 `--offline` 让 npx 使用 npm 缓存，第二个让启动器使用上次校验的发行包。离线时无法确认最新版，缓存缺失或校验失败会停止。首次安装仍需联网。

### 安装位置

| 客户端 | 当前用户 | 当前项目 |
|---|---|---|
| Codex | `~/.agents/skills/frontend-studio` | `.agents/skills/frontend-studio` |
| Claude Code | `~/.claude/skills/frontend-studio` | `.claude/skills/frontend-studio` |

项目范围使用最近的 Git 仓库根目录，非 Git 目录使用当前目录。确认前请核对路径。项目目录内只安装所选技能。用户级 Claude Code 支持 CLAUDE_CONFIG_DIR。测试时可用 FRONTEND_STUDIO_HOME 隔离个人配置。仅项目安装不会创建个人偏好文件。

### 更新和管理

```sh
npx frontend-studio update
```

更新保留已安装的目标和各自的调用方式。若当前仓库有本机管理的项目安装，默认更新项目，否则更新当前用户。用 `--scope=user` 或 `--scope=project` 可以明确选择范围。只安装过一个客户端时，更新不会新增另一个。

| 命令 | 用途 |
|---|---|
| `npx frontend-studio doctor` | 核对安装内容、版本、范围和调用方式 |
| `npx frontend-studio config` | 交互修改调用方式或个人偏好 |
| `npx frontend-studio config --mode=manual --agent=codex` | 仅让选定范围的 Codex 副本改为手动 |
| `npx frontend-studio config --set=packageManager=pnpm` | 修改个人新项目偏好 |
| `npx frontend-studio inspect .` | 只读检查工程包管理器 |
| `npx frontend-studio update --dry-run` | 预览将要更新的目标 |
| `npx frontend-studio restore` | 回退所选范围内最近一次安装、版本更新或调用方式调整 |
| `npx frontend-studio uninstall` | 选择范围与客户端并确认撤销。若原先存在手装旧版，会恢复原副本 |

要跳过交互，用明确参数和 `--yes`。示例为当前项目的两个客户端安装手动模式。

```sh
npx frontend-studio install --agent=both --scope=project --mode=manual --yes
```

- `--agent=codex|claude-code|both`、`--scope=user|project`、`--mode=auto|manual`。用 `--dry-run` 代替 `--yes` 可只预览。非交互环境请显式传入选择，避免空输入取消安装。
- 安装历史和备份保存在 `~/.frontend-studio/`，项目记录按本机绝对路径隔离。个人偏好在 `~/.frontend-studio/preferences.json`，见[字段说明](skills/frontend-studio/references/preferences.md)。跨设备复制个人偏好即可。卸载保留偏好与备份。
- 如果旧版技能目录里还放了用户指令文件或嵌套技能，安装器会停止替换并保留原文件。修改过的受管副本也会受到保护。
- [npm 启动器](https://www.npmjs.com/package/frontend-studio)在线时查询 [GitHub 最新正式版](https://github.com/bilbilmyc/frontend-studio/releases/latest)，核对 SHA-256 后才运行安装器。不会在后台更新。旧版配套安装器可直接升级。用 skills CLI 管理的目录请继续使用原有渠道。

<details>
<summary>需要固定到 2.0.0 时使用 GitHub Release 包</summary>

```sh
npx --yes --allow-remote=root --package=https://github.com/bilbilmyc/frontend-studio/releases/download/v2.0.0/frontend-studio-2.0.0.tgz frontend-studio install
```

此命令直接使用指定发行包，适合复现特定版本。npm 12 的 `--allow-remote=root` 参数只用于本次远程包安装。旧版 npm 不支持时可以省略。安装器会拒绝直接降级。

</details>

## 只安装技能文件

适合已有全局规则、希望自己使用 skills 管理版本的环境。需 Git。与上面的安装器选择一条更新路径，避免两边同时管理同一目录。

```sh
npx --yes skills@1.11.0 add bilbilmyc/frontend-studio --skill frontend-studio -g -a codex -a claude-code --copy -y
npx --yes skills@1.11.0 update frontend-studio -g -y
```

该命令跟随仓库默认分支，直接复制技能文件，不提供上面的选择向导和安装历史。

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
- [AI 对话](https://bilbilmyc.github.io/frontend-studio/?scene=chat) · [AI 生成](https://bilbilmyc.github.io/frontend-studio/?scene=generate) · [SaaS 官网](https://bilbilmyc.github.io/frontend-studio/?scene=saas) · [电商商城](https://bilbilmyc.github.io/frontend-studio/?scene=shop) · [个人作品集](https://bilbilmyc.github.io/frontend-studio/?scene=portfolio)
- [社区](https://bilbilmyc.github.io/frontend-studio/?scene=feed) · [项目看板](https://bilbilmyc.github.io/frontend-studio/?scene=board) · [影音](https://bilbilmyc.github.io/frontend-studio/?scene=player) · [流程](https://bilbilmyc.github.io/frontend-studio/?scene=flow) · [游戏](https://bilbilmyc.github.io/frontend-studio/?scene=game)

在「产品」选 20 种形态，在「页面」试用[十类共 44 种页面模式](skills/frontend-studio/references/patterns.md)。在「手册」体验组件、不同状态和正反例。手机从左上方的当前示例名切换。技能附带 60 张参考图。[原有六套](skills/frontend-studio/assets/screenshots/overview.jpg)之外，新增 Stripe、Fluent、企业商务、杂志、趣味、温暖自然、瑞士国际主义、新粗野主义、电影沉浸、东方现代。

[![十套新增风格，桌面和手机参考](skills/frontend-studio/assets/screenshots/new-styles.jpg)](https://bilbilmyc.github.io/frontend-studio/?scene=landing&preset=editorial&split=1&presetB=oriental)

**对比方法**。在当前示例打开「并排对比」，点 A 或 B 上方的栏目名，分别改预设、五档密度、十种局部效果和外观。手机纵向排列。默认对照同一场景。B 栏通过「同 A 布局」可改选其他场景。两边共享语言，各自保留示例操作。点「复制设计选择」取当前栏的选择。关闭对比后回到 A。刷新无参数入口会恢复上次的预览配置，带参数的预览链接不改本机记录。

**离线使用**。打开 dist/studio.html 或发行包提供的 studio.html。示例数据留在当前页面，上传演示只读文件名或大小。对话、图像生成、支付、授权、更新等使用本地模拟。播放器点击播放后在浏览器合成音频。页面示例的输入不持久化。示例名称只表示方向。

**项目接入**。查阅[16 套视觉预设](skills/frontend-studio/references/styles.md)、[场景选择](skills/frontend-studio/references/workflows.md)、[设备与密度](skills/frontend-studio/references/devices.md)、[排版与素材](skills/frontend-studio/references/typography-media.md)、[局部效果](skills/frontend-studio/references/effects.md)和[导出方法](skills/frontend-studio/references/implementation.md)。完整导出包含当前预设的视觉细节、布局、组件、密度与可选效果。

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

`npm run bundle` 校验版本、图标、预设和引用，生成 dist/site、单文件图库、安装包及 SHA256SUMS.txt。npx 测试使用临时主目录、模拟旧版和本地 Git 提交，验证两种安装路径。浏览器检查 3,200 个图库画面组合、352 个局部页面组合、276 个触屏并排组合和 640 个导出布局组合。构建后执行 `python tools/references.py` 可重新采集 20 种产品与新增风格的参考图。发布后用 `npm run test:npx -- --public` 检查线上来源。

新项目集成测试在临时目录调用 pnpm 创建真实 React 项目，验证锁文件重装、类型错误拦截、lint、生产构建和浏览器交互。

## 维护者发版

在要发布的分支运行一次版本命令，检查变更，然后随代码一起提交并合入 `main`。

```sh
npm run bump -- patch
```

- `patch` 升补丁号，`minor` 升次版本，`major` 升主版本，也接受明确的更高版本号。只接受稳定版。若已手动修改根 package.json，运行 `npm run bump -- sync` 同步派生文件。命令不创建标签或推送代码。
- 根 package.json 是版本来源。命令同步锁文件、npm 启动器、技能声明、VERSION、所有预设和下载地址。可以在 CHANGELOG.md 补充同版本标题和变更内容，缺省使用 GitHub 对比链接。
- [发布工作流](https://github.com/bilbilmyc/frontend-studio/actions/workflows/verify.yml)对 PR 和主分支运行测试。版本未变时保留现有正式版与站点。新版本在测试通过后自动上传 GitHub 草稿，使用 npm 可信发布上传同版本的 `launcher/`，核对 npm latest 和完整性后公开 GitHub Release，再部署 Pages。最后从公开地址核验安装包、离线图库、在线页面，运行 npx 安装、更新和诊断。
- GitHub 上的技能安装包与 npm 启动器同名但内容不同。安装包位于 dist 根目录，启动器位于 dist/npm。工作流验证两份包的用途。npm 仅信任仓库里的 `verify.yml` 与限 `main` 分支的 `npm-production` 环境，不需要长期 npm 令牌。

### 失败恢复与演练

先看失败步骤，恢复网络或权限后，在原工作流点 Re-run failed jobs。也可在同一提交仍为主分支最新提交时运行 `resume`。已上传且校验匹配的附件可复用，已在 npm 发布的版本不重复上传。已有版本、标签或文件内容冲突时会停止，避免覆盖已有发布。若 npm 已写入但还未可见，先等仓库处理完成。三个平台依次生效，发布过程中有短暂的版本差。

从 Actions 选择 Run workflow 和 `rehearse` 可在临时检出目录模拟下一个补丁版，运行测试并用 npm 的 dry-run 检查 OIDC 身份。演练不写仓库、不发布包、不改线上图库。

项目采用 [MIT](LICENSE) 许可。[第三方声明](THIRD_PARTY_NOTICES.md)列出图库依赖。商标归各自权利人所有，本项目与示例品牌无隶属关系。
