// 微信外链 · 本地自动继续 2.3.0
// 限 iPhone 微信安全中心的外链提示主文档。通知中只显示固定文案。系统打开动作包含唯一的 HTTPS 目标，不将其写入日志或脚本存储。
(function () {
  'use strict';
  function selectTarget(data) {
    function decodeText(s) {
      return s.replace(/&(?:#x([0-9a-f]{1,5})|#([0-9]{1,6})|(amp|sol|colon|equals|quest));/gi,
        function(all,h,n,k){
          var c=k?({amp:'&',sol:'/',colon:':',equals:'=',quest:'?'})[k.toLowerCase()]:
            String.fromCharCode(parseInt(h||n,h?16:10));
          return /^[&/:=?+%#_-]$/.test(c)?c:all;
        });
    }
    function unbase(s) {
      if(!/^[A-Za-z0-9+/_-]+={0,2}$/.test(s)||s.length%4===1)return '';
      var chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', val=0, bits=0, out='';
      s=s.replace(/-/g,'+').replace(/_/g,'/').replace(/=+$/,'');
      if(s.length%4===1)return '';
      for(var j=0;j<s.length;j++){
        val=(val<<6)|chars.indexOf(s[j]); bits+=6;
        if(bits>=8){bits-=8;out+='%'+('0'+((val>>>bits)&255).toString(16)).slice(-2);}
      }
      if(bits && (val&((1<<bits)-1)))return '';
      try{return decodeURIComponent(out);}catch(_){return '';}
    }
    function recover(value) {
      var link=decodeURIComponent(value);
      if(!/^https?:\/\//i.test(link))link=unbase(link);
      if(/^https?%3a%2f%2f/i.test(link))link=decodeURIComponent(link);
      return link;
    }

    function normalize(link) {
      if(typeof link!=='string'||link.length>8192||/[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\\<>"'\ufeff]/.test(link)||
        /%(?:0a|0d|00|5c)/i.test(link)||/%(?![a-f0-9]{2})/i.test(link))return '';
      var m=/^(https?):\/\/([^/?#]+)(.*)$/i.exec(link);
      if(!m)return '';
      var scheme=m[1].toLowerCase(), host=m[2].toLowerCase().replace(scheme==='https'?/:443$/:/:80$/,'');
      // 只接受具有标准域名的网页。拒绝 IP、非标准端口、用户信息和本地域名。
      if(!host||host.length>253||host.indexOf('.')<1||host.split('.').some(function(label){
        return !/^[a-z0-9\u3400-\u9fff](?:[a-z0-9\u3400-\u9fff-]{0,61}[a-z0-9\u3400-\u9fff])?$/.test(label);
      }))return '';
      if(!/\.(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59}|[\u3400-\u9fff]{2,24})$/.test(host) ||
         /(?:^|\.)(?:home|test|invalid|example|local|internal|intranet|lan|localhost|arpa|localdomain|onion|ts\.net|localtest\.me|sslip\.io|nip\.io|weixin110\.qq\.com|security\.wechat\.com)$/i.test(host))return '';
      return scheme+'://'+host+(m[3]||'/');
    }
    if(!data||['gray','newgray','empty','block'].indexOf(data.type)<0)return null;
    var block=data.type==='block', values=[];
    function add(link){
      var v=normalize(link);
      if(!v)return false;
      if(values.indexOf(v)===-1)values.push(v);
      return values.length===1;
    }
    if(typeof data.url==='string' && data.url && !add(decodeText(data.url)))return null;
    if(block){
      var items=[];
      if(Array.isArray(data.links))items=items.concat(data.links);
      if(Array.isArray(data.btns))items=items.concat(data.btns);
      if(items.length>16)return null;
      for(var i=0;i<items.length;i++){
        var item=items[i];
        if(!item||typeof item.url!=='string')continue;
        if(item.url.length>24576)return null;
        var outer=decodeText(item.url),re=/(?:[?#&])url=([^&#]*)/ig,match;
        while((match=re.exec(outer))){
          if(!match[1]||match[1].length>16384)return null;
          try{if(!add(recover(match[1])))return null;}catch(_){return null;}
        }
      }
    }else if(!values.length && typeof data.desc==='string'){
      var only=decodeText(data.desc).trim();
      if(!add(only))return null;
    }
    if(values.length!==1)return null;
    return {href:values[0]};
  }
  function addCopyButton(choose){
    'use strict';
    if(window!==window.top||location.origin!=='https://weixin110.qq.com'||
        location.pathname!=='/cgi-bin/mmspamsupport-bin/newredirectconfirmcgi'||window.__wxNotice23)return;
    window.__wxNotice23=true;
    var tries=0,cancelled=false;
    window.addEventListener('pagehide',function(){cancelled=true;},{once:true});
    function active(){
      if(cancelled||!document.body||document.visibilityState!=='visible')return false;
      return true;
    }
    function read(){
      var item=choose(window.cgiData);
      if(!item)return null;
      var dest=new URL(item.href);
      if(dest.protocol!=='https:'||dest.username||dest.password||dest.port||!dest.hostname||
         /^[\d.]+$/.test(dest.hostname)||/^\[/.test(dest.hostname)||dest.href.length>8192)return null;
      return dest;
    }
    function present(){
      try {
        if(cancelled)return;
        if(!active()||!window.cgiData){if(++tries<=10)setTimeout(present,100);return;}
        var u=read();
        if(!u||document.getElementById('wx-notice-handoff'))return;
        var box=document.createElement('aside'),line=document.createElement('div'),copy=document.createElement('button');
        box.id='wx-notice-handoff';
        box.style.cssText='position:fixed;left:4%;width:92%;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483646;background:#f6f8fd;color:#132743;text-align:center;box-sizing:border-box;padding:12px;border:1px solid #afc0da;border-radius:15px;font:14px/1.5 -apple-system,sans-serif;box-shadow:0 4px 18px #0002';
        line.style.cssText='overflow-wrap:anywhere;direction:ltr;unicode-bidi:isolate;font-weight:500;margin-bottom:8px';
        line.textContent=(window.cgiData.type==='block'?'微信已提示风险 · ':'目标网站 · ')+u.hostname;
        var css='display:inline-block;margin:0 4px;border:none;border-radius:10px;text-decoration:none;padding:10px 14px;text-align:center;font:600 15px/1.35 -apple-system,sans-serif;';
        function valid(e){
          if(!e.isTrusted||!active()||!box.isConnected)return false;
          try{var current=read();return !!current&&current.href===u.href;}catch(_){return false;}
        }
        copy.type='button'; copy.textContent='复制网址';
        copy.style.cssText=css+'background:#1561c6;color:#fff;';
        copy.addEventListener('click',function(e){
          e.preventDefault();e.stopPropagation();
          if(!valid(e))return;
          function done(){copy.textContent='已复制';line.textContent='请切到浏览器，在地址栏粘贴并前往';}
          function manual(){
            var field=document.createElement('textarea');
            field.readOnly=true;field.value=u.href;
            field.style.cssText='width:96%;font-size:16px;margin-top:6px;color:#132743;background:white';
            box.appendChild(field);field.focus();field.select();
            try{if(document.execCommand('copy')){field.remove();done();return;}}catch(_){}
            copy.textContent='请长按复制';copy.disabled=true;
          }
          try{
            if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u.href).then(done,manual);
            else manual();
          }catch(_){manual();}
        });
        box.appendChild(line);box.appendChild(copy);document.body.appendChild(box);
      }catch(_){}
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',present,{once:true});
    else present();
  }
  function parse(s) {
    var re=/(?:^|[;\s>])(?:(?:var|let|const)\s+|(?:window\s*\.\s*)?)cgiData\s*=\s*/g;
    if(!re.exec(s))return null;
    var start=re.lastIndex;
    if(s[start]!=='{'||re.exec(s))return null;
    var inside=false,escaped=false,depth=0;
    for(var i=start;i<s.length;i++){
      var c=s[i];
      if(inside){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')inside=false;continue;}
      if(c==='"')inside=true;
      if(c==='{')depth++;
      if(c==='}'&&--depth===0)return JSON.parse(s.slice(start,i+1));
    }
    return null;
  }
  function header(obj,key){
    var k=Object.keys(obj||{}).find(function(n){return n.toLowerCase()===key;});
    return k?String(obj[k]):'';
  }
  function postLink(url,blocked) {
    // 只抑制几秒内的重复请求，不在脚本存储中保留网址或主机名。
    var key='wxNotice23.last',now=Date.now(),tag=0;
    for(var i=0;i<url.length;i++)tag=(Math.imul(tag,31)+url.charCodeAt(i))>>>0;
    try{
      var last=JSON.parse($persistentStore.read(key)||'null');
      if(Array.isArray(last)&&last[0]===tag&&now>=last[1]&&now-last[1]<4000)return;
    }catch(_){}
    try{
      $notification.post('微信外链',blocked?'微信已提示风险':'在浏览器中打开',
        blocked?'确认来源可信后，轻点此通知打开。':'轻点此通知，用系统默认浏览器打开。',
        {action:'open-url',url:url,sound:false,'auto-dismiss':true});
      try{$persistentStore.write(JSON.stringify([tag,now]),key);}catch(_){}
    }catch(_){}
  }
  function processPage() {
    if(!/^https:\/\/weixin110\.qq\.com(?::443)?\/cgi-bin\/mmspamsupport-bin\/newredirectconfirmcgi(?:\?|$)/.test($request.url)||
       $request.method!=='GET'||Number($response.status)!==200)return;
    var s=$response.body, h=$response.headers||{};
    if(typeof s!=='string'||!s||s.length>524288)return;
    var dest=header($request.headers,'sec-fetch-dest');
    if(dest&&dest!=='document')return;
    if(!/MicroMessenger/i.test(header($request.headers,'user-agent')))return;
    if(!/^text\/html(?:\s*;|$)/i.test(header(h,'content-type'))||header(h,'location')||
       /attachment/i.test(header(h,'content-disposition')))return;
    if(header(h,'content-security-policy')||/<meta\b[^>]*http-equiv\s*=\s*["']?(?:refresh|content-security-policy)\b/i.test(s))return;

    var q=$request.headers||{};
    if(/(?:prefetch|prerender|preview)/i.test([header(q,'purpose'),header(q,'sec-purpose'),header(q,'x-purpose'),header(q,'x-moz')].join(' ')))return;
    if(header(q,'sec-fetch-mode') && header(q,'sec-fetch-mode')!=='navigate')return;
    if($response.trailers && Object.keys($response.trailers).length)return;
    var data=parse(s),candidate=selectTarget(data);
    if(!candidate)return;
    var resolved=new URL(candidate.href);
    if(!/^https?:$/.test(resolved.protocol)||resolved.username||resolved.password||resolved.port||
       !resolved.hostname||/^[\d.]+$/.test(resolved.hostname)||/^\[/.test(resolved.hostname)||
       !/^[\x21-\x7e]+$/.test(resolved.href)||resolved.href.length>8192)return;
    if(resolved.protocol!=='https:'||s.indexOf('wx-notice-handoff')!==-1)return;
    postLink(resolved.href,data.type==='block');
    var index=s.search(/<\/body\s*>/i);
    if(index<0)index=s.search(/<\/html\s*>/i);
    if(index<0)return;
    var js='<script>;('+addCopyButton.toString()+')('+selectTarget.toString()+');</script>';
    output={body:s.slice(0,index)+js+s.slice(index)};
  }
  var output={};
  try{processPage();}catch(_){output={};}
  $done(output);
})();
