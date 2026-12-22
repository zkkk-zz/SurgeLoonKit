// App 广告净化 · 本地 1.0
(function(){
'use strict';
// Local counters. Keys are fixed app/endpoint names. Never keep a URL or payload.
const arg=typeof $argument==='undefined'?null:$argument;
const plugin=!!arg && typeof arg==='object';
const app='Ume', display='航旅纵横', port='surge';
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
  if(!reason){if(saved)$persistentStore.write('',''+key);return;}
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

// 航旅纵横 iOS。只在指定业务响应中处理有明确标记的广告，未匹配内容保持原样。
(function(){
'use strict';
let result={};
try{
 const m=($request.url||'').match(/^https:\/\/(umestartup|umehome|opactivity|activity)\.umetrip\.com(?::443)?\/gateway\/api\/umetrip\/native(?:$|\?)/i);
 if(!m||Number($response.status||$response.statusCode||200)!==200)return;
 function get(h,k){h=h||{};return String(h[Object.keys(h).find(n=>n.toLowerCase()===k)]||'').trim();}
 const h=m[1].toLowerCase(),r=get($request.headers,'rpid');
 const allow={umestartup:['1000028','1425001'],umehome:['1000002'],opactivity:['1000029'],activity:['1011058','1011060']};
 if(!allow[h].includes(r))return;
 observe('u'+r);
 if(get($request.headers,'content-serialize').toLowerCase()!=='pb'){flag('shape');return;}
 const ser=get($response.headers,'content-serialize');
 if(ser&&ser.toLowerCase()!=='pb'){flag('shape');return;}
 const data=new Uint8Array($response.body);
 if(!data.length||data.length>1800000||(data[0]===31&&data[1]===139)){flag('parse');return;}
// Handle length-delimited protobuf messages. Unmodified fields retain their original bytes.
function parse(a,budget){
 let p=0;
 function vi(skip){
  let v=0,m=1;
  for(let i=0;p<a.length&&i<(skip?10:5);i++){
   const c=a[p++];if(!skip)v+=(c&127)*m;
   if(c<128){if(skip&&i===9&&c>1)break;return v;}
   m*=128;
  }
  throw Error('invalid varint');
 }
 const fields=[];
 while(p<a.length){
  if(--budget.n<0)throw Error('field limit');
  const start=p,k=vi(false),id=Math.floor(k/8),wire=k%8,pos=p;
  if(id<1||id>536870911||id>=19000&&id<=19999)throw Error('invalid number');
  let data=null;
  if(wire===0)vi(true);
  else if(wire===1)p+=8;
  else if(wire===5)p+=4;
  else if(wire===2){
   const len=vi(false);
   if(len>a.length-p)throw Error('length');
   data=a.subarray(p,p+len);p+=len;
  } else throw Error('wire');
  if(p>a.length)throw Error('truncated field');
  fields.push({id,wire,data,tag:a.subarray(start,pos),raw:a.subarray(start,p)});
 }
 return fields;
}
function vari(n){
 const bytes=[];while(n>=128){bytes.push(n%128+128);n=Math.floor(n/128);}bytes.push(n);
 return new Uint8Array(bytes);
}
function join(parts){
 let size=0;for(const a of parts)size+=a.length;
 const b=new Uint8Array(size);let i=0;
 for(const a of parts){b.set(a,i);i+=a.length;}return b;
}
function edit(b,rules,budget){
 const fields=parse(b,budget),out=[];let count=0;
 for(const field of fields){
  const matching=rules.filter(rule=>rule.path[0]===field.id);
  if(field.wire!==2||!matching.length){out.push(field.raw);continue;}
  const v=field.data;
  let direct;
  for(const rule of matching)if(rule.path.length===1){
    const decision=rule.test(v,fields);
    if(decision===true || decision instanceof Uint8Array){direct=decision;break;}
  }
  if(direct===true){count++;continue;}
  if(direct instanceof Uint8Array){out.push(field.tag,vari(direct.length),direct);count++;continue;}
  const lower=matching.filter(rule=>rule.path.length>1).map(rule=>({path:rule.path.slice(1),test:rule.test}));
  if(!lower.length){out.push(field.raw);continue;}
  const y=edit(v,lower,budget);
  if(!y.count){out.push(field.raw);continue;}
  count+=y.count;
  out.push(field.tag,vari(y.b.length),y.b);
 }
 return {count,b:count?join(out):b};
}

 const str=b=>{let s='';for(let i=0;i<b.length;i+=4096)s+=String.fromCharCode.apply(null,b.subarray(i,i+4096));return s;};
 function text(b){const s=str(b);try{return decodeURIComponent(escape(s))}catch(_){return '';}}
 function bytes(s){const q=unescape(encodeURIComponent(s)),v=new Uint8Array(q.length);for(let i=0;i<v.length;i++)v[i]=q.charCodeAt(i);return v;}
 
 const adLabel=/^(?:广告|推广|商业推广|品牌推广|广告位|开屏广告|赞助广告|广告推广|advertisement|advertising|sponsored|splashad|bannerad)$/i;
 const protectedKey=/^(?:flightNo|boardingPass|pnr|passenger|boardingGate|myTrip|myFlight|flightDynamic|itinerary|ticketNo|tripId|checkIn|orderId|passport|boardingTime|passengerName)$/i;
 const adKey=/^(?:advertisement(?:s|List|Data)?|advert(?:ise|ising)?List|ad(?:s|List|MaterialList|SlotList|vertList)|(?:launch|screen|boot|splash|welcome|popup|banner|interstitial|startup|home|openScreen)ads?(?:List|Data)?)$/i;
 const enabled=x=>x===true||x===1||x==='1'||x==='true';
 const present=x=>x!==null&&x!==false&&x!==0&&x!==''&&x!=='0'&&x!=='false'&&x!==undefined&&x!=='null';
 const safe=s=>/(?:本地出行|机场大巴|接送机|火车票|出行服务|打车|约车|地铁|租车|乘车码|交通票|公交|航班查询|航班管家|行程服务|登机口|登机牌|值机柜台|乘机人|航班动态|航班号|行程详情|证件号|flightNo|boardingPass|passengerName|itineraryId|ticketNo|boardingGate|checkInStatus)/i.test(s);

 function labeled(o){
  if(!o||Array.isArray(o)||typeof o!=='object'||Object.keys(o).some(k=>protectedKey.test(k)))return false;
  return Object.keys(o).some(k=>{
   const n=k.replace(/[_-]/g,''),v=o[k];
   if(/^(?:isAd|isAds|showAd|isAdvert|isAdvertisement|isCommercial|isSponsored|isAdCard|isMarketingAd)$/i.test(n))return enabled(v);
   
   if(/^(?:type|style|adLabel|tag|title|name|moduleName|componentName|businessType|cardType|moduleType|label|showType|sourceType|materialType|widgetType|resourceType|positionType|advertType|pageType)$/i.test(n))return typeof v==='string'&&adLabel.test(v.trim());
   return false;
  });
 }
 function empty(v){return Array.isArray(v)?[]:v&&typeof v==='object'?{}:typeof v==='boolean'?false:typeof v==='number'?0:typeof v==='string'?'':v;}
 function asset(x){
  if(typeof x!=='string'||x.length>2600||!/advert/i.test(x))return false;
  const p=x.trim().split(/[?#]/,1)[0];
  if(!/^(?:(?:https?:)?\/\/(?:[\w-]+\.)*umetrip\.com(?::443)?\/|\/(?!\/))/i.test(p))return false;
  const path=p.replace(/^(?:https?:)?\/\/[^/]+/i,'');
  if(!/\/(?:advert|advertisement|advertise|advertising)(?:\/|[._-])/i.test(path))return false;
  const staticImage=/\.(?:png|apng|jpe?g|webp|avif|webm|gif|bmp|mp4|m4v|mov|heic|svga|lottie|webp)$/i.test(path);
  const known=/^\/fs\/advert\/(?!\/).+/i.test(path)&&!/[.](js|html?|json|css|zip)$/i.test(path);
  if(staticImage||known){tally('asset');return true;}
  if(/\.js$/i.test(path))tally('jsEndpoint');
  else if(/\.html?$/i.test(path))tally('webEndpoint');
  else if(/\.zip$/i.test(path))tally('zipEndpoint');
  else tally('nonMedia');
  return false;
 }
 const core=o=>o&&typeof o==='object'&&!Array.isArray(o)&&(Object.keys(o).some(k=>protectedKey.test(k))||Object.keys(o).some(k=>/^(?:title|name|label|caption|text|type|service|displayName|moduleName|cardType|entryName)$/i.test(k)&&typeof o[k]==='string'&&/(?:本地出行|打车|接机|送机|机场|接送|航班|租车|餐饮|地铁|火车票|大巴|值机|行程|行李|公交|乘车码|flight|taxi|transit|itinerary)/i.test(o[k])));
 function assetCard(o){
  if(!o||typeof o!=='object'||Array.isArray(o)||core(o))return false;
  const keys=Object.keys(o);
  if(keys.some(k=>/^(?:item|button|children|tabs?|resource|services?|route|menu|entry|functions?|modules?|icon)s?(?:List)?$/i.test(k)))return false;
  return keys.some(k=>/^(?:url|image|imageUrl|pic|picture|photo|poster|video|link|banner|ad|adImage|adVideo|material|media|splash|advert|creative|src|path|file)(?:Url|Uri|Img|Path|Image|Src|Link)?$/i.test(k)&&asset(o[k]));
 }
 function jsonField(s){
  if(!/^[\s]*[\[{]/.test(s)||s.length>800000||s.includes('__ume_num_'))return null;
  const numbers=[];
  let obj;
  try{obj=JSON.parse(s.replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?/g,v=>v[0]==='"'||v.length<16?v:'"__ume_num_'+(numbers.push(v)-1)+'"'));}catch(_){return null;}
  let changes=0,n=0;
  function visit(v,dep){
   if(dep>14||!v||typeof v!=='object')return v;
   if(++n>18000)throw Error('limit');
   if(Array.isArray(v)){
    const out=[];for(const card of v){
     if((labeled(card)||assetCard(card))&&!core(card)&&!safe(JSON.stringify(card))){changes++;continue;}
     if(typeof card==='string'&&asset(card)){changes++;continue;}
     out.push(visit(card,dep+1));
    }return out;
   }
   if(core(v))return v;
   for(const k of Object.keys(v)){
    if(protectedKey.test(k))continue;
    let a=v[k],kind=k.replace(/[_-]/g,'');
    if(typeof a==='string'&&asset(a)&&!/(?:^|_)(?:icon|serviceIcon|route|avatar|member|logo|ticket|flight|boarding|travel|navigation|map|passenger|profile|help|feedback)/i.test(k)){
     v[k]='';changes++;continue;
    }
    if((r==='1000028'||r==='1425001')&&/^(?:(?:is|show|enable|display|isShow|canShow)?(?:advert|advertisement|splashAd|launchAd|startupAd)(?:Switch|Show|Enabled|Open|Display|Visible|On)|(?:isShow|enable|allow|canShow)(?:advert|advertisement|advertising))$/i.test(kind)&&enabled(a)){
     v[k]=typeof a==='string'?(a==='true'?'false':'0'):empty(a);changes++;continue;
    }
    if((r==='1000028'||r==='1425001')&&/^(?:(?:is|enable|allow|show|has|isShow|canShow)?(?:splash(?:screen)?|launch|startup|startscreen|openScreen|welcome|openpage|opening|startPage|boot)(?:Ad|Ads|Advert|Advertisement|Advertise)(?:Switch|Enabled|Open|Flag|Config|Info|Data|List|Show|Status|Display|Pic|Image|Url|Material)?|(?:splash|splashScreen)(?:List|AdList|Images|Image|Pic|Enabled|Show|Display))$/i.test(kind)&&present(a)){
      const t=JSON.stringify(a);
      if(!safe(t)&&t!=='{}'&&t!=='[]'){
       v[k]=typeof a==='string'&&enabled(a)?(a==='true'?'false':'0'):empty(a);changes++;continue;
      }
    }
    if(adKey.test(kind)&&present(a)&&Array.isArray(a)&&a.length){
     let t=JSON.stringify(a);if(!safe(t)&&t!=='{}'&&t!=='[]'){v[k]=empty(a);changes++;continue;}
    }
    if(/^(?:isShowAd|showAds?|enableAd|showSplash|enableSplash|isShowSplash|showStartupAd|enableAdvert|enablePopupAd)$/i.test(kind)&&enabled(a)){v[k]=typeof a==='string'?(a==='true'?'false':'0'):empty(a);changes++;continue;}
    if(a&&typeof a==='object')v[k]=visit(a,dep+1);
   }
   return v;
  }
  const out=visit(obj,0);
  if(!changes)return null;
  const flat=JSON.stringify(out).replace(/"__ume_num_(\d+)"/g,(a,i)=>numbers[+i]||a);
  JSON.parse(flat);
  return bytes(flat);
 }
 const rules=[],stats={};
 function tally(k){stats[k]=(stats[k]||0)+1;}
 function rule(path,fn){rules.push({path:path.split('.').map(Number),test:fn});}
 function asText(a,id){
  const t=text(a);
  if(id==='F'&&/advert/i.test(t)){
   if(/\/fs\/advert\//i.test(t))tally('adFolder');
   if(/\/advert(?:isement|ising|ise)?\//i.test(t))tally('adRoute');
   if(/\/advert[^"\s]{0,160}\.(?:js|html?|zip|json)/i.test(t))tally('webResource');
   if(/\/advert[^"\s]{0,160}\.(?:png|jpg|gif|mp4|jpeg|webp)/i.test(t))tally('media');
  }
  return t;
 }
 function leaf(id){return b=>{let s=asText(b,id);return s?jsonField(s):null;};}
 function inspect(a){
  if(!a||a.length>150000)return false;
  const s=asText(a,'B');if(!s||safe(s))return false;
  try{const obj=JSON.parse(s);if(labeled(obj)){tally('hard');return true;}}catch(_){}
  return false;
 }
 function inner(a){return parse(a,{n:3000}).filter(f=>f.wire===2);}
 if(r==='1000002'||r==='1000029'){
  const base=r==='1000002'?'7.1.2.5':'7.1.1.5';
  rule(base,b=>{
   const a=inner(b),cards=a.filter(f=>f.id===8);
   const tag=a.some(f=>f.id===37&&/^(?:advert|advertisement|advertising|adbanner|bannerad|ad|ads)$/i.test(text(f.data).trim()));
   const marked=cards.filter(f=>inner(f.data).some(e=>e.id===3&&adLabel.test(text(e.data).trim())));
   if(tag||marked.length){tally((tag?'tag':'mark')+Math.min(15,cards.length)+'x'+Math.min(15,marked.length));}
   return false;
  });
  rule(base+'.8',(b,peers)=>{
   const row=inner(b);
   const titles=row.filter(f=>f.id===3).map(f=>text(f.data).trim());
   const titleOk=!titles.some(s=>safe(s)||/打车|当地|巴士|航班|机票|接机|送机|接送|租车|机场|高铁|地铁|快线|值机|出行|行李|门票|导航|用车|客运|火车|交通|行程|乘车/.test(s));
   if(!titleOk||row.some(f=>f.id===7&&safe(text(f.data))))return false;
   const marked=titles.some(s=>adLabel.test(s));
   const hard=row.some(f=>f.id===7&&inspect(f.data));
   const adGroup=peers.some(f=>f.id===37&&/^(?:advert|advertisement|advertising|adbanner|bannerad|ad|ads)$/i.test(text(f.data).trim()));
   if(marked || (adGroup && r==='1000002' && (hard||peers.filter(f=>f.id===8).length===1))){
    tally('removed');return true;
   }
   return false;
  });
 }
 if(r==='1000028'){rule('7.1.1',leaf('P'));}
 if(r==='1425001')rule('7.1.2.2',leaf('F'));
 if(r==='1011058'){rule('7.1.3.1.1',leaf('G'));rule('7.1.3.2',leaf('H'));}
 if(r==='1011060'){rule('7.1.1.1',leaf('X'));rule('7.1.2.1',leaf('X'));}
 const changed=edit(data,rules,{n:30000});
 if(monitor&&(r==='1000028'||r==='1425001')){
  const check=str(changed.b);
  if(/"(?:openScreenAd|splashAd|splashAdV\d+|startupAd|launchAd|showSplash|isShowSplash)"\s*:\s*(?:true|1\b|"1"|\[\s*\{|\{\s*")/i.test(check))flag('residual');
 }
 if(changed.count&&changed.b.length>0&&changed.b.length<=1800000){
   parse(changed.b,{n:30000});
   result={body:changed.b};
 }
 console.log('UmeLocal4 '+r+' '+changed.count+' '+JSON.stringify(stats));
}catch(_){flag('parse');result={};console.log('UmeLocal4 passthrough');}finally{complete(result);}
})();
})();
