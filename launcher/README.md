# Frontend Studio

[交互图库 / Gallery](https://bilbilmyc.github.io/frontend-studio/) · [中文文档](https://github.com/bilbilmyc/frontend-studio#readme) · [English](https://github.com/bilbilmyc/frontend-studio/blob/main/README.en.md) · [Releases](https://github.com/bilbilmyc/frontend-studio/releases/latest)

给 Codex 和 Claude Code 的前端设计技能。通过真实任务选择产品布局、视觉预设和工程技术栈。内含六套风格、十种产品形态、设计手册、参考图与检查脚本。

## 安装与更新

需要 Node.js 20+、npm 和可访问 GitHub 的网络。初次安装执行

```sh
npx frontend-studio init
```

已通过配套安装器安装过的电脑，升级执行

```sh
npx frontend-studio update
```

每次调用都会查询 [GitHub 最新稳定版](https://github.com/bilbilmyc/frontend-studio/releases/latest)，验证发行包的 SHA-256，再运行对应安装器。npm 包的版本表示启动器自身。升级不需要修改命令中的版本号，也不会定时在后台运行。

默认安装到 Codex 和 Claude Code，保留个人偏好，为 Codex 配置前端默认规则并备份变更。只装一个客户端时，在 init、update 和 doctor 后使用相同的 `--agent=codex` 或 `--agent=claude-code`。安装及更新前加 `--dry-run` 可预览变更。使用 skills CLI 管理技能文件的设备请沿用原更新渠道。

```sh
npx frontend-studio init --dry-run
npx frontend-studio doctor
npx frontend-studio inspect .
npx frontend-studio restore
```

## English

Install with `npx frontend-studio init` and upgrade with `npx frontend-studio update`. This lightweight launcher fetches the latest stable GitHub release on each invocation, verifies the release asset digest, and runs its installer. Requires Node.js 20+, npm and access to GitHub. No background updates.

By default both Codex and Claude Code get a copy. The installer merges default Codex frontend instructions and backs up managed changes. Use `--dry-run` to preview changes. `doctor` checks the installation. `restore` reverses the most recent managed change. See the [full instructions](https://github.com/bilbilmyc/frontend-studio/blob/main/README.en.md) for pinned versions and details.

MIT © bilbilmyc
