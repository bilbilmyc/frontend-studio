"""Write one portable Studio CSS file to a new project path. Never overwrite."""
import sys
sys.dont_write_bytecode = True
import argparse
from pathlib import Path
from check_tokens import NAMES, ROOT, read_preset

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--preset",required=True,choices=NAMES)
    cli.add_argument("--out",required=True,type=Path)
    cli.add_argument("--tokens-only",action="store_true")
    args=cli.parse_args()
    if args.out.suffix.lower() != ".css":
        cli.error("--out must end in .css")
    if ROOT.parent in args.out.resolve().parents:
        cli.error("Choose a project path outside this skill")
    read_preset(ROOT/"presets",args.preset)
    parts=[ROOT/"presets"/args.preset/"tokens.css"]
    if not args.tokens_only:
        parts.extend([ROOT/"base.css",ROOT/"layouts.css",ROOT/"components.css",ROOT/"options.css"])
        finish=parts[0].with_name("finish.css")
        if finish.is_file():
            parts.append(finish)
    body="\n\n".join(p.read_text(encoding="utf-8").strip() for p in parts)+"\n"
    args.out.parent.mkdir(parents=True,exist_ok=True)
    try:
        with args.out.open("x",encoding="utf-8",newline="\n") as f:
            f.write(body)
    except FileExistsError:
        cli.error("Destination exists. Compare against a new file before merging.")
    print(str(args.out.resolve()))

if __name__ == "__main__":
    main()
