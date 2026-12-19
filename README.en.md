# Frontend Studio

[中文](README.md) · [Interactive gallery](https://bilbilmyc.github.io/frontend-studio/?lang=en) · [Download offline gallery](https://github.com/bilbilmyc/frontend-studio/releases/download/v1.2.0/studio.html)

A Codex and Claude Code skill for turning user workflows into interfaces. Start with the main action, choose one of ten page types independently of six visual presets, and keep project decisions in DESIGN.md. The skill uses the user's language. The reference guides are in Chinese. The gallery supports English and Chinese, light and dark appearances, and smaller viewports.

## Install and update

Use Node.js 20+ with npm and access to GitHub. On a new machine run

```sh
npx frontend-studio init
```

To update a managed installation, including one from a previous GitHub installer, run

```sh
npx frontend-studio update
```

The [npm launcher](https://www.npmjs.com/package/frontend-studio) checks the latest stable GitHub release on each invocation and verifies the package digest before running the installer. A cached launcher also checks for a new release. No background service is installed. Use `--dry-run` to preview changes. Keep using the skills CLI for copies managed by that tool.

By default it installs both copies, under `~/.agents/skills` for Codex and `~/.claude/skills` for Claude Code. Use `--agent=codex` or `--agent=claude-code` for one client. The Codex setup merges a default routing block into the active user AGENTS.md or nonempty AGENTS.override.md and disables implicit use of frontend-design and frontend-ui-engineering when present under shared skills. It preserves unrelated instructions. Claude Code uses skill discovery. Start a new chat and ask for a website without naming a skill.

Replace the final `init` with `doctor` to inspect the installation. For upgrades keep the same agent choice. `restore` rolls back the last managed transaction. `uninstall` reverses all managed transactions, including restoring any prior version. Backups and preferences stay under `~/.frontend-studio`. Check any conflicts before proceeding. Copy just `preferences.json` across devices. There is no automatic preference sync.

<details>
<summary>Pin the installer to version 1.2.0</summary>

```sh
npx --yes --allow-remote=root --package=https://github.com/bilbilmyc/frontend-studio/releases/download/v1.2.0/frontend-studio-1.2.0.tgz frontend-studio init
```

Older npm versions that do not recognize `--allow-remote=root` can omit it.

</details>

## Skill files only

Use Git and the following commands if you prefer the skills CLI. This channel follows the default branch and leaves global settings alone. Use one updater per directory. The optional `init --configure-only --agent=codex` command adds routing for a preinstalled skill.

```sh
npx --yes skills@1.11.0 add bilbilmyc/frontend-studio --skill frontend-studio -g -a codex -a claude-code --copy -y
npx --yes skills@1.11.0 update frontend-studio -g -y
```

## Project defaults in 1.2

New standalone web apps default to **pnpm, React, strict TypeScript, Vite and native CSS variables**. Single-file HTML tools can stay dependency-free. New pages and workspace members inherit the existing stack, package manager, version and lockfile. Set `packageManager` to `pnpm`, `npm`, `yarn` or `bun` in `~/.frontend-studio/preferences.json` to change the default for new projects. Existing preference files stay intact. The installer uses npx independently of that choice.

Replace the final `init` in the install command with `inspect .` for an existing directory or `inspect ./my-app --new` for a confirmed new project. This read-only check returns JSON. Exit code 2 signals ambiguity, such as conflicting lockfiles. Review CI and project documentation before running any tool. See the [engineering guide](skills/frontend-studio/references/engineering.md).

## Explore

Try [components](https://bilbilmyc.github.io/frontend-studio/?scene=components&lang=en), [recovery](https://bilbilmyc.github.io/frontend-studio/?scene=states&lang=en), [data](https://bilbilmyc.github.io/frontend-studio/?scene=data&lang=en), [icons and motion](https://bilbilmyc.github.io/frontend-studio/?scene=icons&lang=en) and [a layout comparison](https://bilbilmyc.github.io/frontend-studio/?scene=compare&lang=en). Gallery data and uploads are simulated. The install includes 29 reference images. The single-file gallery is a separate download.

## Development

This repository keeps npm. The new-project integration test requires pnpm on PATH (12.6.0 in CI). Run `npm run test:project` after installing the dependencies below. It uses a temporary directory and covers a clean install, a deliberate strict TypeScript error, linting, production build and keyboard interaction.

Run `npm ci`, `python -m pip install -r tests/requirements.txt` and `python -m playwright install chromium`. Then run `npm run bundle`, `npm test`, `npm run test:npx` and `npm run test:ui`. The tests use temporary profiles for installs and updates. After publishing, `npm run test:npx -- --public` verifies the release and public repository.

[MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md). Product names identify visual references. All trademarks belong to their respective owners.
