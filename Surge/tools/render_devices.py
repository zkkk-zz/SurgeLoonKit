"""Render local module parameters with repository script URLs. No network access or activation."""
import ipaddress
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Devices"
OUTPUT = ROOT / ".local" / "Devices"


def render(settings, output):
    expected = set(json.loads((SOURCE / "settings.example.json").read_text(encoding="utf-8")))
    if set(settings) != expected:
        raise ValueError("请按 settings.example.json 提供全部参数")
    for key, value in settings.items():
        if not isinstance(value, str) or not value.strip() or value != value.strip():
            raise ValueError(f"{key} 不能为空或带有首尾空白")
        if key.endswith("_IP"):
            if ipaddress.ip_address(value) not in ipaddress.ip_network("100.64.0.0/10"):
                raise ValueError(f"{key} 必须是 Tailscale IPv4 地址")
        elif key.endswith("_NAME"):
            if not re.fullmatch(r"[\w .’()\-]{1,100}", value):
                raise ValueError(f"{key} 含有不能安全写入模块的字符")
        elif not re.fullmatch(r"[a-zA-Z0-9_.\-]{1,150}", value):
            raise ValueError(f"{key} 格式不正确")
    if settings["MAC_IP"] == settings["PHONE_IP"]:
        raise ValueError("手机和 Mac 的地址不能相同")
    source = SOURCE / "templates"
    for path in sorted(source.rglob("*")):
        if not path.is_file() or path.name.startswith("."):
            continue
        rel = path.relative_to(source)
        dest = output / rel.with_name(rel.name.removesuffix(".in"))
        text = path.read_text(encoding="utf-8")
        text = re.sub(r"@@([A-Z_]+)@@", lambda m: settings[m[1]], text)
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.is_symlink():
            raise ValueError("拒绝覆盖符号链接")
        dest.write_text(text, encoding="utf-8")
        dest.chmod(0o600)


if __name__ == "__main__":
    path = SOURCE / "settings.local.json"
    if not path.exists():
        raise SystemExit("请先在 Surge 目录中创建 Devices/settings.local.json")
    render(json.loads(path.read_text(encoding="utf-8")), OUTPUT)
    print("已生成 Surge 目录下的 .local/Devices，未改动正在使用的配置。")
