/* Monthly list of verified device IDs, local to this Mac. No login credentials. */
(function () {
  let finished=false;
  const end = ok => { if (!finished) { finished=true; $done({matched:ok===true}); } };
  // Values come from this Mac's module. Never place them in a download URL.
  const parts = typeof $argument === 'string' ? $argument.split('|') : [];
  if (parts.length !== 3) return end(false);
  const [host, key, tailName] = parts;
  if (!/^100\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
      !/^[a-zA-Z0-9_.-]{1,150}$/.test(key) || !/^[a-zA-Z0-9_.-]{1,150}$/.test(tailName)) return end(false);
  function match(request,record,now) {
    if (!request || !record || record.v!==2 || record.host!==host) return null;
    const ip=String(request.sourceIP||'');
    if (!/^100\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip) || !record.allow) return null;
    const octets=ip.split('.').map(Number);
    if (octets[1]<64 || octets[1]>127 || octets.some(n=>n>255) || ip===record.host) return null;
    if (!Object.prototype.hasOwnProperty.call(record.allow,ip)) return null;
    const member=record.allow[ip], stamp=record.created, endAt=record.expires;
    if (!Number.isInteger(stamp) || !Number.isInteger(endAt) || stamp>now ||
        endAt<=now || endAt-stamp>32*86400 || !member ||
        !Number.isInteger(member.exp) || member.exp<=now || member.exp>endAt ||
        typeof member.node!=='string' || member.node.length<2) return null;
    const p=Number(request.destPort);
    if (p!==7700 && p!==7703 && !(record.files===true && (p===22 || p===445))) return null;
    return {ip:ip, node:member.node,host:record.host};
  }
  try {
    const snapshot=$persistentStore.read(key);
    const grant=match($request,JSON.parse(snapshot||'{}'),Math.floor(Date.now()/1000));
    if (!grant) return end(false);
    // In-process, read-only. Never sends the request to an external server.
    $httpAPI('POST','/v1/mcp',{jsonrpc:'2.0',id:1,method:'tools/call',
      params:{name:'get_proxy_runtime_status',arguments:{policy:'Yosei Mac 专用流量'}}}, reply=>{
      try {
        const r=reply && reply.result;
        if (!r || r.isError || snapshot!==$persistentStore.read(key)) return end(false);
        const state=(r.structuredContent||JSON.parse(r.content[0].text)).tailscale;
        if (!state || state.state!=='ready' || state.hostname!==tailName ||
            state.selfIPv4.split('/')[0]!==grant.host || !Array.isArray(state.peers)) return end(false);
        const matches=state.peers.filter(peer=>Array.isArray(peer.addresses) &&
          peer.addresses.some(a=>a.split('/')[0]===grant.ip));
        end(matches.length===1 && matches[0].expired===false && matches[0].stableID===grant.node);
      } catch (_) { end(false); }
    });
  } catch (_) { end(false); }
})();
