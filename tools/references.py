"""Capture packaged UI references after building the offline gallery."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
assets = root / "skills/frontend-studio/assets"
styles = json.loads((assets/"catalog.json").read_text(encoding="utf8"))["styles"]
url = (root/"dist/studio.html").as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(offline=True, reduced_motion="reduce")
    page.set_default_timeout(7000)
    page.goto(url+"?scene=company")
    ids = page.locator(".scene-buttons [data-id]").evaluate_all("rows=>rows.map(r=>r.dataset.id)")
    assert len(ids)==20
    def capture(scene, name, width=1260, height=830, preset=""):
        page.set_viewport_size({"width":width,"height":height})
        page.goto(url+"?view=clean&scene="+scene+"&preset="+preset)
        page.locator(".demo main").wait_for()
        page.evaluate("Promise.all([document.fonts.ready,...[...document.images].map(img=>img.decode())])")
        page.locator(".demo").screenshot(path=assets/name,style=".leave {display:none}",type="jpeg",quality=88)
    for key in ids:
        capture(key,"examples/"+key+".jpg")
    for key,*rest in styles[6:]:
        capture("landing","screenshots/"+key+"-desktop.jpg",preset=key)
        capture("tool","screenshots/"+key+"-mobile.jpg",390,844,key)
    page.set_viewport_size({"width":1440,"height":800})
    page.set_content("""<!doctype html><meta charset="utf-8"><style>
      body{font:600 20px/1.4 'Segoe UI','Microsoft YaHei',sans-serif;display:grid;grid-template-columns:repeat(2,1fr);gap:24px;margin:28px;background:#f4f6f9;color:#222634}
      article{display:grid;gap:12px;align-content:start}
      section{display:grid;grid-template-columns:3.2fr 1fr;gap:8px;align-items:start}
      img{width:100%;border-radius:5px;box-shadow:0 0 0 1px #12213717}small{margin-left:12px;font-weight:400;color:#5d6975}
      </style>"""+"".join(
        '<article><div>'+z+'<small>'+hint+'</small></div><section>'+
        ''.join('<img src="'+(assets/f"screenshots/{key}-{kind}.jpg").as_uri()+'">' for kind in ["desktop","mobile"])+
        '</section></article>' for key,z,en,color,hint,_ in styles[6:]))
    page.evaluate("Promise.all([...document.images].map(img=>img.decode()))")
    page.screenshot(path=assets/"screenshots/new-styles.jpg",full_page=True,type="jpeg",quality=90)
    browser.close()
    print("Captured 20 scenes, 10 desktop and mobile pairs and a contact sheet")
