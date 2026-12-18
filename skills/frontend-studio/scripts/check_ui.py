"""Capture a user-authorized local page with Python Playwright, and report obvious rendering failures."""
import argparse, json, re, sys
from pathlib import Path
from urllib.parse import urlsplit

def dimension(text):
    try:
        w,h=map(int,text.lower().split("x"))
        if min(w,h)<1:
            raise ValueError
        return {"width":w,"height":h}
    except ValueError:
        raise argparse.ArgumentTypeError("use WIDTHxHEIGHT")

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("page",help="Local HTML file or http(s) loopback URL, with optional path and query")
    cli.add_argument("--out",required=True,type=Path,help="New folder for screenshots and report")
    cli.add_argument("--size",action="append",type=dimension,help="Repeat for multiple viewports")
    cli.add_argument("--ready",help="CSS selector for visible app content")
    cli.add_argument("--scheme",choices=["light","dark","both"],default="light",help="Emulated system appearance")
    cli.add_argument("--locale",default="zh-CN",help="Browser locale, not a translation switch")
    cli.add_argument("--expect-lang",help="Expected document language, such as en or zh-CN")
    cli.add_argument("--strict",action="store_true",help="Also fail on review warnings")
    args=cli.parse_args()
    url=urlsplit(args.page)
    if url.scheme in ("http","https") and url.hostname in ("localhost","127.0.0.1","::1"):
        target=args.page
    else:
        page_path=Path(args.page)
        if page_path.suffix.lower() not in (".htm",".html") or not page_path.is_file():
            cli.error("Expected a local HTML file or a loopback URL")
        target=page_path.resolve().as_uri()
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        cli.error("Use Python with Playwright and its Chromium browser installed")
    if args.out.exists():
        cli.error("Choose a new output folder to avoid overwriting other evidence")
    args.out.mkdir(parents=True)
    results=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        for size in args.size or [dimension("1366x768")]:
            for mode in (["light","dark"] if args.scheme=="both" else [args.scheme]):
                issues=[]
                review={"warnings":[],"styles":{}}
                label=f"{size['width']}x{size['height']}-{mode}"
                page=browser.new_page(viewport=size,color_scheme=mode,locale=args.locale,reduced_motion="reduce")
                page.set_default_timeout(12000)
                page.on("pageerror",lambda err: issues.append("Uncaught JavaScript error: "+err.name))
                page.on("console",lambda msg: issues.append("Console error") if msg.type=="error" else None)
                try:
                    step="navigation"
                    response=page.goto(target,wait_until="load")
                    if response and not response.ok:
                        issues.append(f"HTTP {response.status}")
                    if args.ready:
                        step="ready selector"
                        page.locator(args.ready).first.wait_for(state="visible")
                    step="font and layout readiness"
                    page.evaluate("() => document.fonts.ready.then(() => true)")
                    page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))")
                    step="document inspection"
                    issues.extend(page.evaluate("""() => {
                      const out=[], d=document.documentElement;
                      if (d.scrollWidth>innerWidth+1) out.push('horizontal overflow '+(d.scrollWidth-innerWidth)+'px');
                      if (!document.body.innerText.trim() && !document.querySelector('img,canvas,svg,video')) out.push('empty body');
                      if ([...document.images].some(i=>i.getBoundingClientRect().width && i.complete && !i.naturalWidth)) out.push('broken visible image');
                      const unnamed=[...document.querySelectorAll('button,[role=button]')].filter(el=>el.getClientRects().length &&
                        !el.innerText?.trim() && !el.matches('[aria-label],[aria-labelledby],[title]') && !el.querySelector('img[alt],svg title'));
                      if (unnamed.length) out.push(unnamed.length+' potentially unnamed buttons');
                      return out;
                    }"""))
                    step="style inspection"
                    review=page.evaluate(REVIEW,args.expect_lang)
                    step="screenshot"
                    page.screenshot(path=args.out/(label+".png"),full_page=True,animations="disabled")
                except Exception as e:
                    message = str(e).splitlines()[0] if str(e) else type(e).__name__
                    detail = re.sub(r"(?:https?|file)://\S+", "<page>", message)
                    issues.append(f"Browser check failed during {step}: {detail[:240]}")
                finally:
                    page.close()
                results.append({"viewport":size,"os_theme":mode,"locale":args.locale,"issues":issues,**review})
        browser.close()
    (args.out/"report.json").write_text(json.dumps(results,indent=2,ensure_ascii=False),encoding="utf-8")
    print(json.dumps(results,ensure_ascii=False))
    return int(any(r["issues"] or (args.strict and r["warnings"]) for r in results))

