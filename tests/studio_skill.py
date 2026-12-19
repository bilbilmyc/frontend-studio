"""Test the portable frontend-studio package in independent, disposable projects."""
import argparse
import functools
import json
import re
import shutil
import subprocess
import sys
import tempfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

import yaml
from PIL import Image
from playwright.sync_api import sync_playwright, expect

workspace = Path(__file__).resolve().parents[1]
cli = argparse.ArgumentParser()
cli.add_argument("--skill", type=Path, default=workspace / "skills" / "frontend-studio")
cli.add_argument("--channel")
args = cli.parse_args()
skill = args.skill.resolve()
assets = skill / "assets"
presets = ["apple", "linear", "notion", "vercel", "material", "professional"]
defaults = ["light", "dark", "light", "light", "light", "dark"]
body = [15, 13, 14, 14, 15, 13]
sizes = [44, 36, 34, 36, 48, 30]
backgrounds = [
    ("#EFF4FC", "#10141C"), ("#F7F7FA", "#0E0F12"), ("#FFFFFF", "#191919"),
    ("#FFFFFF", "#000000"), ("#F3F9F5", "#0F1B17"), ("#E9EBEF", "#1E1E1E")
]
scenes = "company landing product tool creative batch library document admin monitor chat generate saas shop portfolio feed board player flow game".split()

for line in [
    "stripe 15 42 F5F8FF 0C1426", "fluent 14 34 EDF4FB 191F27", "enterprise 14 32 F3F6FB 101A2B",
    "editorial 16 44 F7F4ED 211E1A", "playful 16 48 FFF9EB 21182E", "warm 16 46 FBF5ED 261F1B",
    "swiss 15 40 F7F7F5 131313", "brutalist 16 44 FFFCEB 191721", "cinematic 15 44 F5F2ED 0C0D10",
    "oriental 16 44 F6F4EA 18221E"
]:
    name,px,height,light,dark=line.split()
    presets.append(name)
    defaults.append("dark" if name=="cinematic" else "light")
    body.append(int(px))
    sizes.append(int(height))
    backgrounds.append(("#"+light,"#"+dark))

def run(script, *argv, success=True):
    proc = subprocess.run([sys.executable, "-B", "-X", "utf8", str(skill / "scripts" / script), *map(str, argv)],
                          cwd=project, capture_output=True, encoding="utf-8", timeout=55)
    assert (proc.returncode == 0) == success, (script, proc.returncode, proc.stdout[:500], proc.stderr[:500])
    assert "Traceback" not in proc.stderr, proc.stderr
    return proc.stdout + proc.stderr

def package():
    front = yaml.safe_load((skill / "SKILL.md").read_text(encoding="utf8").split("---")[1])
    assert front["name"] == "frontend-studio"
    assert front["metadata"]["version"] == (skill/"VERSION").read_text().strip()
    meta = yaml.safe_load((skill / "agents/openai.yaml").read_text(encoding="utf8"))
    assert "$frontend-studio" in meta["interface"]["default_prompt"]
    links = 0
    for md in skill.rglob("*.md"):
        for ref in re.findall(r"\]\(([^)\n]+)\)", md.read_text(encoding="utf8")):
            if ref.startswith("https://"):
                continue
            file = (md.parent / ref).resolve()
            assert file.is_relative_to(skill) and file.is_file(), (md, ref)
            links += 1
    assert links > 30
    pictures = list(assets.rglob("*.jpg"))
    assert len(pictures) == 60
    for path in pictures:
        with Image.open(path) as image:
            assert image.format == "JPEG" and image.width >= 320 and image.height >= 320
            image.load()
    assert not any(skill.rglob("*.pyc"))
    print("Package: metadata, %d local links, %d decoded references" % (links,len(pictures)))

def negative_tests():
    print(run("check_tokens.py").strip())
    print(run("check_contrast.py").strip())
    good = project / "local.css"
    good.write_text("/* .skip {color:#111;} */ .a {color:var(--fs-text);padding:var(--fs-gap-4);}",encoding="utf8")
    run("check_tokens.py","--css",good)
    good.write_text(".a {color:#1a23ba; padding:13px; font-size:1.56rem}",encoding="utf8")
    bad = run("check_tokens.py","--css",good,success=False)
    assert all(x in bad for x in ["#1a23ba","13px","1.56rem"]),bad
    copied = project / "presets"
    shutil.copytree(assets/"presets",copied)
    css = copied / "apple/tokens.css"
    before = css.read_text(encoding="utf8")
    css.write_text(before.replace("--fs-body:", "--fs-invalid:"),encoding="utf8")
    assert "missing or unknown" in run("check_tokens.py","--presets",copied,success=False)
    css.write_text(before.replace("--fs-on-primary: #FFFFFF","--fs-on-primary: #006ADD"),encoding="utf8")
    bad = run("check_contrast.py","--presets",copied,success=False)
    assert "1.000 below" in bad,bad
    print("Negative checks: invalid token, CSS literals, unreadable button text rejected")

