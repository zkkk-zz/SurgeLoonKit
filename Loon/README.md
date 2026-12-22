# Loon 安装说明

将 [Scripts](Scripts/) 里的脚本按原文件名放进 Loon 的 Scripts 目录。这里保留 V15 对应的 9 个脚本，没有包含私人主配置。

| 使用场景 | 做法 |
| --- | --- |
| 已使用 V15 | V15 已内置外链直跳和广告处理，更新对应 JS 即可。无需同时启用这里的两个插件。 |
| 其他配置需要广告净化 | 导入 [AppAds-Local-Loon.plugin](Plugins/AppAds-Local-Loon.plugin)，使用插件参数控制六款 App 及异常检测。依赖 7 个过滤脚本。 |
| 其他配置需要外链直跳 | 导入 [Direct-Link-Loon.plugin](Plugins/Direct-Link-Loon.plugin)。它从原 V15 的单条请求规则及对应主机提取，依赖 Direct-Link-Loon-v1.js。 |
| V15 手动开关 | [控制脚本](Scripts/AppAds-Control-Loon-v1.js)与[对应的 8 个操作](Snippets/V15-Control.txt)配套。操作片段仅用于 V15 内置方式，独立插件有自己的参数。 |

这些文件按 Loon 语法组织。独立外链插件只做了离线检查，未导入手机。开启 HTTPS 解密前请核对插件的 Mitm 主机列表。若更换主配置，请先确认里面没有重复规则。

## 离线检查

在 `Loon/` 目录运行 `python3 tools/check.py`。需要 Python 3.9+ 和 Node.js。检查包括 [插件](Plugins/) 和 [控制片段](Snippets/) 的本地脚本引用及 JavaScript 语法，不连接设备或更改配置。