REVIEW=r"""expected => {
  const styleKeys=['fontSize','color','backgroundColor','borderRadius','gap'];
  const styles=Object.fromEntries(styleKeys.map(x=>[x,{}])), warnings=[];
  const counts={}, controls=new Map();
  const note=(reason,el)=>{
    let record=counts[reason]??={count:0,samples:[]};
    record.count++;
    if(record.samples.length<4){
      const chain=[];
      for(let node=el;node?.parentElement&&chain.length<4;node=node.parentElement){
        const n=Array.prototype.indexOf.call(node.parentElement.children,node)+1;
        chain.unshift(node.localName+':nth-child('+n+')');
      }
      record.samples.push(chain.join(' > '));
    }
  };
  const lang=document.documentElement.lang.trim();
  if(expected&&!(lang.toLowerCase()+'-').startsWith(expected.toLowerCase()+'-'))warnings.push('unexpected document language');
  const visible=[...document.body.querySelectorAll('*')].filter(el=>el instanceof HTMLElement&&el.getClientRects().length);
  const baseline=getComputedStyle(document.querySelector('.fs-app')||document.documentElement);
  const allowed=(names)=>new Set(names.split(' ').map(n=>baseline.getPropertyValue('--fs-'+n).trim()).filter(Boolean));
  const sizes=allowed('title section caption body');
  const radii=allowed('panel-radius button-radius radius');
  const gaps=allowed('gap-1 gap-2 gap-3 gap-4 gap-6 gap-8 gap-12');
  const colors=allowed('bg surface text muted primary on-primary primary-hover primary-active hover selected on-selected border control-border focus disabled-bg disabled-text success warning danger accent-wash');
  const context=document.createElement('canvas').getContext('2d');
  const normalized=c=>{if(!context)return c;context.fillStyle=c;return context.fillStyle};
  const palette=new Set([...colors].map(normalized));
  for(const el of visible){
    const s=getComputedStyle(el),box=el.getBoundingClientRect();
    if(s.visibility!=='visible'||box.width<2||box.height<2||s.opacity==='0')continue;
    const text=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
    const button=el.matches('button,[role=button]');
    for(const key of styleKeys){
      const value=s[key];
      if((key==='color'||key==='fontSize')&&!text)continue;
      if(['normal','0px','rgba(0, 0, 0, 0)'].includes(value))continue;
      styles[key][value]=(styles[key][value]||0)+1;
    }
    if(el.closest('.fs-app')){
      if(text&&sizes.size&&!sizes.has(s.fontSize))note('font size outside preset',el);
      if(palette.size&&((text&&!palette.has(normalized(s.color)))||(s.backgroundColor!=='rgba(0, 0, 0, 0)'&&!palette.has(normalized(s.backgroundColor)))))note('color outside preset',el);
      if(radii.size&&!['0px','50%','999px'].includes(s.borderRadius)&&!radii.has(s.borderRadius))note('custom radius',el);
      if(gaps.size&&!['normal','0px'].includes(s.gap)&&!gaps.has(s.gap))note('custom gap',el);
    }
    if((text||button)&&el.clientWidth&&el.clientHeight&&
       (((button||['hidden','clip'].includes(s.overflowX))&&el.scrollWidth>el.clientWidth+2)||
        ((button||['hidden','clip'].includes(s.overflowY))&&el.scrollHeight>el.clientHeight+2)))note('possible clipped text or control',el);
    if(button||el.matches('select,textarea,input:not([type=hidden]),[role=switch]')){
      const labelled=el.getAttribute('aria-labelledby')?.split(/\s+/).some(id=>document.getElementById(id)?.textContent.trim());
      if(!labelled&&!el.getAttribute('aria-label')?.trim()&&!el.title.trim()&&!el.labels?.length&&
         !((button&&el.innerText.trim())||el.querySelector('img[alt]:not([alt=""]),svg title')||el.matches('input[type=submit],input[type=reset]')))note('check accessible name',el);
      if(button&&Math.min(box.width,box.height)<24)note('small button target',el);
      const parent=el.parentElement;
      if((button||el.matches('select,input[type=text]'))&&getComputedStyle(parent).display.includes('flex')){
        const row=controls.get(parent)||[];
        if(row.some(b=>Math.abs(b.y-box.y)<6&&Math.abs(b.height-box.height)>3))note('different sibling control heights',el);
        row.push(box);controls.set(parent,row);
      }
    }
    if(/\{\{[^}]+\}\}|\b(?:undefined|NaN)\b|^(?:common|actions|errors|i18n)\.[\w.-]+$/.test(text))note('possible missing translation or value',el);
  }
  for(const [name,max] of Object.entries({fontSize:6,color:10,backgroundColor:12,borderRadius:6,gap:8})){
    if(Object.keys(styles[name]).length>max)warnings.push('review '+name+' variety');
  }
  for(const [reason,sample] of Object.entries(counts))warnings.push({reason,...sample});
  return {lang,styles,warnings};
}"""

if __name__=="__main__":
    sys.exit(main())
