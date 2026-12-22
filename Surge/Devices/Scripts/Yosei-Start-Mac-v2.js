// This worker is a fixed local function. It gets no request data or external script.
(() => {
  function worker() {
    const key = 'ysStartMac2', policy = 'Yosei Mac 专用流量', label = 'YoseiMac2';
    const current = () => ($persistentStore.read(key) || '').split('|')[0];
    const started = Number(current());
    if (!started || Date.now() < started || Date.now() - started > 4000) return $done({});
    const slots = [0,4300,10200,16900,23600,30900,38200,45700,53500];
    const record = [started];
    let index = 0, ended = false;
    const finish = () => {
      if (!ended) { ended = true; $done({}); }
    };
    const valid = () => !ended && Date.now() >= started && Date.now() - started < 69000 && current() === String(started);
    const next = () => {
      if (!valid() || index >= slots.length) return finish();
      const elapsed = Date.now() - started;
      // Skip missed slots instead of issuing a burst after a slow probe.
      while (index + 1 < slots.length && slots[index + 1] <= elapsed) ++index;
      const wait = Math.max(index ? 1800 : 0, slots[index++] - elapsed);
      if (elapsed + wait > 62000) return finish();
      setTimeout(() => {
        if (!valid()) return finish();
        try {
          $httpAPI('POST', '/v1/policies/test', {policy_names:[policy]}, data => {
            if (!valid()) return finish();
            const item = (data || {})[policy] || {};
            const path = ['direct','derp','relay'].includes(item.path) ? item.path : 'unknown';
            const ms = Number.isFinite(item.receive) ? Math.round(item.receive) : -1;
            record.push([Date.now()-started, path, ms].join(','));
            if (!$persistentStore.write(record.join('|'), key)) return finish();
            console.log(label + ' ' + path + ' ' + ms + 'ms');
            if (path === 'direct') return finish();
            next();
          });
        } catch (_) {finish();}
      },wait);
    };
    setTimeout(finish, Math.max(1,69000 - (Date.now()-started)));
    next();
  }
  let ended = false;
  const release = () => {
    if (!ended) { ended = true; $done({matched:false}); }
  };
  const key = 'ysStartMac2';
  try {
    if (typeof $argument !== 'string' || !/^100\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test($argument)) return release();
    if (Number($request.destPort)!==7700 || !['127.0.0.1',$argument].includes($request.hostname)) return release();
    const previous = ($persistentStore.read(key) || '').split('|');
    const now = Date.now(), age = now - Number(previous[0]);
    const complete = previous.some(item => item.includes(',direct,'));
    if (Number(previous[0]) && age >= 0 && age < (complete ? 10000 : 70000)) return release();
    if (!$persistentStore.write(String(now),key)) return release();
    // The TCP decision always falls through to the original Surge access rules.
    setTimeout(release,45);
    $httpAPI('POST','/v1/scripting/evaluate',{
      mock_type:'event', timeout:75, script_text:'('+worker.toString()+')()'
    },release);
  } catch (_) {release();}
})();
