// Only observe the exact control connection. Always continue with the original rule set.
(() => {
function runWarmup(source, started) {
  const owner = source + started, active = 'Y4.active', policy = 'Yosei 专用流量';
  const record = [started], key = 'Y4.result.' + source;
  const slots = source === 'C' ? [0,3800,9200,15300,22200,29600,37600,46000,55500] :
    [2400,7200,13400,20200,27700,35400,43100,51100,59800];
  const current = () => $persistentStore.read(active) === owner;
  let ended = false, i = 0;
  const finish = () => {
    if (ended) return;
    ended = true;
    if (current()) $persistentStore.write('',active);
    $done({});
  };
  const valid = () => !ended && current() && Date.now() >= started && Date.now() - started < 69000;
  function step() {
    if (!valid() || i >= slots.length) return finish();
    const age = Date.now()-started;
    while (i+1<slots.length && slots[i+1]<=age) i++;
    const delay = Math.max(i?1800:0,slots[i++]-age);
    if (age+delay>62000) return finish();
    setTimeout(() => {
      if (!valid()) return finish();
      try {
        $httpAPI('POST','/v1/policies/test',{policy_names:[policy]},data=>{
          if (!valid()) return finish();
          const item=(data || {})[policy] || {};
          const path=['direct','derp','relay'].includes(item.path)?item.path:'unknown';
          const rtt=Number.isFinite(item.receive)?Math.round(item.receive):-1;
          record.push([Date.now()-started,path,rtt].join(','));
          if (!$persistentStore.write(record.join('|'),key)) return finish();
          if (path==='direct') {
            $persistentStore.write(String(Date.now()),'Y4.lastDirect');
            return finish();
          }
          step();
        });
      } catch (_) {finish();}
    },delay);
  }
  if (!valid()) return finish();
  setTimeout(finish,Math.max(1,69000-(Date.now()-started)));
  step();
}
  let released=false;
  const release=()=>{if (!released) {released=true; $done({matched:false});}};
  try {
    if (typeof $argument !== 'string' || !/^100\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test($argument)) return release();
    if (Number($request.destPort)!==7700 || $request.hostname!==$argument) return release();
  const now=Date.now(), active='Y4.active';
  const get=k=>$persistentStore.read(k)||'';
  const set=(k,v)=>$persistentStore.write(String(v),k);
  const fresh=(x,limit)=>Number(x)>0 && now>=Number(x) && now-Number(x)<limit;
  const interfaces=[($network.v4||{}).primaryInterface,($network.v6||{}).primaryInterface];
  const cell=!interfaces.includes('en0') && interfaces.some(n=>/^pdp_ip[0-9]+$/.test(n||''));
  const busy=()=>fresh(get(active).slice(1),70000);
    if (!cell) return release();
    if (fresh(get('Y4.lastConnect'),9000)) return release();
    set('Y4.lastConnect',now);
    if (busy() || fresh(get('Y4.lastDirect'),8000)) {
      set('Y4.gate',now+'|'+(busy()?'shared':'recent'));
      return release();
    }
    if (!set(active,'C'+now)) return release();
    set('Y4.result.C',now);
    set('Y4.gate',now+'|start');
    // The source is a fixed local function and a numeric clock value only.
    setTimeout(release,45);
    $httpAPI('POST','/v1/scripting/evaluate',{
      mock_type:'event', timeout:75, script_text:'('+runWarmup.toString()+')("C",'+now+')'
    },release);
  } catch (_) {release();}
})();
