"""Check Loon plugin and snippet references offline."""
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def check():
    plugins = list((ROOT / "Plugins").glob("*.plugin"))
    snippets = list((ROOT / "Snippets").glob("*.txt"))
    scripts = list((ROOT / "Scripts").glob("*.js"))
    if not plugins or not scripts:
        raise ValueError("缺少 Loon 插件或脚本")
    refs = set()
    for path in plugins + snippets:
        text = path.read_text(encoding="utf-8")
        if "[Script]" not in text:
            raise ValueError(f"缺少 Script 段 {path.name}")
        refs.update(re.findall(r'script\("([^"]+\.js)"', text))
    base = "https://raw.githubusercontent.com/zkkk-zz/SurgeLoonKit/main/Loon/Scripts/"
    names = {base + p.name for p in scripts}
    if names != refs:
        raise ValueError(f"脚本缺失 {sorted(refs - names)}，未引用 {sorted(names - refs)}")
    for path in scripts:
        subprocess.run(["node", "--check", str(path)], check=True)
    print(f"Loon {len(plugins)} plugins, {len(scripts)} repository scripts")


if __name__ == "__main__":
    check()
