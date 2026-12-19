# Frontend Studio

[中文](README.md) · [Interactive gallery](https://bilbilmyc.github.io/frontend-studio/?lang=en) · [Download offline gallery](https://github.com/bilbilmyc/frontend-studio/releases/download/v1.3.0/studio.html)

A Codex and Claude Code skill for turning user workflows into interfaces. Start with the main action, choose one of ten page types independently of six visual presets, and keep project decisions in DESIGN.md. The skill uses the user's language. The reference guides are in Chinese. The gallery supports English and Chinese, light and dark appearances, and smaller viewports.

## Install and update

Use Node.js 20+ and npm with access to GitHub. Run the interactive installer in your terminal.

```sh
npx frontend-studio install
```

Select the client (Codex, Claude Code or both), scope (user or current project), and invocation (automatic or manual). The defaults are Codex, user scope and automatic matching. Check the paths before confirming. Enter `q` to cancel. `init` opens the same wizard. If an older cached launcher does not recognize install, run `npx frontend-studio@latest install`.

The installer, updater, rollback and removal commands leave AGENTS.md, AGENTS.override.md, CLAUDE.md and other skills alone. Earlier global rules stay in place. Automatic matching lets the client choose this skill without giving it priority. In manual mode, invoke `$frontend-studio` in Codex or `/frontend-studio` in Claude Code. Independent user instructions can still affect selection.

User copies go under `~/.agents/skills` or `~/.claude/skills`. Project copies use `.agents/skills` or `.claude/skills` at the nearest Git root, falling back to the current directory. The personal history and backups stay under `~/.frontend-studio`. A project-only install leaves personal preferences untouched.

```sh
npx frontend-studio update
```

Updates preserve each managed client's invocation mode. A managed project takes precedence in its directory. Use `--scope=user` or `--scope=project` to choose explicitly. `doctor` verifies the installation, `config` edits the skill's own mode or personal preferences, `restore` reverses the last managed install or update, and `uninstall` prompts for the scope and client. The old `--configure-only` option has been removed.

For unattended use specify `--agent=codex|claude-code|both`, `--scope=user|project`, `--mode=auto|manual` and `--yes`. Use `--dry-run` to preview. For example

```sh
npx frontend-studio install --agent=both --scope=project --mode=manual --yes
```

The [npm launcher](https://www.npmjs.com/package/frontend-studio) checks the latest stable GitHub release on each invocation and verifies its SHA-256 digest. Keep using the skills CLI for copies it manages.

<details>
<summary>Pin the installer to version 1.3.0</summary>

```sh
npx --yes --allow-remote=root --package=https://github.com/bilbilmyc/frontend-studio/releases/download/v1.3.0/frontend-studio-1.3.0.tgz frontend-studio install
```

Older npm versions that do not recognize `--allow-remote=root` can omit it.

</details>

## Skill files only

Use Git and the following commands if you prefer the skills CLI. This channel follows the default branch and leaves global settings alone. Use one updater per directory.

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
