# Frontend Studio

[中文说明](https://github.com/bilbilmyc/frontend-studio#readme) · [English](https://github.com/bilbilmyc/frontend-studio/blob/main/README.en.md) · [Gallery](https://bilbilmyc.github.io/frontend-studio/) · [Releases](https://github.com/bilbilmyc/frontend-studio/releases/latest)

为 Codex 和 Claude Code 安装前端设计技能。需要 Node.js 20+、npm 和 GitHub 访问能力。

## 安装

```sh
npx frontend-studio install
```

首次运行遇到 `Ok to proceed? (y)` 时输入 `y` 并回车。启动器依次显示环境、版本、下载或缓存、校验与解包、启动向导。下载显示 MB 和百分比。版本查询和下载遇到超时、断流等临时错误时各自最多尝试 3 次。旧启动器只显示 `latest stable` 时，可用 `npx frontend-studio@latest install` 刷新。

依次选择 Codex、Claude Code 或两者，当前用户或当前项目，自动匹配或仅手动调用。默认选择 Codex、当前用户、自动匹配。核对路径后确认，输入 `q` 退出。`init` 进入同一向导。

安装、更新、回滚和卸载都不会修改 AGENTS.md、CLAUDE.md 或其他技能。旧版写过的配置保留原状。自动匹配允许客户端自行选择，手动模式在 Codex 用 `$frontend-studio`，在 Claude Code 用 `/frontend-studio`。

## 更新

```sh
npx frontend-studio update
```

在线时检查 GitHub 最新正式版并验证 SHA-256。更新沿用已安装的客户端和调用方式。当前项目优先，使用 `--scope=user` 或 `--scope=project` 指定范围。安装历史与备份保存在 `~/.frontend-studio`。

已校验的发行包缓存在 `~/.frontend-studio/cache/`。再次使用时校验大小及 SHA-256，发现损坏会重新下载。若 npm 启动器和发行包都已缓存，断网时可用 `npx --offline frontend-studio install --offline`。离线模式会注明缓存版本，无法确认最新版。

```sh
npx frontend-studio doctor
npx frontend-studio config
npx frontend-studio inspect .
npx frontend-studio restore
npx frontend-studio uninstall
```

## English

Run `npx frontend-studio install` and select the client, user or project scope, and automatic or manual invocation. Use `npx frontend-studio update` to keep the same choices. The launcher shows progress, retries temporary errors and verifies cached archives against GitHub when online. With a cached launcher and archive, run `npx --offline frontend-studio install --offline`. No global instructions or other skills are changed. See the [full guide](https://github.com/bilbilmyc/frontend-studio/blob/main/README.en.md) for unattended installation and rollback.

MIT © bilbilmyc
