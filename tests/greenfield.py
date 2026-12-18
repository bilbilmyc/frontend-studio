"""Build a real project with the documented default stack in a temporary directory."""
import argparse
import functools
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright, expect

repo = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--skill', type=Path, default=repo/'skills'/'frontend-studio')
skill = parser.parse_args().skill.resolve()
inspector = skill/'scripts'/'inspect_project.mjs'
pnpm = shutil.which('pnpm.cmd' if os.name == 'nt' else 'pnpm') or shutil.which('pnpm')
if not pnpm:
    raise SystemExit('pnpm is required for this integration test')
locks = {'package-lock.json', 'npm-shrinkwrap.json', 'bun.lock', 'bun.lockb', 'pnpm-lock.yaml', 'yarn.lock'}


def run(cwd, *cmd, should_pass=True):
    proc = subprocess.run(list(map(str, cmd)), cwd=cwd, env=env, capture_output=True,
                          encoding='utf-8', errors='replace', timeout=175)
    log = proc.stdout + proc.stderr
    if (proc.returncode == 0) != should_pass:
        raise RuntimeError(f'{cmd[0]} {cmd[1]} failed expectation\n{log[-1800:]}')
    return proc.stdout.strip() if should_pass else log


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_browser(dist):
    handler = functools.partial(QuietHandler, directory=str(dist))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as httpd:
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch()
                page = browser.new_page(viewport={'width': 390, 'height': 844})
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.goto(f'http://127.0.0.1:{httpd.server_port}/', wait_until='networkidle')
                button = page.get_by_role('button', name='Add file')
                expect(button).to_be_visible()
                expect(button).to_have_css('min-height', '36px')
                button.press('Enter')
                expect(page.locator('output')).to_have_text('1')
                assert not errors, errors
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                browser.close()
        finally:
            httpd.shutdown()


with tempfile.TemporaryDirectory(prefix='studio-greenfield-') as folder:
    base = Path(folder).resolve()
    env = dict(os.environ, CI='true', FRONTEND_STUDIO_HOME=str(base/'profile'), NO_COLOR='1')
    app = base/'sample-web'
    selection = json.loads(run(base, 'node', inspector, app, '--new'))
    assert (selection['status'], selection['manager']) == ('new', 'pnpm')
    assert not app.exists()
    version = run(base, pnpm, '--version').splitlines()[-1]
    assert re.fullmatch(r'\d+\.\d+\.\d+', version), version
    print('Creating React + TypeScript + Vite project with pnpm', version, flush=True)
    run(base, pnpm, 'create', 'vite@9.4.1', app.name, '--template', 'react-ts', '--no-interactive')
    manifest = app/'package.json'
    pkg = json.loads(manifest.read_text(encoding='utf8'))
    assert 'react' in pkg['dependencies']
    assert {'typescript', 'vite'} <= pkg['devDependencies'].keys()
    pkg['packageManager'] = 'pnpm@'+version
    manifest.write_text(json.dumps(pkg, indent=2)+'\n', encoding='utf8')
    for config in ('tsconfig.app.json', 'tsconfig.node.json'):
        file = app/config
        doc = file.read_text(encoding='utf8')
        if '"strict"' not in doc:
            doc = doc.replace('"compilerOptions": {', '"compilerOptions": {\n    "strict": true,')
            file.write_text(doc, encoding='utf8')
    run(app, pnpm, 'install', '--no-frozen-lockfile')
    assert locks.intersection(p.name for p in app.iterdir()) == {'pnpm-lock.yaml'}
    lock = (app/'pnpm-lock.yaml').read_bytes()
    run(base, sys.executable, '-B', skill/'scripts'/'export_style.py', '--preset', 'linear',
        '--out', app/'src'/'styles'/'studio.css')
    (app/'src'/'index.css').write_text('body { margin: 0 }\n', encoding='utf8')
    (app/'src'/'App.tsx').write_text("""
import { useState } from 'react'
import './styles/studio.css'
export default function App() {
  const [files, update] = useState<number>(0)
  return <main className="fs-app">
    <button className="fs-button" data-kind="primary" onClick={() => update(n => n+1)}>Add file</button>
    <output>{files}</output>
  </main>
}
""", encoding='utf8')
    # Reproduce the build from just the source and lockfile. Detect implicit any in a real type check.
    clean = base/'clone'
    shutil.copytree(app, clean, ignore=shutil.ignore_patterns('node_modules', 'dist', '.git'))
    run(clean, pnpm, 'install', '--frozen-lockfile')
    fault = clean/'src'/'negative.ts'
    fault.write_text('export function echo(value) { return value }\n', encoding='utf8')
    failure = run(clean, pnpm, 'run', 'build', should_pass=False)
    assert 'TS7006' in failure, failure[-800:]
    fault.unlink()
    run(clean, pnpm, 'run', 'lint')
    run(clean, pnpm, 'run', 'build')
    assert (clean/'pnpm-lock.yaml').read_bytes() == lock
    assert locks.intersection(p.name for p in clean.iterdir()) == {'pnpm-lock.yaml'}
    check_browser(clean/'dist')
    for dest in [app, clean/'src']:
        selection = json.loads(run(base, 'node', inspector, dest))
        assert (selection['status'],selection['manager']) == ('existing','pnpm')
    print('PASS: scaffold, pinned pnpm, clean frozen install, strict TS rejection, lint, build, exported CSS, keyboard action and existing-project detection')
