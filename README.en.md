# Frontend Studio

[中文](README.md) · [Interactive gallery](https://bilbilmyc.github.io/frontend-studio/?lang=en) · [Download offline gallery](https://github.com/bilbilmyc/frontend-studio/releases/download/v2.0.0/studio.html)

A Codex and Claude Code skill for turning user workflows into interfaces. Start with the main action, choose one of twenty product layouts independently of sixteen visual presets, and keep project decisions in DESIGN.md. The skill uses the user's language. The reference guides are in Chinese. The gallery supports English and Chinese, light and dark appearances, and smaller viewports.

## Install and update

Use Node.js 20+ and npm with access to GitHub. Run the interactive installer in your terminal.

```sh
npx frontend-studio install
```

On the first run, confirm the npx prompt with `y`. The launcher shows five stages covering the environment, release lookup, transfer or cache reuse, SHA-256 verification and unpacking, and the wizard. If an older cached launcher only prints `latest stable`, run `npx frontend-studio@latest install`.

Select the client (Codex, Claude Code or both), scope (user or current project), and invocation (automatic or manual). The defaults are Codex, user scope and automatic matching. Check the paths before confirming. Enter `q` to cancel. `init` opens the same wizard.

Downloads show bytes in MB and percentage. Temporary failures during release lookup or transfer get up to three attempts per stage. Interrupted downloads restart from zero. A retry never repeats installation. Check access to `api.github.com`, `github.com` and `release-assets.githubusercontent.com` if retries fail.

`install`, `init` and `update` cache verified archives under `~/.frontend-studio/cache/` unless previewing. Online runs compare size and SHA-256 against GitHub before reuse and replace corrupt downloads. Cancelling the wizard keeps this cache. If both the npm launcher and a verified archive are already cached, use `npx --offline frontend-studio install --offline`. The two flags keep npx and the launcher offline respectively. The launcher displays the cached version and stops if verification fails. The first install requires network access.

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

The [npm launcher](https://www.npmjs.com/package/frontend-studio) checks the latest stable GitHub release when online and verifies its SHA-256 digest. Keep using the skills CLI for copies it manages.

<details>
<summary>Pin the installer to version 2.0.0</summary>

```sh
npx --yes --allow-remote=root --package=https://github.com/bilbilmyc/frontend-studio/releases/download/v2.0.0/frontend-studio-2.0.0.tgz frontend-studio install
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

Open dist/studio.html after a local build. Online links and npx default to published versions. The [ten new styles](skills/frontend-studio/assets/screenshots/new-styles.jpg) include Stripe, Fluent, Enterprise, Editorial, Playful, Warm, Swiss, Neo-brutalism, Cinematic and Modern Chinese. Use Products for the 20 scenarios and Pages for 44 reusable patterns. Try the [AI workspace](https://bilbilmyc.github.io/frontend-studio/?scene=generate&lang=en), [store](https://bilbilmyc.github.io/frontend-studio/?scene=shop&lang=en) or [workflow editor](https://bilbilmyc.github.io/frontend-studio/?scene=flow&lang=en).

Choose Compare and click A or B to edit its style, density, effect and appearance. The panes share a language and default to the same scene. Change Match A in pane B to compare different layouts. Interactions remain independent. The active pane controls the copied instructions. There are five densities plus automatic sizing and ten optional effects. The compact view stacks the panes. The downloadable gallery works offline. Demo transactions, sign-ins, AI replies and image generation run as local simulations. The player synthesizes audio on demand.

Try [components](https://bilbilmyc.github.io/frontend-studio/?scene=components&lang=en), [recovery](https://bilbilmyc.github.io/frontend-studio/?scene=states&lang=en), [data](https://bilbilmyc.github.io/frontend-studio/?scene=data&lang=en), [icons and motion](https://bilbilmyc.github.io/frontend-studio/?scene=icons&lang=en) and [a layout comparison](https://bilbilmyc.github.io/frontend-studio/?scene=compare&lang=en). Gallery data and uploads are simulated. The install includes 60 reference images. The single-file gallery is a separate download.

## Automatic releases

Run `npm run bump -- patch` on the release branch, review the changes and merge them into `main`. Use `minor`, `major` or a higher stable x.y.z as needed. `npm run bump -- sync` propagates a manual root package version change. Commit the generated files together. An optional matching entry in CHANGELOG.md supplies release notes.

After tests, a new stable version triggers a verified GitHub draft, trusted npm publish for the launcher, promotion to GitHub Latest, Pages deployment and public download and npx checks. Ordinary pushes and pull requests cannot republish the current version. The npm publisher is restricted to `verify.yml` and the main-only `npm-production` environment. No long-lived npm token is needed. The systems update in sequence.

To recover from a transient failure, rerun failed jobs on the original commit. The workflow checks published content before resuming. Manual `rehearse` simulates a patch version and verifies OIDC with npm dry-run. Manual `resume` retries the committed version on main.

## Development

This repository keeps npm. The new-project integration test requires pnpm on PATH (12.6.0 in CI). Run `npm run test:project` after installing the dependencies below. It uses a temporary directory and covers a clean install, a deliberate strict TypeScript error, linting, production build and keyboard interaction.

Run `npm ci`, `python -m pip install -r tests/requirements.txt` and `python -m playwright install chromium`. Then run `npm run bundle`, `npm test`, `npm run test:npx` and `npm run test:ui`. The tests use temporary profiles for installs and updates. After publishing, `npm run test:npx -- --public` verifies the release and public repository.

[MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md). Product names identify visual references. All trademarks belong to their respective owners.
