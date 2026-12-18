"""Check opaque color pairs in both modes. Layered colors need a browser review."""
import sys
sys.dont_write_bytecode = True
import argparse
from pathlib import Path
from check_tokens import NAMES, ROOT, read_preset

def luminance(c):
    def lin(v):
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return sum(lin(int(c[i:i+2],16) / 255) * k for i,k in [(1,.2126),(3,.7152),(5,.0722)])

def contrast(a,b):
    lo,hi=sorted([luminance(a),luminance(b)])
    return (hi+.05)/(lo+.05)

def pairs():
    for background in ["surface","bg"]:
        for text in ["text","muted","primary","success","warning","danger"]:
            yield text,background,4.5
        for key in ["focus","control-border"]:
            yield key,background,3
    for background in ["primary","primary-hover","primary-active"]:
        yield "on-primary",background,4.5
    for a,b in [("on-selected","selected"),("text","hover"),("text","selected"),("disabled-text","disabled-bg")]:
        yield a,b,4.5

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--presets",type=Path,default=ROOT/"presets")
    args=cli.parse_args()
    issues=[]
    text=[]
    checks=0
    for name in NAMES:
        _,modes=read_preset(args.presets,name)
        for mode,values in modes.items():
            for fg,bg,target in pairs():
                ratio=contrast(values[fg],values[bg])
                checks+=1
                if target==4.5:
                    text.append(ratio)
                if ratio<target:
                    issues.append(f"{name}/{mode} {fg} on {bg}: {ratio:.3f} below {target}")
    print("\n".join(issues) if issues else f"OK: {checks} pairs, {len(text)} text checks, minimum text contrast {min(text):.3f}")
    return int(bool(issues))

if __name__ == "__main__":
    sys.exit(main())