def export_files():
    for name in presets:
        target = project / "styles" / (name+".css")
        tokens = project / "styles" / (name+"-tokens.css")
        run("export_style.py","--preset",name,"--out",target)
        run("export_style.py","--preset",name,"--tokens-only","--out",tokens)
        assert tokens.read_text(encoding="utf8").strip() == (assets/"presets"/name/"tokens.css").read_text(encoding="utf8").strip()
        text=target.read_text(encoding="utf8")
        assert ".fs-button" in text and "data-layout=tool" in text and ".fs-toggle" in text and "@import" not in text
        assert all("data-layout="+key in text for key in scenes)
        assert "data-density=dense" in text and "data-effect=spotlight" in text
        finish=assets/"presets"/name/"finish.css"
        if finish.exists():
            assert finish.read_text(encoding="utf8").strip() in text
        assert text.startswith(tokens.read_text(encoding="utf8"))
    locked = target.read_bytes()
    assert "exists" in run("export_style.py","--preset","linear","--out",target,success=False)
    assert target.read_bytes() == locked
    run("export_style.py","--preset","apple","--out",project/"bad.txt",success=False)
    run("export_style.py","--preset","bad-preset","--out",project/"bad.css",success=False)
    run("export_style.py","--preset","apple","--out",skill/"SKILL.md.css",success=False)
    assert not (skill/"SKILL.md.css").exists()
    print("Exports: 16 complete + 16 tokens only, invalid/overwrite/inside-skill targets rejected")

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

def fixture():
    shutil.copyfile(assets/"templates/preferences.js",project/"preferences.js")
    (project/"index.html").write_text("""<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
    <link rel="stylesheet" href="styles/apple.css" id="theme">
    <main class="fs-app"><section class="fs-layout" data-layout="batch" data-nav>
      <div><input id="draft" aria-label="Notes" class="fs-field"><button id="act" class="fs-button" data-kind="primary">Review</button></div>
      <aside class="fs-panel">Preview</aside>
    </section></main>
    <script type="module">
    import {createPreferences} from './preferences.js';
    window.createPreferences = createPreferences;
    window.prefs = createPreferences({storageKey:'studio.test',languages:['zh-CN','en'],modes:['system','light','dark']});
    window.updates = 0;
    window.off = prefs.subscribe(() => window.updates++);
    </script>""",encoding="utf8")
    (project/"bad.html").write_text("""<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
      <main style="width:2800px">Test</main><button></button><img width=90 height=90 src="missing-image.png">
      <script>throw new TypeError("Example error")</script>""",encoding="utf8")

