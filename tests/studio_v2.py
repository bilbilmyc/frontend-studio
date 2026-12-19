"""Exercise independent preview panes, product interactions and all local patterns."""
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
assets = root / 'skills/frontend-studio/assets'
url = (root / "dist/studio.html").as_uri()
catalog = json.loads((assets / "catalog.json").read_text(encoding="utf8"))
patterns = json.loads((assets / "patterns.json").read_text(encoding="utf8"))
assert len(patterns)==len({row[0] for row in patterns})==44
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    page=b.new_page(viewport={"width":1366,"height":820},offline=True,reduced_motion="reduce")
    page.set_default_timeout(4500)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda req:errors.append(req.url[:120]) if req.url.startswith("http") else None)
    loc=page.locator
    def visit(scene):
        loc(".scene-select select").evaluate("""(el,key)=>{el.value=key;el.dispatchEvent(new Event('change',{bubbles:true}))}""",scene)
        expect(loc("html")).to_have_attribute("data-scene",scene)
    def click(selector,n=0):
        loc(selector).nth(n).click()
    def pick(name):
        click(".palette")
        click('[data-pick="'+name+'"]')
    page.goto(url)
    visit("chat")
    prompt=loc(".chat-view textarea")
    prompt.fill("one")
    click(".thread-list button",1)
    prompt.fill("two")
    click(".thread-list button")
    expect(prompt).to_have_value("one")
    prompt.press("Enter")
    expect(loc(".chat-view .question").last).to_have_text("one")
    click(".chat-view form button")
    expect(loc(".chat-view form button")).to_be_disabled()
    visit("generate")
    loc(".gen-view textarea").fill("Scene 02")
    click(".gen-view .seg button",1)
    click(".gen-view aside [data-kind=primary]")
    expect(loc(".gen-view footer button")).to_have_count(2)
    expect(loc(".gen-view footer svg")).to_have_count(2)
    click(".gen-view footer button")
    expect(loc(".gen-view textarea")).to_have_value("Dolomites")
    visit("saas")
    click(".saas-view header button")
    click("dialog .fs-button",-1)
    click("dialog [data-kind=primary]")
    expect(loc(".saas-window")).to_contain_text("已交付")
    visit("shop")
    click(".print-grid button")
    click("dialog .seg button",1)
    click("dialog .stepper button",1)
    click("dialog [data-kind=primary]")
    expect(loc("dialog")).to_contain_text("536")
    click("dialog [data-kind=primary]")
    click("dialog [data-kind=primary]")
    expect(loc("dialog")).to_contain_text("未扣款")
    page.keyboard.press("Escape")
    visit("portfolio")
    click(".folio-grid button")
    click("dialog button",-1)
    expect(loc("dialog")).to_contain_text("风与海")
    page.keyboard.press("Escape")
    visit("feed")
    loc(".feed-view form input").first.fill("test post")
    click(".feed-view form button")
    expect(loc(".feed-view article").first).to_contain_text("test post")
    click(".feed-view article button")
    expect(loc(".feed-view article button").first).to_have_attribute("aria-pressed","true")
    visit("board")
    loc(".board-lanes select").first.select_option("2")
    expect(loc(".board-lanes section").last).to_contain_text("整理场景参考")
    visit("player")
    click(".controls button",1)
    page.wait_for_function("document.querySelector('.player-view input').valueAsNumber>0.15")
    click(".controls button",1)
    click(".controls button",2)
    expect(loc(".album")).to_contain_text("林中漫步")
    click(".player-body .seg button",1)
    expect(loc(".player-body aside>button")).to_have_count(1)
    visit("flow")
    node=loc(".flow-grid button").first
    x=node.evaluate("n=>n.offsetLeft")
    node.press("ArrowRight")
    assert node.evaluate("n=>n.offsetLeft")==x+10
    original=node.bounding_box()["x"]
    loc(".flow-scroll").press("ArrowRight")
    assert node.bounding_box()["x"]<original
    loc(".flow-scroll").press("Home")
    expect(node).to_be_in_viewport()
    click(".flow-body aside button")
    expect(loc(".flow-view [data-kind=primary]")).to_be_disabled()
    click(".flow-body aside button")
    click(".flow-view [data-kind=primary]")
    expect(loc(".flow-view [role=status]")).to_have_text("模拟完成")
    visit("game")
    for i in range(5):
        click(".quest-body aside button")
    expect(loc(".quest-view h1")).to_have_text("抵达海湾")
    print("10 new interactive scenes OK",flush=True)
    visit("tool")
    loc(".tool-case textarea").fill("retained")
    pick("editorial")
    click(".pair")
    click(".pane-bar",1)
    pick("brutalist")
    loc(".density select").select_option("dense")
    loc(".effects select").select_option("mesh")
    loc(".mode select").select_option("dark")
    expect(loc(".first textarea")).to_have_value("retained")
    expect(loc(".secondary .demo")).to_have_attribute("data-effect","mesh")
    assert loc(".first .demo").evaluate("el=>getComputedStyle(el).colorScheme")=="light"
    assert loc(".secondary .demo").evaluate("el=>getComputedStyle(el).colorScheme")=="dark"
    assert loc(".secondary .fs-button").first.evaluate("el=>getComputedStyle(el).minHeight")=="28px"
    loc(".pane-source select").select_option("board")
    expect(loc(".secondary .board-view")).to_be_visible()
    expect(loc(".first textarea")).to_have_value("retained")
    click(".copy")
    value=loc(".ui-modal textarea").input_value()
    assert "项目看板" in value and "brutalist" in value and "高密度" in value and "网格渐变" in value
    page.keyboard.press("Escape")
    page.reload()
    expect(loc(".secondary .demo")).to_have_attribute("data-look","brutalist")
    expect(loc(".first .demo")).to_have_attribute("data-look","editorial")
    expect(loc(".secondary .board-view")).to_be_visible()
    loc(".pane-source select").select_option("")
    visit("components")
    assert page.evaluate("()=>{let ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size}")
    click(".pair")
    visit("landing")
    for key,*_ in catalog["effects"]:
        loc(".effects select").select_option(key)
        expect(loc(".demo")).to_have_attribute("data-effect",key)
    loc(".effects select").select_option("none")
    for key,*_ in catalog["densities"]:
        loc(".density select").select_option(key)
        expect(loc(".demo")).to_have_attribute("data-density",key)
    click(".follow")
    visit("page-code")
    loc("main input").fill("000000")
    click("main [data-kind=primary]")
    expect(loc("[role=alert]")).to_be_visible()
    loc("main input").fill("123456")
    click("main [data-kind=primary]")
    expect(loc("[role=status]")).to_contain_text("验证通过")
    visit("page-transfers")
    click(".pattern-view .item button")
    expect(loc(".item svg")).to_have_count(3)
    visit("page-setup")
    loc(".pattern-view input").fill("Demo workspace")
    click("main [data-kind=primary]")
    click("main section button")
    expect(loc(".pattern-view input")).to_have_value("Demo workspace")
    visit("page-restart")
    expect(loc("main [data-kind=primary]")).to_be_disabled()
    click("main input")
    expect(loc("main [data-kind=primary]")).to_be_enabled()
    visit("page-filters")
    click("main .seg button",2)
    expect(loc("main")).to_contain_text("Dolomites.mp4")
    expect(loc("main")).not_to_contain_text("Notes.txt")
    print("Comparison, restore, copy, effects, density, recovery and forms OK",flush=True)
    issues=[]
    for w in [1366,390]:
        page.set_viewport_size({"width":w,"height":850})
        for lang in ["zh-CN","en"]:
            if loc("html").get_attribute("lang")!=lang:
                click(".language")
            for mode in ["light","dark"]:
                loc(".mode select").select_option(mode)
                for key,zh,en,*_ in patterns:
                    visit("page-"+key)
                    expect(loc("h1")).to_have_text(zh if lang=="zh-CN" else en)
                    failures=page.evaluate("""()=>[...document.querySelectorAll('html,main,.pattern-view section, main button,main input,main .seg,.top')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+3&&el.tagName!=='INPUT').map(el=>el.className||el.tagName)""")
                    if failures:issues.append((w,lang,mode,key,failures))
    assert not issues,issues[:10]
    assert not errors,errors[:10]
    print("352 pattern combinations OK",flush=True)
    page.close()
    page=b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,reduced_motion="reduce",offline=True)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(url+"?scene=page-setup&lang=en&density=spacious&preset=brutalist&split=1&densityB=spacious&presetB=editorial&effectB=mesh")
    page.wait_for_selector(".secondary main")
    expect(page.locator(".scene-select option")).to_have_count(69)
    for width in [360,768,1024,1366]:
        page.set_viewport_size({"width":width,"height":830})
        data=page.evaluate("""async()=>{
         const sel=document.querySelector('.scene-select select'),check=[];
         for(const option of sel.options){
           sel.value=option.value;sel.dispatchEvent(new Event('change',{bubbles:true}));
           await new Promise(resolve=>requestAnimationFrame(resolve));
           for(const item of document.querySelectorAll('main,main section,main aside,main header,main footer,main .seg,main .fs-table,main button,.top,.pane-bar')){
             if(!item.clientWidth||item.closest('.flow-scroll'))continue;
             const demo=item.closest('.demo')?.getBoundingClientRect();
             const box=item.getBoundingClientRect();
             if(item.scrollWidth>item.clientWidth+4||demo&&box.right>demo.right+4)check.push([option.value,item.tagName,item.className,item.scrollWidth-item.clientWidth]);
           }
         }
         return check
        }""")
        assert not data,(width,data[:10])
    assert not errors,errors[:10]
    print("276 touch comparisons OK",flush=True)
    b.close()
