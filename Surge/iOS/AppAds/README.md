# App 广告净化 · SurgeLoonKit 1.0.9  |  Surge iPhone

使用 URL 安装后，模块及脚本从仓库下载，在设备上处理请求。迁移时请核对原有开关，避免同时启用新旧版本。

B 站开屏、首页、播放、暂停及评论过滤同时支持默认 HTTPS 地址和显式带 `:443` 的地址。B 站响应超过 4 MiB 或 gRPC 内的 gzip 消息解压后超过 8 MiB 时原样放行，不增加或清除异常计数。携程和去哪儿的脚本分别处理各自的广告接口。

## B 站开屏

开启 B 站过滤时，Surge 在本机为 `app.bilibili.com` 的 `/x/v2/splash/list` 和 `/x/v2/splash/show` 返回空广告列表和展示计划。需要开启重写与 MitM。启动图和活动接口保留原有处理方式，首页推荐、播放、暂停和评论规则不变。

这两个接口命中本地响应后，脚本不会看到上游的新数据。手机已有的缓存或新增接口仍可能显示广告。将模块参数 `Bili` 设为 `0` 可同时关闭本地开屏响应和其他 B 站过滤。

## 网易云音乐开屏

`Music=1` 只新增 `interface3.music.163.com` 一台 HTTPS 解密主机。Surge 能看到此主机的其他 HTTPS 请求，可能涉及登录态和听歌信息。本项不开启抓包，不使用脚本保存正文。

- HTTPS 只匹配 `/xeapi/ad/loading/get` 和 `/xeapi/ad/loading/bidget`，兼容相同路径的 `api`、`eapi` 和 `xapi` 前缀。匹配后在手机本地返回空对象。搜索、播放、登录、会员和其他 HTTPS 接口不改写。
- 同一主机的明文 HTTP 广告接口继续返回空对象。精确拦截 `iadmusicmatvideo.music.126.net`、`iadmat.nosdn.127.net`、`iadmatapk.nosdn.127.net`。后两台素材主机也可能由其他网易应用使用。
- 将 `Music` 改成 `0` 可同时关闭本模块的网易云过滤并移除对应解密主机。其他规则集独立生效。这些静态规则不参与脚本异常计数，也不会删除 App 已经保存的开屏素材。离线仍可能显示旧广告。

## 开关

打开 Surge 的「模块」，进入「App 广告净化 · SurgeLoonKit」的参数设置。每项只填 `1` 或 `0`，保存后生效。默认全部是 `1`。设为 `0` 会关闭相应 App 的脚本和拦截，并从本模块的解密列表移除该 App 的主机。其他模块若另有相同主机，仍可能解密。
只想关提醒和检测时，将 `Monitor` 设为 `0`，六款 App 的过滤不变。模块开启时保持上游证书校验。

| App | 参数 | 过滤范围 | HTTPS 主机 |
| --- | --- | --- | --- |
| B站 | `Bili` | 开屏、首页推荐、播放页、暂停面板及评论中的已知广告 | `app.bilibili.com`、`api.bilibili.com`、`grpc.biliapi.net` |
| 高德 | `Amap` | 实时开屏 | `amap-aos-info-nogw.amap.com` |
| 携程 | `Ctrip` | tripAds 各广告位的素材 | `m.ctrip.com` |
| 去哪儿 | `Qunar` | 启动广告和倒计时 | `qcweb.qunar.com` |
| 航旅纵横 | `Ume` | 启动广告和首页推广，保留「本地出行」 | `umestartup.umetrip.com`、`umehome.umetrip.com`、`opactivity.umetrip.com`、`activity.umetrip.com`、`sns.umetrip.com` |
| 网易云音乐 | `Music` | 开屏接口、明文广告请求和广告素材 | `interface3.music.163.com` |

## 自动检测

- 默认开启。只在所选 App 的匹配请求经过时检查，不定时联网、不上传样本，也不会自动改写规则或增加解密主机。
- 同一检测项连续 3 次出现相同异常才发本地通知。正常样本会清零对应的连续计数。同一 App 同类异常在 24 小时内最多提醒一次。系统需允许通知。
- 检查包括部分接口结构变化、解析失败、过滤后仍有明确广告标记，以及高德开屏路径变体。新域名、未匹配的新接口、本地缓存和原生推广可能无法发现。未匹配或无法解析的内容照常放行。
- 检测只保留本机计数、异常类别和上次提醒时间，不保存网址或请求、响应正文。收到提醒后，核对相关页面是否正常。如果影响功能，先只关对应 App，保留其他过滤。
- HTTPS 解密会覆盖表内主机的其他请求，可能涉及登录态、位置、订单或行程。脚本只修改指定广告接口。航旅纵横的 `sns.umetrip.com` 仅处理业务编号 `1000019` 中识别出的广告。通用域名规则和其他模块独立生效。

## 安装

- 通过[模块地址](https://raw.githubusercontent.com/zkkk-zz/SurgeLoonKit/main/Surge/iOS/AppAds/AppAds-Local.sgmodule)安装或更新同名模块。确认六个脚本资源已就绪，无需手工复制 JS。请勿同时启用重复版本。

[Surge 模块和参数说明](https://manual.nssurge.com/profile/module.html)
