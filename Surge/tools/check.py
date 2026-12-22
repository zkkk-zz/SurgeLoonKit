"""Check repository URLs, JS syntax and template rendering without making network requests."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import re
import subprocess
from render_devices import OUTPUT, ROOT, render

BASE = "https://raw.githubusercontent.com/zkkk-zz/SurgeLoonKit/"
DEVICE_REVISION = "a53afa10d75c9f67e257348057ede1282a615489"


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
        expected = {}
        for script in scripts:
            revision = DEVICE_REVISION if script.name == "PersonalDevices.js" else "main"
            url = BASE + revision + "/Surge/" + script.relative_to(ROOT).as_posix()
            expected[url] = script
        used = set()
        external = set()
        for module in modules:
            text = module.read_text(encoding="utf-8")
            if not text.startswith("#!name") or "@@" in text:
                raise ValueError(f"模块头或参数有误 {module.name}")
            for ref in re.findall(r"(?i)script-path\s*=\s*([^,\s]+)", text):
                if ref in expected:
                    used.add(ref)
                elif ref.startswith("https://") and not ref.startswith(BASE):
                    external.add(ref)
                else:
                    raise ValueError(f"未识别的脚本路径 {module.name}")
        if set(expected) != used:
            raise ValueError("Surge 仓库脚本引用不一致")
        js_check(scripts)
        print(f"Surge {len(modules)} modules, {len(scripts)} repository scripts")
        print(f"{len(external)} upstream URLs preserved, no downloads performed")

if __name__=="__main__":
    check()
