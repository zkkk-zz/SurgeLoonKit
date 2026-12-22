// Loon V15 本机开关。手动运行一项即可切换。默认均开启。
(function(){
 'use strict';
 const labels={Bili:'B 站',Amap:'高德',Ctrip:'携程',Qunar:'去哪儿',Ume:'航旅纵横',Music:'网易云音乐',Monitor:'异常检测'};
 const key=typeof $argument==='string'?$argument:'Status';
 const pref='appads.v1.switch.';
 function isOn(k){return $persistentStore.read(pref+k)!=='off';}
 try{
  if(Object.prototype.hasOwnProperty.call(labels,key)){
   const next=isOn(key)?'off':'on';
   if(!$persistentStore.write(next,pref+key)||isOn(key)!==(next==='on'))throw Error('write');
  }
  const state=Object.keys(labels).map(k=>labels[k]+(isOn(k)?' 开':' 关')).join(' · ');
  $notification.post('App 广告净化',key==='Status'?'当前状态':labels[key]+(isOn(key)?'已开启':'已关闭'),state);
 }catch(_){try{$notification.post('App 广告净化','未能确认设置','请检查本机脚本存储和通知设置。');}catch(ignore){}}
 finally{$done({});}
})();
