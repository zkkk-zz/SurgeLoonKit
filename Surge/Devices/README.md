# Yosei 与个人设备

设备名称、Tailscale 地址、节点主机名和本地授权存储键都从上传副本中移除。带有 .in 后缀的文件是模板，请先还原。仓库里的脚本不会申请访问权限、安装证书或建立 Tailscale 连接。

模块只在本机填入设备信息，JS 从仓库下载。设备地址、节点名和存储键经 `argument` 在运行时传入，不拼入下载地址。个人设备准入脚本固定到提交 [a53afa1](https://github.com/zkkk-zz/SurgeLoonKit/commit/a53afa10d75c9f67e257348057ede1282a615489)。审核新版后再同时更新模板 URL 和 `tools/check.py` 中的版本。

## 还原

在 `Surge/` 目录操作。将示例复制为本地参数文件，参照下表填入本机值。不要把该文件加入版本控制。

~~~sh
cp -n Devices/settings.example.json Devices/settings.local.json
~~~

| 字段 | 应填内容 |
| --- | --- |
| MAC_NAME、PHONE_NAME | 原模块的 DEVICE_NAME 条件中的设备名称 |
| MAC_IP、PHONE_IP | 两端各自的 Tailscale IPv4 地址 |
| DEVICE_STORE | 原个人设备脚本使用的本地存储键名。不要填密钥、设备授权内容或控制密码。 |
| TAILSCALE_HOST | Mac 在现有 Tailscale 策略中报告的主机名 |

~~~sh
python3 tools/render_devices.py
~~~

输出在 Surge 目录内的 `.local/Devices/` 下，生成操作不会改动正在运行的配置。

- **iOS/Yosei**　使用生成的模块，确认两个脚本都已下载，依赖既有的「Yosei 专用流量」策略。
- **macOS/Yosei**　使用生成的模块，确认启动脚本已下载，依赖「Yosei Mac 专用流量」策略。
- **macOS/PersonalDevices**　需要 Mac 本机已有且有效的授权记录、现有私网策略和访问控制规则。仅还原文件不会创建有效的设备授权。

请确认网络范围、端口及设备条件均符合自己的环境再启用。修改设备授权或策略后，应在本机重新核验。