def browsers(url):
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True,channel=args.channel)
        ctx = browser.new_context(viewport={"width":1366,"height":768})
        pg = ctx.new_page()
        pg.set_default_timeout(6000)
        errors = []
        pg.on("pageerror",lambda error:errors.append(str(error)))
        pg.goto(url,wait_until="networkidle")
        assert pg.evaluate("prefs.read()") == {"language":"zh-CN","mode":"system"}
        pg.locator("#draft").fill("测试稿")
        pg.evaluate("prefs.change({mode:'dark',language:'en'})")
        expect(pg.locator("#draft")).to_have_value("测试稿")
        assert pg.evaluate("window.updates") == 1
        assert pg.evaluate("""() => {try {prefs.change({mode:'bogus'})} catch(e) {return e.name==='RangeError'}}""")
        pg.evaluate("off(); prefs.change({mode:'dark'})")
        assert pg.evaluate("window.updates") == 1
        pg.close()
        print("Reopening preferences")
        pg = ctx.new_page()
        pg.set_default_timeout(6000)
        pg.on("pageerror",lambda error:errors.append(str(error)))
        pg.goto(url,wait_until="networkidle")
        assert pg.evaluate("prefs.read()") == {"language":"en","mode":"dark"}
        expect(pg.locator("html")).to_have_attribute("lang","en")
        pg.emulate_media(color_scheme="light")
        assert pg.evaluate("getComputedStyle(document.documentElement).colorScheme") == "dark"
        for i, name in enumerate(presets):
            print("Checking project CSS", name)
            pg.evaluate("""name=>new Promise((resolve,reject)=>{
              const old = document.querySelector('#theme'), sheet=document.createElement('link');
              const timer=setTimeout(()=>reject(new Error("Style load timeout for "+name)),5000);
              sheet.rel='stylesheet';
              sheet.onload=()=>{clearTimeout(timer);old.remove();sheet.id='theme';resolve()};
              sheet.onerror=()=>reject(new Error('Cannot load '+name));
              sheet.href='styles/'+name+'.css?test=1';
              document.head.append(sheet);
            })""",name)
            pg.evaluate("delete document.documentElement.dataset.theme")
            assert pg.evaluate("getComputedStyle(document.documentElement).colorScheme") == defaults[i]
            assert pg.locator(".fs-app").evaluate("el=>getComputedStyle(el).fontSize") == str(body[i])+"px"
            assert pg.locator(".fs-button").evaluate("el=>getComputedStyle(el).minHeight") == str(sizes[i])+"px"
            for idx, mode in enumerate(("light","dark")):
                pg.emulate_media(color_scheme=mode)
                pg.evaluate("prefs.change({mode:'system'})")
                assert pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--fs-bg').trim()") == backgrounds[i][idx]
                pg.evaluate("m=>prefs.change({mode:m})",mode)
                pg.emulate_media(color_scheme="dark" if mode=="light" else "light")
                assert pg.evaluate("getComputedStyle(document.documentElement).colorScheme") == mode
            for width in (1366,390):
                pg.set_viewport_size({"width":width,"height":800})
                for scene in scenes:
                    columns = pg.locator(".fs-layout").evaluate("""(el, key)=>{
                      el.dataset.layout=key;
                      if(document.documentElement.scrollWidth>innerWidth+1)throw Error('overflow');
                      return getComputedStyle(el).gridTemplateColumns.split(' ').length
                    }""",scene)
                    expected=2 if width>850 and scene in ("creative","product","landing","batch","admin","chat","generate","saas","shop","feed","player","flow","game") else 1
                    assert columns==expected,(name,width,scene,columns,expected)
        pg.evaluate("localStorage.setItem('studio.test','{broken')")
        pg.reload(wait_until="networkidle")
        assert pg.evaluate("prefs.read()") == {"language":"zh-CN","mode":"system"}
        pg.evaluate("""() => {
          Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}});
          const tmp = createPreferences({storageKey:'omitted',languages:['zh-CN','en']});
          tmp.change({language:'en'});
          if(tmp.read().language!=='en')throw Error('missing fallback');
        }""")
        assert not errors,errors
        print("Real browser",browser.version,"verified 640 layout-width combinations, theme switching, persistence, blocked storage")
        browser.close()

def check_ui(url):
    evidence=project/"browser"
    run("check_ui.py",url,"--out",evidence,"--size","1366x768","--size","390x844","--scheme","both","--locale","en-US","--ready","main")
    reports=json.loads((evidence/"report.json").read_text(encoding="utf8"))
    assert len(reports)==4 and all(not entry["issues"] for entry in reports)
    assert len(list(evidence.glob("*.png")))==4
    assert all("fontSize" in r["styles"] for r in reports)
    sample=project/"review.html"
    sample.write_text("""<!doctype html><html lang="en"><body><main class="fs-app" style="--fs-body:14px;--fs-text:#222;--fs-gap-1:4px;--fs-radius:5px;display:flex;gap:19px">
    <button style="width:60px;height:25px;white-space:nowrap;overflow:hidden;color:red;border-radius:17px">common.missingLongLabel</button>
    <button style="height:43px">OK</button><input type="text"></main></body></html>""",encoding="utf8")
    review=run("check_ui.py",sample,"--out",project/"review","--expect-lang","zh-CN")
    for word in ("font size outside","color outside","custom radius","custom gap","clipped","control heights","translation","accessible name","language"):
        assert word in review,(word,review)
    run("check_ui.py",sample,"--out",project/"strict","--strict",success=False)
    run("check_ui.py",url,"--out",evidence,success=False)
    run("check_ui.py",workspace/"dist"/"studio.html","--out",project/"gallery","--ready",".demo main")
    failure=run("check_ui.py",project/"bad.html","--out",project/"bad","--size","390x844",success=False)
    for expected in ("unnamed","overflow","broken visible image","Uncaught JavaScript error"):
        assert expected in failure,(expected,failure)
    run("check_ui.py","https://example.invalid","--out",project/"url",success=False)
    print("UI checker: 4 loopback captures + file gallery, malformed page rejected for 4 expected faults")

if __name__=="__main__":
    (workspace/".checks").mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=workspace/".checks",prefix="studio-验证-") as tmp:
        project=Path(tmp).resolve()
        package()
        negative_tests()
        export_files()
        fixture()
        with ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(project))) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            target=f"http://127.0.0.1:{server.server_port}/"
            try:
                browsers(target)
                check_ui(target)
            finally:
                server.shutdown()
    print("PASS",str(skill))
