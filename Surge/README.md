# Surge 模块

按功能选择模块。可在 Surge 中使用下方模块地址安装，已有同名模块时只保留一份启用。JS 由 Surge 下载并在设备上运行，无需复制到配置目录。设备模板需在本机填入参数。

| 功能 | 文件与说明 |
| --- | --- |
| B 站、高德、携程、去哪儿、航旅纵横、网易云音乐 | [广告净化说明](iOS/AppAds/) · [模块地址](https://raw.githubusercontent.com/zkkk-zz/SurgeLoonKit/main/Surge/iOS/AppAds/AppAds-Local.sgmodule) |
| 微信外链 | [通知版说明](iOS/WeChat/) · [模块地址](https://raw.githubusercontent.com/zkkk-zz/SurgeLoonKit/main/Surge/iOS/WeChat/WXExternal-Local.sgmodule) |
| 知乎、CSDN、掘金等外链 | [外链直跳](Shared/DirectLink/) |
| 订阅管理与 Telegram 客户端跳转 | [Sub-Store](Shared/SubStore/) · [Telegram](Shared/Telegram/) |
| Yosei 蜂窝预连接、Mac 启动直连、个人设备接入 | [设备模板和还原步骤](Devices/) |
| 定位备用规则 | [Reloc Anti-Snapback](Optional/Reloc/) |
| 第三方模块 | [按设备和启用状态查看](Installed/) |

第三方模块保留原始远程脚本引用，内容和可用性取决于上游。请按需启用，开启 HTTPS 解密前先核对主机列表。

## 离线检查

在 `Surge/` 目录运行 `python3 tools/check.py`。需要 Python 3.9+ 和 Node.js。检查包括模板生成、仓库脚本地址及 JavaScript 语法，不连接设备或下载远程脚本。
