"""Check the Studio preset format, common CSS references, and optional application CSS."""
from pathlib import Path
import argparse, json, re, sys

ROOT = Path(__file__).resolve().parent.parent / "assets"
CATALOG = json.loads((ROOT/"catalog.json").read_text(encoding="utf-8"))
NAMES = tuple(row[0] for row in CATALOG["styles"])
DIMS = "body section title caption control radius panel-radius button-radius padding row gutter icon".split()
FIXED = set(DIMS) | set("title-weight heading-weight button-weight body-leading tracking rule-width motion display-font reading-font icon-stroke primary-shadow display-case".split())
COLORS = set(("bg surface text muted primary on-primary primary-hover primary-active hover selected on-selected "
              "border control-border focus disabled-bg disabled-text success warning danger accent-wash").split())
PALETTE = COLORS | {"panel-shadow","float-shadow"}

def require(cond, message):
    if not cond:
        raise ValueError(message)

def read_preset(folder, name):
    text = (folder / name / "tokens.css").read_text(encoding="utf-8")
    header = re.search(r"frontend-studio v([\d.]+) \| ([\w-]+) \| default=(light|dark)", text)
    require(header and header[2] == name, "missing version or wrong preset name")
    mode = header[3]
    other = "light" if mode == "dark" else "dark"
    blocks = re.findall(r'\{([^{}]*--fs-[^{}]*)\}', text)
    require(len(blocks) == 4, "expected metrics, two themes and a system override")
    parsed = []
    for i, block in enumerate(blocks):
        entries = re.findall(r"--fs-([\w-]+)\s*:\s*([^;{}]+)\s*;", block)
        tokens = dict(entries)
        require(len(tokens) == len(entries), "duplicate declaration in block " + str(i))
        changed = (PALETTE if i else FIXED) ^ set(tokens)
        require(not changed, "missing or unknown keys " + str(sorted(changed)))
        if i == 0:
            require(all(re.fullmatch(r"[1-9]\d*px",tokens[k]) for k in DIMS), "invalid fixed dimension")
            steps = [int(tokens[k][:-2]) for k in ("caption","body","section","title")]
            require(steps == sorted(steps), "incorrect type hierarchy")
        else:
            require(all(re.fullmatch(r"#[0-9A-Fa-f]{6}",tokens[k]) for k in COLORS), "expected opaque hex colors")
            require("color-scheme: " + (mode if i == 1 else other) + ";" in block, "wrong color-scheme")
        parsed.append(tokens)
    require(parsed[2] == parsed[3], "system mode is out of sync")
    for item in [':root,\n:root[data-theme="'+mode+'"]', ':root[data-theme="'+other+'"]',
                 '(prefers-color-scheme: '+other+')', ':root[data-theme="system"]']:
        require(item in text, "missing " + item)
    return parsed[0], {mode:parsed[1], other:parsed[2]}

def css_issues(path):
    # A scoped lint pass for ordinary declarations, not a general CSS parser.
    source = path.read_text(encoding="utf-8-sig")
    source = re.sub(r"/\*.*?\*/",lambda m:"\n"*m[0].count("\n"),source,flags=re.S)
    keys = r"color|background(?:-color)?|border(?:-radius|-color)?|font-size|gap|[a-z-]+-gap|(?:margin|padding)(?:-[a-z-]+)?"
    for m in re.finditer(r"(?:^|[;{}])\s*("+keys+r")\s*:\s*([^;{}]+)",source,re.M):
        value = m[2].strip()
        if re.search(r"#[0-9a-fA-F]{3,8}\b|(?:rgb|hsl|oklch)a?\(|(?<![\w.-])\d+(?:\.\d+)?(?:px|rem)\b", value):
            yield f"{path}:{source.count(chr(10),0,m.start(1))+1}  {m[1]}: {value}"

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--presets",type=Path,default=ROOT/"presets")
    cli.add_argument("--css",type=Path,nargs="+",default=[],help="Business CSS files only, exclude token definitions")
    args=cli.parse_args()
    errors=[]
    for name in NAMES:
        try:
            read_preset(args.presets,name)
        except (OSError,ValueError) as exc:
            errors.append(f"{name}: {exc}")
    common="\n".join((ROOT/f).read_text(encoding="utf-8") for f in ("base.css","layouts.css","components.css","options.css"))
    declared=FIXED | PALETTE | set(re.findall(r"--fs-([\w-]+)\s*:",common))
    missing=set(re.findall(r"var\(--fs-([\w-]+)",common)) - declared
    if missing:
        errors.append("Unresolved common tokens: "+str(sorted(missing)))
    for file in args.css:
        errors.extend(css_issues(file))
    print("\n".join(errors) if errors else f"OK: {len(NAMES)} presets, {len(PALETTE)} theme roles, {len(FIXED)} metrics, {len(args.css)} application files")
    return int(bool(errors))

if __name__ == "__main__":
    sys.exit(main())
