# Loon 安装说明

脚本由 Loon 从仓库下载，在设备上执行。首次使用前确认资源已下载。[Scripts](Scripts/) 保存源代码，无需把文件放进 iCloud。仓库不含私人主配置。

| 使用场景 | 做法 |
| --- | --- |
| 已使用 V15 | V15 已内置外链直跳和广告处理，使用仓库引用版 V15 主配置，首次从本地版升级需更换配置。无需同时启用这里的两个插件。 |
| 其他配置需要广告净化 | 导入 [AppAds-Local-Loon.plugin](https://raw.githubusercontent.com/zkkk-zz/SurgeLoonKit/main/Loon/Plugins/AppAds-Local-Loon.plugin)，使用插件参数控制六款 App 及异常检测。依赖 7 个过滤脚本。 |
| 其他配置需要外链直跳 | 导入 [Direct-Link-Loon.plugin](https://raw.githubusercontent.com/zkkk-zz/SurgeLoonKit/main/Loon/Plugins/Direct-Link-Loon.plugin)。它从原 V15 的单条请求规则及对应主机提取，依赖 Direct-Link-Loon-v1.js。 |
| V15 手动开关 | [控制脚本](Scripts/AppAds-Control-Loon-v1.js)与[对应的 8 个操作](Snippets/V15-Control.txt)配套。操作片段仅用于 V15 内置方式，独立插件有自己的参数。 |

这些文件按 Loon 语法组织。独立外链插件只做了离线检查，未导入手机。开启 HTTPS 解密前请核对插件的 Mitm 主机列表。若更换主配置，请先确认里面没有重复规则。

## 离线检查

在 `Loon/` 目录运行 `python3 tools/check.py`。需要 Python 3.9+ 和 Node.js。检查包括 [插件](Plugins/) 和 [控制片段](Snippets/) 的仓库脚本地址及 JavaScript 语法，不连接设备或更改配置。
