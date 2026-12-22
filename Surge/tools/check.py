"""Check local paths, JS syntax and template rendering without making network requests."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import re
import subprocess
from render_devices import OUTPUT, ROOT, render

def source_files(pattern):
    return [
        path for path in ROOT.rglob(pattern)
        if "templates" not in path.relative_to(ROOT).parts and OUTPUT not in path.parents
    ]


def js_check(paths):
    for path in paths:
        subprocess.run(["node", "--check", str(path)], check=True)

def check():
    with TemporaryDirectory() as work:
        dest = Path(work)
        sample = json.loads((ROOT/"Devices/settings.example.json").read_text(encoding="utf-8"))
        sample.update(MAC_IP="100.64.0.21", PHONE_IP="100.64.0.22",
                      DEVICE_STORE="sample.local.devices", TAILSCALE_HOST="sample-mac")
        render(sample, dest)
        devices = list(dest.rglob("*.sgmodule"))
        modules = source_files("*.sgmodule") + devices
        scripts = source_files("*.js") + list(dest.rglob("*.js"))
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
        js_check(scripts)
        print(f"Surge {len(modules)} modules, {len(scripts)} local scripts")
        print(f"{len(external)} remote references preserved, no downloads performed")

if __name__=="__main__":
    check()
