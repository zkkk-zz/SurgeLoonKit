// App 广告净化 · 本地 1.0.2
(function(){
'use strict';
// Local counters. Keys are fixed app/endpoint names. Never keep a URL or payload.
const arg=typeof $argument==='undefined'?null:$argument;
const plugin=!!arg && typeof arg==='object';
const app='Ume', display='航旅纵横', port='loon';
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

// Loon iOS. Only the startup response on the SNS gateway. No request data is persisted.
(function(){
'use strict';
let result={},cards=0,media=0,selected=false;
try{
 if(!/^https:\/\/sns\.umetrip\.com(?::443)?\/gateway\/api\/umetrip\/native(?:$|\?)/i.test($request.url||''))return;
 function header(src,k){const h=src.headers||{};return String(h[Object.keys(h).find(n=>n.toLowerCase()===k)]||'').trim().toLowerCase();}
 if(header($request,'rpid')!=='1000019'||Number($response.status||$response.statusCode||200)!==200)return;
 selected=true;observe('splash');
 if([$request,$response].some(s=>{const v=header(s,'content-serialize');return v&&!/^(?:pb|protobuf)$/.test(v);})){flag('shape');return;}
 const data=new Uint8Array($response.body);
 if(!data.length||data.length>1200000||(data[0]===31&&data[1]===139)){flag('parse');return;}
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
  const remove=matching.some(rule=>rule.path.length===1&&rule.test(v,fields));
  if(remove){count++;continue;}
  const lower=matching.filter(rule=>rule.path.length>1).map(rule=>({path:rule.path.slice(1),test:rule.test}));
  if(!lower.length){out.push(field.raw);continue;}
  const y=edit(v,lower,budget);
  if(!y.count){out.push(field.raw);continue;}
  count+=y.count;
  out.push(field.tag,vari(y.b.length),y.b);
 }
 return {count,b:count?join(out):b};
}

 function read(v){
  if(v.length>190000)return '';
  let s='';for(let i=0;i<v.length;i+=4096)s+=String.fromCharCode.apply(null,v.subarray(i,i+4096));
  try{return decodeURIComponent(escape(s)).trim();}catch(e){return '';}
 }
 const protect=/(?:本地出行|接送机|乘车码|行程详情|乘机人|航班动态|登机口|登机牌|值机柜台|机票订单|机场大巴|机场快线|火车票|航班查询|地铁|打车|(?:flightNo|boardingPass|pnr|passengerName|itineraryId|tripId|orderId|boardingGate|ticketNo|checkInStatus|passport|memberId|userId)["']?\s*[:=])/i;
 const tag=/^(?:ad|ads|advert|advertisement|splashad|开屏广告|广告)$/i;
 const known=/^(?:https?:)?\/\/(?:oss|img)\.umetrip\.com(?::443)?\/fs\/advert\/(?!\/)[^\s?#]+(?:[?#].*)?$/i;
 const path=/^(?:https?:)?\/\/(?:oss|img)\.umetrip\.com(?::443)?\/fs\/advert\/(?:polite|(?:app)?splash|open[_-]?screen|full[_-]?screen|kaiping|startupad|launchad)/i;
 const embedded=/(?:https?:)?\/\/(?:oss|img)\.umetrip\.com(?::443)?\/fs\/advert\/(?!\/)[^\s"'?#]+/i;
 const explicit=/(?:开屏|跳过|广告|摇一摇|splash|full[_-]?screen|open[_-]?screen|ad[_-]?(?:slot|sdk|id|image|unit|material|view|show|type|url|content)|["']isAd["']\s*:\s*(?:true|"1"|1))/i;
 function clean(s){return s.replace(/\\\//g,'/');}
 const markers=new WeakMap();
 function isAdGroup(fields){
  if(!markers.has(fields))markers.set(fields,fields.some(f=>f.id===37&&f.wire===2&&tag.test(read(f.data))));
  return markers.get(fields);
 }
 function dropCard(b,fields){
  if(!isAdGroup(fields))return false;
  const row=parse(b,{n:3500}).filter(f=>f.wire===2);
  if(row.some(f=>[3,7].includes(f.id)&&protect.test(read(f.data))))return false;
  if(!row.some(f=>{if(f.id!==7)return false;const v=clean(read(f.data));return embedded.test(v)&&explicit.test(v);}))return false;
  cards++;return true;
 }
 function dropMedia(b,fields){
  const v=read(b);
  if(!known.test(v)||protect.test(v)||/\.(?:html?|css|js|zip|json)(?:$|[?#])/i.test(v))return false;
  if(!fields.some(f=>f.wire===2&&(f.id===2||f.id===3)&&path.test(read(f.data))))return false;
  media++;return true;
 }
 const rules=[{path:[7,1,3,5,8],test:dropCard},{path:[7,1,9,2],test:dropMedia},{path:[7,1,9,3],test:dropMedia}];
 const out=edit(data,rules,{n:30000});
 if(out.count>0&&out.b.length>0&&out.b.length<data.length){
  parse(out.b,{n:30000});result={body:out.b};
 }
 if(monitor){
  const rest=out.b;
  let a='';for(let i=0;i<rest.length;i+=4096)a+=String.fromCharCode.apply(null,rest.subarray(i,i+4096));
  if(/\/fs\/advert\/(?:polite|splash|openscreen|fullscreen|launchad)/i.test(clean(a)))flag('residual');
 }
}catch(e){flag('parse');result={};}
finally{
 if(selected&&typeof console!=='undefined')console.log('UmeSplash1 cards='+(result.body?cards:0)+' media='+(result.body?media:0));
 complete(result);
}
})();
})();
