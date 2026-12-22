// App 广告净化 · 本地 1.0.2
(function(){
'use strict';
// Local counters. Keys are fixed app/endpoint names. Never keep a URL or payload.
const arg=typeof $argument==='undefined'?null:$argument;
const plugin=!!arg && typeof arg==='object';
const app='Qunar', display='去哪儿', port='loon';
const get=(key)=>{try{return $persistentStore.read(key)||'';}catch(_){return '';}};
const pref='appads.v1.';
const standardLoon=port==='loon'&&!plugin;
if(standardLoon&&get(pref+'switch.'+app)==='off')return $done({});
const monitor=standardLoon?get(pref+'switch.Monitor')!=='off':
  plugin?(arg.Monitor!==false&&arg.Monitor!=='false'&&arg.Monitor!==0):!/(?:^|&)monitor=(?:0|false)(?:&|$)/i.test(String(arg||''));
let endpoint='',reason='',counted=false;
function observe(id){if(monitor)endpoint=id;}
function flag(why){if(monitor&&!reason)reason=why;}
function report(){
 if(!monitor||!endpoint||counted)return;
 counted=true;
 try{
  const key=pref+'hits.'+app+'.'+endpoint;
  const saved=get(key);
  if(!reason){if(saved)$persistentStore.write(undefined,key);return;}
  const prev=saved.split('/'),n=prev[0]===reason?Math.min(3,(Number(prev[1])||0)+1):1;
  if(saved!==reason+'/'+n)$persistentStore.write(reason+'/'+n,key);
  if(n<3)return;
  const daykey=pref+'last.'+app+'.'+reason,now=Date.now(),last=Number(get(daykey))||0;
  if(last>0&&now-last>=0&&now-last<86400000)return;
  if(typeof $notification==='undefined'||typeof $notification.post!=='function')return;
  const cause={shape:'接口格式有变化',parse:'响应无法解析',residual:'仍有广告标记',path:'出现新的开屏路径'};
  if($persistentStore.write(String(now),daykey)===false)return;
  try{$notification.post('App 广告净化 · '+display, cause[reason]||'需要检查过滤规则','同一接口连续 3 次异常。请检查实际显示，必要时单独关闭该 App 的过滤。');}
  catch(_){$persistentStore.write(last?String(last):'0',daykey);}
 }catch(_){}
}
function complete(answer){try{report();}catch(_){}$done(answer||{});}

// 仅处理去哪儿导航中的广告设置。未识别的响应原样返回。
(function () {
  'use strict';
  const raw = $response.body;
  const url = ($request.url || '').split(/[?#]/, 1)[0];
  const status = Number($response.status || $response.statusCode || 200);
  const isQunar = /^https?:\/\/qcweb\.qunar\.com(?::443)?\/api\/package\/newapi\/nck\/nav\.qunar\/?$/i.test(url);
  if (!isQunar || typeof raw!=='string' || !raw || raw.length>2097152 || status!==200)return complete({});
  observe('ads');
  const dict = x => x && typeof x === 'object' && !Array.isArray(x);
  let result = {};
  try {
    // Preserve numeric literals even when the server sends IDs outside the safe integer range.
    const marker = '__travel_local_num_v1_';
    if (raw.indexOf(marker) !== -1) return;
    const saved = [];
    const mask = raw.replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g, tok => {
      if (tok[0] === '"' || tok.length < 16) return tok;
      return '"' + marker + (saved.push(tok)-1) + '"';
    });
    const obj = JSON.parse(mask);
    if(!dict(obj)){flag('shape');return;}
    if((typeof obj.code==='number'&&obj.code!==0&&obj.code!==200)||obj.error){endpoint='';return;}
    if(obj.ad!=null && !dict(obj.ad))flag('shape');
    if(!obj.ad && (obj.ads||obj.adInfo||obj.splashAd))flag('residual');
    let n = 0;
    if (dict(obj.ad)) {
      const ad = obj.ad;
      if (!['shown','adsec','adurl'].every(k => Object.prototype.hasOwnProperty.call(ad,k))){if(Object.keys(ad).length)flag('shape');return;}
      if (typeof ad.adurl !== 'string' || !['boolean','number','string'].includes(typeof ad.shown) || !['number','string'].includes(typeof ad.adsec)){flag('shape');return;}
      const off=v => typeof v === 'boolean' ? false : typeof v === 'string' ? (/^(?:true|false)$/i.test(v) ? 'false' : '0') : 0;
      const updates={shown:off(ad.shown),adsec:off(ad.adsec),adurl:''};
      for (const k of Object.keys(updates)) if(ad[k]!==updates[k]) {ad[k]=updates[k];n++;}
    }
    if(monitor&&(obj.splashAd||obj.adInfo||(obj.ad&&(obj.ad.adImage||obj.ad.adImageUrl||obj.ad.adVideo))))flag('residual');
    if (n > 0) {
      const body=JSON.stringify(obj).replace(/"__travel_local_num_v1_(\d+)"/g,(s,i)=>saved[i] || s);
      JSON.parse(body);
      result={body};
    }
    console.log('TravelAdsV2 '+app+' changed='+n);
  } catch (_) {
    flag('parse');
    result={};
  } finally {
    complete(result);
  }
})();
})();
