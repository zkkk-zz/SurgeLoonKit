// 网易云音乐开屏 · Loon 请求阶段本地响应
(function () {
  'use strict';
  try {
    const plugin = typeof $argument !== 'undefined' && $argument && typeof $argument === 'object';
    const enabled = plugin ? $argument.Music !== false && $argument.Music !== 'false'
      : $persistentStore.read('appads.v1.switch.Music') !== 'off';
    const matches = /^(?:https:\/\/interface3\.music\.163\.com(?::443)?\/(?:xe|e|x)?api\/ad\/loading\/(?:get|bidget)\/?(?:\?|$)|http:\/\/interface3\.music\.163\.com(?::80)?\/(?:xe|e|x)?api\/ad(?:\/|\?|$))/i;
    if (!enabled || !matches.test(String($request.url || ''))) return $done({});
  } catch (_) {
    return $done({});
  }
  $done({response: {
    status: 200,
    headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'},
    body: '{}'
  }});
})();
