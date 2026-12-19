"""Offline product-matrix layout checks and interactive smoke tests."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import argparse, json

root=Path(__file__).resolve().parents[1]
cli=argparse.ArgumentParser()
cli.add_argument("--skill",type=Path,default=root/"skills"/"frontend-studio")
cli.add_argument("--channel",default=None)
cli.add_argument("--quick",action="store_true")
cli.add_argument("--capture",action="store_true")
cli.add_argument("--capture-guides",action="store_true")
args=cli.parse_args()
assets=(args.skill/"assets").resolve()
url=(root/"dist"/"studio.html").as_uri()
out=root/".checks"
out.mkdir(exist_ok=True)
scenes="company landing product tool creative batch library document admin monitor chat generate saas shop portfolio feed board player flow game".split()
guides="components states data icons compare".split()
presets=[r[0] for r in json.loads((assets/"catalog.json").read_text(encoding="utf8"))["styles"]]
errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,channel=args.channel)
    page=browser.new_page(viewport={"width":1440,"height":900},offline=True,reduced_motion="reduce")
    page.set_default_timeout(5000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg: errors.append(msg.text[:300]) if msg.type=="error" else None)
    page.on('request',lambda req: errors.append(req.url[:150]) if req.url.startswith('http') else None)
    page.goto(url,wait_until="networkidle")
    expect(page.locator('.demo main')).to_be_visible()
    if args.capture_guides:
        images=assets/"guide"
        images.mkdir(exist_ok=True)
        for name in [*guides,"negative"]:
            key="compare" if name=="negative" else name
            page.goto(url+"?scene="+key,wait_until="networkidle")
            if name=="negative":
                page.locator(".guide-choices button").last.click()
            expect(page.locator("main.guide")).to_be_visible()
            page.locator('.demo').screenshot(path=images/(name+".jpg"),type="jpeg",quality=92)
            page.screenshot(path=out/("studio-"+name+".jpg"),type="jpeg",quality=90)
        page.goto(url,wait_until="networkidle")

    def click(selector,idx=0):
        page.locator(selector).nth(idx).click()
    def scene(name):
        if not page.locator(f'[data-id="{name}"]').count():
            click(".categories button",2 if name in guides else 0)
        click(f'[data-id="{name}"]')
        expect(page.locator('html')).to_have_attribute("data-scene",name)
    def next_dialog():
        expect(page.locator('dialog[open]')).to_be_visible()
        page.keyboard.press('Escape')
        expect(page.locator('dialog[open]')).to_have_count(0)
    if args.capture:
        for name in scenes:
            scene(name)
            page.wait_for_timeout(150)
            page.evaluate("Promise.all([...document.images].map(img=>img.decode()))")
            page.locator('.demo').screenshot(path=assets/"examples"/(name+".jpg"),type="jpeg",quality=95)
            page.screenshot(path=out/("studio-"+name+".jpg"),type="jpeg",quality=93)
    scene("company")
    click(".slide-tools button",1)
    expect(page.locator("h1")).to_have_text("潮间美术馆")
    click(".topnav button")
    click(".project-pick",2)
    expect(page.locator("h1")).to_have_text("林下步道")
    scene("landing")
    click(".lamp-hero button")
    next_dialog()
    scene("product")
    click(".stepper button",1)
    click(".book-body .seg button",2)
    click(".language")
    click(".palette")
    click(".style-tabs button",1)
    page.locator(".mode select").select_option('dark')
    expect(page.locator(".stepper b")).to_have_text('3')
    expect(page.locator(".total strong")).to_have_text("¥ 1,140")
    expect(page.locator(".book-body .seg button[aria-pressed=true]")).to_have_text("Sun 20")
    click(".book-body button[data-kind=primary]")
    next_dialog()
    click(".language")
    scene("tool")
    click(".tool-case footer button")
    click(".tool-case .seg button",1)
    expect(page.locator("output")).to_have_text("夏天去山里住了三天。 清晨，在松林里散步。")
    scene("creative")
    page.locator(".edit-body input").first.press("Home")
    click(".film button",2)
    expect(page.locator(".edit-body input").first).to_have_value("100")
    click(".film button",1)
    expect(page.locator(".edit-body input").first).to_have_value("40")
    scene("batch")
    click(".batch-body .seg button",1)
    expect(page.locator(".review-item")).to_have_count(2)
    page.locator(".batch-body input").press("Home")
    click(".batch-body button[data-kind=primary]")
    expect(page.locator(".review-item")).to_have_count(1)
    scene("library")
    click(".library-case .seg button",1)
    expect(page.locator(".media-item")).to_have_count(2)
    click(".fav")
    expect(page.locator(".media-item")).to_have_count(1)
    click(".media-item button")
    next_dialog()
    scene("document")
    click(".doc-case article button")
    expect(page.locator("h1")).to_have_text("沿松林下行")
    scene("admin")
    click(".admin-case .link")
    click("dialog button[data-kind=primary]")
    expect(page.locator(".admin-case tbody tr").first).to_contain_text("已通过")
    page.locator(".search input").fill("陈曦")
    expect(page.locator(".admin-case tbody tr")).to_have_count(1)
    scene("monitor")
    before=page.locator("polyline").get_attribute("points")
    click(".metrics button",1)
    click(".monitor-case .seg button",2)
    assert before != page.locator("polyline").get_attribute("points")
    click(".top-actions button",1)
    expect(page.locator('.top')).to_have_count(0)
    page.keyboard.press('Escape')
    expect(page.locator('.top')).to_have_count(1)
    print(browser.version, "10 interactive cases, view, style and language controls OK",flush=True)
    page.reload(wait_until="networkidle")
    expect(page.locator("html")).to_have_attribute('data-theme','dark')
    expect(page.locator("html")).to_have_attribute('data-scene','monitor')
    expect(page.locator("html")).to_have_attribute('data-preset','linear')
    scene("components")
    page.locator("#pass").fill("x")
    expect(page.locator("#pass")).to_have_attribute("aria-invalid","true")
    expect(page.locator(".guide [data-kind=primary]")).to_be_disabled()
    page.locator("#pass").fill("demo-pass")
    click(".guide [data-kind=primary]")
    expect(page.locator(".fs-toast")).to_be_visible()
    page.get_by_role("tab").first.press("ArrowRight")
    expect(page.get_by_role("tab").last).to_be_focused()
    click("#preview-panel input[type=checkbox]",1)
    expect(page.locator("#preview-panel")).to_contain_text("Social")
    click(".guide-heading button")
    click("dialog [role=switch]")
    next_dialog()
    click(".guide tbody input")
    page.get_by_label("下一页").click()
    click(".guide tbody input")
    expect(page.locator(".guide [data-kind=danger]")).to_contain_text("2")
    click(".guide [data-kind=danger]")
    click("dialog [data-kind=danger]")
    click(".guide th button")
    expect(page.locator(".guide th").first).to_have_attribute("aria-sort","ascending")
    page.get_by_label("搜索文件").fill("Glacier")
    expect(page.locator(".guide tbody tr")).to_have_count(0)
    scene("states")
    expect(page.locator(".guide-file")).to_have_count(3)
    click(".live-state [data-kind=primary]")
    click(".live-state button")
    expect(page.locator(".live-state")).to_contain_text("上传已取消")
    click(".live-state [data-kind=primary]")
    expect(page.locator(".live-state")).to_contain_text("全部就绪",timeout=6500)
    click(".guide-choices button",0)
    page.locator(".fs-drop input").set_input_files({"name":"demo.txt","mimeType":"text/plain","buffer":b"demo"})
    expect(page.locator(".live-state")).to_contain_text("demo.txt")
    click(".guide-choices button",6)
    click(".live-state button")
    expect(page.locator(".live-state")).to_contain_text("继续上传")
    scene("data")
    click(".guide-bars button",1)
    expect(page.locator(".guide [role=status]")).to_contain_text("30 GB")
    click(".guide-choices button",1)
    expect(page.locator(".guide [role=status]")).to_contain_text("49 GB")
    scene("icons")
    click(".guide [role=switch]",1)
    expect(page.locator(".guide-feedback")).to_contain_text("已同步")
    scene("compare")
    click(".guide-choices button",1)
    expect(page.locator(".guide-bad")).to_be_visible()
    click(".guide-choices button",0)
    click(".guide-good button")
    expect(page.locator(".guide-good")).to_contain_text("已节省")
    scene("states")
    for state in range(11):
        click(".guide-choices button",state)
        expect(page.locator(".live-state h2")).to_be_visible()
    click(".guide-choices button",0)
    page.locator(".fs-drop").dispatch_event("drop",{"dataTransfer":page.evaluate_handle("""() => {
        const data=new DataTransfer();data.items.add(new File(['demo'],'drag-demo.txt'));return data;
    }""")})
    expect(page.locator(".live-state")).to_contain_text("drag-demo.txt")
    scene("icons")
    assert page.locator(".fs-toggle").first.evaluate("el=>getComputedStyle(el).transitionDuration")=="0s"
    print("5 design guides and recovery interactions OK",flush=True)
    if not args.quick:
        # Use the actual interactive controls. Two fresh renders after each switch.
        page.evaluate("""() => {window.cycle = async (name, theme, lang, preset) => {
           const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve));
           const select=(s,val)=>{const el=document.querySelector(s);el.value=val;el.dispatchEvent(new Event('change',{bubbles:true}))};
           if(document.documentElement.dataset.scene!==name)select('.scene-select select',name);
           if (document.documentElement.lang!==lang)document.querySelector('.language').click();
           if (document.documentElement.dataset.theme!==theme)select('.mode select',theme);
           if (document.documentElement.dataset.preset!==preset || document.querySelector('.follow').getAttribute('aria-pressed')==='true') {
             document.querySelector('.palette').click();
             await wait();
             document.querySelector('[data-pick="'+preset+'"]').click();
           }
           await wait(); await wait();
           const el=document.documentElement;
           let problems=[];
           if(el.dataset.preset!==preset || el.dataset.scene!==name || el.lang!==lang || getComputedStyle(el).colorScheme!==theme)
             problems.push('selection failed');
           if(el.scrollWidth>innerWidth+1)problems.push('document overflow');
           for(const item of document.querySelectorAll('.demo main, .demo section, .demo aside, .demo article, .fs-table, .demo footer, .demo header, button, input, .seg,.top,.scene-select, .metrics, .total,.lamp-hero')){
             const box=item.getBoundingClientRect();
             if(!box.width||!box.height||item.closest('.flow-scroll,.scene-buttons'))continue;
             if(box.left < -1 || box.right > innerWidth+1)problems.push(item.className+' outside viewport '+Math.round(box.right));
             else if(item.tagName!=='INPUT' && item.scrollWidth>item.clientWidth+3)
               problems.push(item.tagName+' '+item.className+' internal overflow '+(item.scrollWidth-item.clientWidth))
           }
           return problems;
        }}""")
        bad=[]
        count=0
        for w,h in [(1366,768),(390,844)]:
            page.set_viewport_size({"width":w,"height":h})
            for name in scenes+guides:
                for lang in ("zh-CN","en"):
                    for theme in ("light","dark"):
                        for preset in presets:
                            issues=page.evaluate("a=>window.cycle(...a)",[name,theme,lang,preset])
                            count+=1
                            if issues:
                                bad.append([w,name,lang,theme,preset,issues])
                if w==390:
                    page.screenshot(path=out/("mobile-"+name+".jpg"),quality=88,type='jpeg',full_page=True)
            print(w, count,'checks, issues:',len(bad),flush=True)
        (out/"gallery-issues.json").write_text(json.dumps(bad,ensure_ascii=False,indent=2),encoding="utf-8")
        for issue in bad[:12]:print(issue)
        assert not bad, len(bad)
    assert not errors, errors[:10]
    browser.close()
