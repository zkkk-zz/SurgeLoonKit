"""Check local paths, JS syntax and template rendering without making network requests."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import re
import subprocess
from render_devices import ROOT, render

def js_check(paths):
    for path in paths:
        subprocess.run(["node", "--check", str(path)], check=True)

def check():
    with TemporaryDirectory() as work:
        dest = Path(work)
        sample = json.loads((ROOT/"Surge/Devices/settings.example.json").read_text(encoding="utf-8"))
        sample.update(MAC_IP="100.64.0.21", PHONE_IP="100.64.0.22",
                      DEVICE_STORE="sample.local.devices", TAILSCALE_HOST="sample-mac")
        render(sample, dest)
        devices = list(dest.rglob("*.sgmodule"))
        modules = [p for p in (ROOT/"Surge").rglob("*.sgmodule") if "templates" not in p.parts] + devices
        scripts = [p for p in (ROOT/"Surge").rglob("*.js") if "templates" not in p.parts] + list(dest.rglob("*.js"))
        used = set()
        external = set()
        for module in modules:
            text = module.read_text(encoding="utf-8")
            if not text.startswith("#!name") or "@@" in text:
                raise ValueError(f"模块头或参数有误 {module.name}")
            for ref in re.findall(r"(?i)script-path\s*=\s*([^,\s]+)", text):
                if ref.startswith("https://"):
                    external.add(ref)
                else:
                    target = module.parent/ref
                    if not target.is_file():
                        raise FileNotFoundError(target)
                    used.add(target)
        if set(scripts) != used:
            raise ValueError("Surge 本地脚本引用不一致")
        plugins = list((ROOT/"Loon/Plugins").glob("*.plugin"))
        loon = list((ROOT/"Loon/Scripts").glob("*.js"))
        refs = set()
        for p in plugins + list((ROOT/"Loon/Snippets").glob("*.txt")):
            text = p.read_text(encoding="utf-8")
            if "[Script]" not in text:
                raise ValueError(f"缺少 Script 段 {p.name}")
            refs.update(re.findall(r'script\("([^"]+\.js)"',text))
        if {p.name for p in loon} != refs:
            raise ValueError("Loon 本地脚本引用不一致")
        js_check(scripts+loon)
        print(f"Surge {len(modules)} modules, {len(scripts)} local scripts")
        print(f"Loon {len(plugins)} plugins, {len(loon)} local scripts")
        print(f"{len(external)} remote references preserved, no downloads performed")

if __name__=="__main__":
    check()
