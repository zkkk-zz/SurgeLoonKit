// Loon 外链直跳。只解析已配置的中转地址，不读取正文、不联网、不记录网址。
(function () {
  'use strict';
  const routes = {
    'link.zhihu.com/': ['target'],
    'link.csdn.net/': ['target'],
    'link.juejin.cn/': ['target'],
    'jianshu.com/go-wild': ['url'],
    'www.jianshu.com/go-wild': ['url'],
    'c.pc.qq.com/middlem.html': ['pfurl', 'url', 'tourl'],
    'c.pc.qq.com/ios.html': ['pfurl', 'url', 'tourl'],
    'c.pc.qq.com/pc.html': ['pfurl', 'url', 'tourl'],
    'c.pc.qq.com/index.html': ['pfurl', 'url', 'tourl'],
    'weibo.cn/sinaurl': ['u', 'toasturl', 'url']
  };

  function destination(value) {
    // Stop at the first absolute URL so its own query escapes survive.
    for (let i = 0; i < 2 && !/^https?:\/\//i.test(value); i++) {
      const decoded = decodeURIComponent(value);
      if (decoded === value) return;
      value = decoded;
    }
    if (/[\s\x00-\x1f\x7f\\<>"']|%(?![\da-f]{2})|%0[ad]|%00/i.test(value)) return;
    const m = /^https?:\/\/([a-z0-9.-]+)(?::(\d{1,5}))?(?:[/?#]|$)/i.exec(value);
    if (!m || m[1].length > 253 || (m[2] && (+m[2] < 1 || +m[2] > 65535))) return;
    const labels = m[1].split('.');
    if (labels.length < 2 || !/^[a-z]/i.test(labels[labels.length - 1])) return;
    if (!labels.every(s => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(s))) return;
    // Encode non-ASCII path and query characters only, preserving existing %XX.
    return value.replace(/[^\x00-\x7f]+/g, s => encodeURIComponent(s));
  }

  function resolve(req) {
    if (req.method && !/^(GET|HEAD)$/i.test(req.method)) return;
    const url = req.url;
    if (typeof url !== 'string' || url.length > 16384) return;
    const match = /^https?:\/\/([a-z0-9.-]+)(\/[^?#]*)\?([^#]*)/i.exec(url);
    if (!match) return;
    const keys = routes[match[1].toLowerCase() + match[2]];
    if (!keys) return;
    const pairs = match[3].split('&');
    for (const key of keys) {
      const values = pairs.filter(pair => pair.indexOf(key + '=') === 0);
      if (values.length > 1) return;
      if (!values.length) continue;
      const target = destination(values[0].slice(key.length + 1));
      if (target && target !== url) return target;
    }
  }

  let target;
  try { target = resolve($request); } catch (_) { /* Malformed escapes. */ }
  $done(target ? {response: {
    status: 302, headers: {Location: target, 'Cache-Control': 'no-store'}, body: ''
  }} : {});
})();
