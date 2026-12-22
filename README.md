# SurgeLoonKit

按客户端、设备和功能整理的 Surge 与 Loon 模块库。仓库保存源文件和本地安装说明。手机与 Mac 仍从原配置目录加载，不会因 GitHub 上的提交自动更新。

## 常用入口

| 功能 | Surge | Loon |
| --- | --- | --- |
| B 站、高德、携程、去哪儿、航旅纵横、网易云音乐 | [App 广告净化 1.0.9](Surge/iOS/AppAds/) | [可选插件](Loon/Plugins/AppAds-Local-Loon.plugin) 和 [脚本](Loon/Scripts/) |
| 微信外链 | [通知版 2.3.0](Surge/iOS/WeChat/) | 暂无此版本 |
| 知乎、CSDN、掘金等外链 | [直跳模块](Surge/Shared/DirectLink/) | [直跳插件](Loon/Plugins/Direct-Link-Loon.plugin) |
| Yosei 蜂窝预连接、Mac 启动直连、个人设备接入 | [设备模板和还原步骤](Surge/Devices/) | — |
| 订阅管理和 Telegram 客户端跳转 | [Sub-Store](Surge/Shared/SubStore/) · [Telegram](Surge/Shared/Telegram/) | — |
| 定位备用规则 | [Reloc Anti-Snapback](Surge/Optional/Reloc/) | — |
| 其他已安装模块 | [按设备和启用状态查看](Surge/Installed/) | — |

## 安装

- **Surge**　下载需要的功能目录，把其中的模块和 JS 原名放进同一个 Surge 配置目录。可先放脚本，再启用模块。设备模板必须先在本机生成。
- **Loon**　[安装说明](Loon/)列出了插件、脚本和 V15 内置功能的对应关系。避免重复启用。
- **下载**　[下载完整 ZIP](https://github.com/zkkk-zz/SurgeLoonKit/archive/refs/heads/main.zip) 或克隆本仓库。公开文件无需登录，请勿在链接中添加访问令牌。

## 维护

主配置、节点与订阅凭据、证书、设备授权记录、日志和诊断工具保留在本机。第三方模块保留来源和远程脚本引用，脚本的可用性及内容取决于上游。仅启用自己了解并需要的模块。启用 HTTPS 解密后，客户端能读取所列主机上的请求与响应。

运行以下命令检查文件引用和 JavaScript 语法，需要 Python 3.9+ 和 Node.js。

~~~sh
python3 tools/check.py
~~~

此检查不会访问远程脚本、连接设备或修改运行配置。
