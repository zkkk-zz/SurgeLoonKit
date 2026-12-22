// App 广告净化 · 本地 1.0.2
(function(){
'use strict';
// Local counters. Keys are fixed app/endpoint names. Never keep a URL or payload.
const arg=typeof $argument==='undefined'?null:$argument;
const plugin=!!arg && typeof arg==='object';
const app='Bili', display='B站', port='loon';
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

// BiliLocalClean for Loon 1.4 | Local, no recording or network calls.
// Bound to the selected JSON and unary gRPC paths by the companion profile.
(function () {
  'use strict';
  const u = /^https:\/\/(app\.bilibili\.com|api\.bilibili\.com|grpc\.biliapi\.net)(?::443)?(\/[^?#]*)/i.exec(String($request.url || ''));
  if (!u) return complete({});
  const host = u[1].toLowerCase(), path = u[2];
  const binary = path.indexOf('/bilibili.') === 0;
  if (binary && host === 'api.bilibili.com') return complete({});
  // Reply locally to the pause-ad RPC only. One empty uncompressed message.
  if (path === '/bilibili.app.viewunite.v1.View/PlayPause') {
    if (typeof $response !== 'undefined' && $response) return complete({});
    return complete({response:{status:200,headers:{'content-type':'application/grpc','grpc-status':'0'},body:new Uint8Array(5)}});
  }
  if (typeof $response === 'undefined' || !$response || Number($response.status)!==200) return complete({});
  const raw = $response.body;
  const on = x => x === true || x === 1 || x === '1';
  const promo = i => !!i && (on(i.is_ad) || on(i.ad_info && i.ad_info.is_ad)
    || /^cm(?:_|$)/.test(i.card_type||'') || /^(?:vertical_)?ad(?:_|$)/.test(i.card_goto||'')
    || i.goto === 'ad' || !!(i.ad_info && i.ad_info.ad_cb && i.ad_info.creative_id));
  let count=0;
  function del(o,k) {
    if (o && o[k] != null) { delete o[k]; count++; }
  }
  function empty(o,k) {
    if (Array.isArray(o[k]) && o[k].length) { count+=o[k].length; o[k]=[]; }
  }
  function keep(arr,check) {
    const out=arr.filter(x=>!check(x));
    count+=arr.length-out.length;
    return out;
  }
  function jsonResp(text) {
    if (typeof text!=='string' || !text || text.length>4194304) return;
    observe(path.includes('/feed/')?'feed':path.includes('/splash/')?'splash':path.includes('/reply')?'reply':'view');
    // Keep large numeric IDs and literals unchanged through the JS JSON round trip.
    const token='__BLOCAL_NUM_71b5_';
    if (text.indexOf(token)>=0) return;
    const nums=[];
    const safe=text.replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?/g, s=>{
      if (s[0]==='"' || s.length<16) return s;
      const k=nums.push(s)-1;
      return '"'+token+k+'__"';
    });
    const root=JSON.parse(safe);
    if(root&&typeof root.code==='number'&&root.code!==0){endpoint='';return;}
    if(!root || root.code!==0 || !root.data || typeof root.data!=='object'){if(root&&root.data!==null)flag('shape');return;}
    const d=root.data;
    if (path==='/x/v2/splash/list' || path==='/x/v2/splash/show') {
      if (Array.isArray(d.list)) d.list=keep(d.list,x=>promo(x)||!!(x&&x.ad_cb));
      empty(d,'show'); empty(d,'keep_ids');
    } else if (/^\/x\/v2\/splash\/(?:brand\/list|event\/list2)$/.test(path)) {
      for (const k of ['list','event_list','preload']) if (Array.isArray(d[k])) d[k]=keep(d[k],promo);
    } else if (/^\/x\/v2\/feed\/index(?:\/(?:relate\/)?story)?$/.test(path) || path==='/x/web-interface/wbi/index/top/feed/rcmd') {
      // Only the feed has mixed carousel rows. Keep organic slides and video IDs.
      function feedAd(x){
        if(!x||typeof x!=='object')return false;
        if(promo(x)||/^(?:ad|advertisement|sponsored|cm)$/i.test(x.type||'')||/^(?:ad|cm)_/i.test(x.goto||''))return true;
        if([x.badge,x.ad_label,x.badge_style&&x.badge_style.text].some(t=>typeof t==='string'&&/^(?:广告|商业推广|赞助广告)$/.test(t.trim())))return true;
        const ad=x.ad_info;
        if(!ad||typeof ad!=='object'||Array.isArray(ad)||ad.is_ad===false||ad.is_ad===0||ad.is_ad==='0')return false;
        function filled(a){return a!==undefined&&a!==null&&a!==false&&a!==0&&a!==''&&a!=='0'&&a!=='false'&&a!=='null'&&(typeof a!=='object'||Object.keys(a).length>0);}
        if(['creative_id','ad_id','ad_cb','creative_content','adver_id','ad_content','ad_material','advertiser_id'].some(k=>filled(ad[k])))return true;
        return x.card_type==='small_cover_v9' && !/^(?:av|vertical_av|bangumi|article|live|pgc)$/.test(x.card_goto||'') && Object.keys(ad).some(k=>k!=='is_ad'&&filled(ad[k]));
      }
      for (const k of ['items','item']) if(Array.isArray(d[k])){
        d[k]=keep(d[k],x=>{
          if(!x)return false;
          if(Array.isArray(x.banner_item)&&x.banner_item.length){
            x.banner_item=keep(x.banner_item,feedAd);
            if(!x.banner_item.length)return true;
            if(x.ad_info && /^(?:banner|banner_v\d+)$/.test(x.card_type||''))del(x,'ad_info');
            return false;
          }
          return feedAd(x);
        });
      }
    } else if (/^\/x\/v2\/reply(?:\/(?:main|reply|wbi\/main))?$/.test(path)) {
      del(d,'cm'); del(d,'ads');
      if (Array.isArray(d.subject_top_cards)) d.subject_top_cards=keep(d.subject_top_cards,i=>i&&(i.type===3||promo(i)));
    } else if (/^\/x\/v2\/view(?:\/(?:relate|detail))?$/.test(path)) {
      for (const k of ['cm','cms','cm_config','cm_under_player']) del(d,k);
      if (Array.isArray(d.relates)) d.relates=keep(d.relates,promo);
    }
    if(monitor && endpoint==='feed'){
      const batches=[d.items,d.item].filter(Array.isArray);
      if(!batches.length){if(Object.keys(d).length)flag('shape');}
      else {
        function suspect(v){
          if(!v||typeof v!=='object')return false;
          if(/^(?:ad|cm|sponsored|sponsor|commercial|advert|promotion_ad)(?:_|$)/i.test(String(v.card_type||''))||
            /^(?:ad|sponsored|commercial|advert|promo_ad)(?:_|$)/i.test(String(v.type||'')))return true;
          if([v.is_ad,v.is_sponsored,v.is_advert,v.is_commercial].some(on))return true;
          if([v.ad_tag,v.ad_mark,v.ad_badge,v.ad_label,v.badge,v.badge_style&&v.badge_style.text].some(t=>typeof t==='string'&&/^(?:广告|商业推广|赞助广告|Sponsored)$/i.test(t.trim())))return true;
          return ['ad_info_v2','ad_info_v3','ad_card_info','ad_data','ad_material','ad_extra','cm_info','ad_card'].some(k=>{
           const z=v[k];return z&&typeof z==='object'&&(on(z.is_ad)||!!(z.ad_cb||z.creative_id||z.ad_id));
          });
        }
        if(batches.some(a=>a.some(v=>suspect(v)||(v&&Array.isArray(v.banner_item)&&v.banner_item.some(suspect)))))flag('residual');
      }
    }
    if(monitor&&endpoint==='splash'&&Array.isArray(d.list)&&d.list.some(x=>x&&x.ad_info_v2&&x.ad_info_v2.creative_id))flag('residual');
    if (count) return JSON.stringify(root).replace(/"__BLOCAL_NUM_71b5_(\d+)__"/g,(s,i)=>nums[+i]||s);
  }
  // Preserve every unmodified protobuf field as the original wire bytes.
  function need(ok){if(!ok) throw new Error('unrecognized frame');}
  function vi(x) {
    const arr=[];
    while (x>=128) {arr.push((x&127)|128);x=Math.floor(x/128);}
    arr.push(x);return new Uint8Array(arr);
  }
  function join(parts) {
    const size=parts.reduce((n,p)=>n+p.length,0);
    need(size<=8*1024*1024);
    const b=new Uint8Array(size);let i=0;
    for (const p of parts){b.set(p,i);i+=p.length;}
    return b;
  }
  function fields(b) {
    let i=0; const a=[];
    function num() {
      let n=0, scale=1;
      for(let j=0;j<10;j++) {
        need(i<b.length);const v=b[i++];n+=(v&127)*scale;if(v<128)return n;scale*=128;
      }
      throw new Error('length');
    }
    while(i<b.length) {
      need(a.length<20000);
      const from=i, k=num(), numId=Math.floor(k/8), wire=k%8, afterKey=i;
      need(numId>0 && numId<536870912);
      let v;
      if(wire===0)v=num();
      else if(wire===2) {const n=num();need(n<=b.length-i);v=b.subarray(i,i+n);i+=n;}
      else if(wire===1||wire===5)i+=wire===1?8:4;
      else throw new Error('unknown wire type');
      need(i<=b.length);
      a.push({id:numId,w:wire,v:v,raw:b.subarray(from,i),key:b.subarray(from,afterKey)});
    }
    return a;
  }
  function edit(b,plan) {
    let dirty=false; const parts=[];
    for(const f of fields(b)) {
      const fn=plan[f.id];
      if (f.w!==2 || !fn) {parts.push(f.raw);continue;}
      const next=fn(f.v);
      if(next===null) {dirty=true;count++;}
      else if(next===f.v) parts.push(f.raw);
      else {dirty=true;parts.push(f.key,vi(next.length),next);}
    }
    return dirty?join(parts):b;
  }
  const drop=()=>null;
  const nested=plan=>b=>edit(b,plan);
  const adCard=b=>fields(b).some(f=>f.id===1&&f.w===0&&f.v===5 || f.w===2&&(f.id===6||f.id===11)&&f.v.length)?null:b;
  const topCard=b=>fields(b).some(f=>f.id===1&&f.w===0&&f.v===3)?null:b;
  const relateModule=nested({22:nested({1:adCard})});
  const intro=nested({2:relateModule});
  const tabs=nested({1:nested({2:intro})});
  const oldCard=b=>fields(b).some(f=>f.id===28&&f.w===2&&f.v.length)?null:b;
  function fragment(b) {
    const f=fields(b).find(x=>x.id===1&&x.w===2);
    return f && fields(f.v).some(x=>x.id===3&&x.w===0&&x.v===1)?null:b;
  }
  function message(b) {
    switch(path) {
      case '/bilibili.app.playerunite.v1.Player/PlayViewUnite':
        return edit(b,{9:nested({2:drop}),10:nested({1:fragment})});
      case '/bilibili.app.viewunite.v1.View/View':return edit(b,{5:tabs,7:drop});
      case '/bilibili.app.viewunite.v1.View/AIRelateAsync':return edit(b,{1:drop,2:nested({1:relateModule})});
      case '/bilibili.app.viewunite.v1.View/RelatesFeed':return edit(b,{1:adCard});
      case '/bilibili.app.view.v1.View/View':return edit(b,{10:oldCard,30:drop,31:drop,41:drop,48:drop});
      case '/bilibili.app.view.v1.View/RelatesFeed':
      case '/bilibili.app.view.v1.View/PlayerRelates':return edit(b,{1:oldCard});
      case '/bilibili.main.community.reply.v1.Reply/MainList':return edit(b,{11:drop,28:topCard});
      default:return b;
    }
  }
  function contains(b,s) {
    outer:for(let i=0;i+s.length<=b.length;i++) {
      for(let j=0;j<s.length;j++)if(b[i+j]!==s.charCodeAt(j))continue outer;
      return true;
    }
    return false;
  }
  function grpc(b) {
    // A skipped sample is neither a parse failure nor a clean observation.
    if (b && b.length>4194304) return;
    observe(path.includes('Reply/')?'comments':path.endsWith('/PlayViewUnite')?'play':'player');
    if (!ArrayBuffer.isView(b) || b.BYTES_PER_ELEMENT!==1 || b.length<5) {flag('parse');return;}
    b=new Uint8Array(b);
    const n=new DataView(b.buffer).getUint32(1,false);
    need(b[0]<=1 && n===b.length-5);
    let payload=b.subarray(5);
    if(b[0]===1){
      need(payload[0]===31&&payload[1]===139);
      // A gzip trailer carries the expected uncompressed size (little-endian).
      need(payload.length>=18);
      if (new DataView(payload.buffer,payload.byteOffset,payload.length).getUint32(payload.length-4,true)>8388608) {endpoint='';return;}
      need(typeof $utils!=='undefined' && typeof $utils.ungzip==='function');
      payload=$utils.ungzip(new Uint8Array(payload));
      need(payload);
      if (payload.length>8388608) {endpoint='';return;}
    }
    const changed=message(payload);
    if(monitor&&contains(changed,'cm.bilibili.com'))flag('residual');
    if(changed===payload || !count)return;
    // A unary gRPC message may be sent uncompressed even if gzip was negotiated.
    const header=new Uint8Array(5);
    new DataView(header.buffer).setUint32(1,changed.length,false);
    return join([header,changed]);
  }
  function header(h,key) {
    const k=Object.keys(h||{}).find(x=>x.toLowerCase()===key);
    return k===undefined?'':String(h[k]);
  }
  let result={};
  try {
    const hdr=$response.headers||{};
    if (binary) {
      const type=header(hdr,'content-type');
      const status=header(hdr,'grpc-status'), trailer=header($response.h2_trailers,'grpc-status');
      if ((!type || /^application\/grpc(?:\+proto)?(?:;|$)/i.test(type)) &&
          (!status || status==='0') && (!trailer || trailer==='0')) {
        const out=grpc(raw);
        // Loon fixes HTTP length/encoding on replacement. Preserve server status and trailers.
        if (out!==undefined) result={body:out};
      }
    } else {
      const out=jsonResp(raw);
      if (out!==undefined) result={body:out};
    }
  } catch (_) { flag('parse');result={}; }
  complete(result);
})();
})();
