const {randomUUID} = require("node:crypto");
const defaults = {starts:true, results:true, wickets:true, teams:true};
function valid(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  const {action,key,value,ids} = body;
  const n=Object.keys(body).length;
  if (action==="sync") return n===1;
  if (action==="setting") return n===3 && typeof key==="string" && Object.hasOwn(defaults,key) && typeof value==="boolean";
  return n===2 && ["read","dismiss"].includes(action) && Array.isArray(ids) &&
    ids.length>0 && ids.length<=50 && ids.every(id=>typeof id==="string" && /^[a-f0-9-]{36}$/.test(id));
}
function advance(old, command, matches) {
  const settings={...defaults,...old?.settings};
  let items=old?.items || [];
  const previous=new Map((old?.states || []).map(s=>[s.id,s]));
  const states=[], fresh=[];
  for (const m of matches) {
    const time=Date.parse(m.lastSyncedAt);
    if (!m.matchId || !Number.isFinite(time)) continue;
    const before=previous.get(m.matchId);
    if (before && time<=before.time) {states.push(before);continue;}
    const state={id:m.matchId,time,started:!!(m.matchStarted || before?.started),
      ended:!!(m.matchEnded || before?.ended),scores:{...before?.scores}};
    function alert(kind,title) {
      if (settings[kind]) fresh.push({id:randomUUID(),matchId:m.matchId,name:m.name,
        title,status:m.status || "",time,read:false});
    }
    if (before && !before.ended) {
      if (state.ended) alert("results","Match finished");
      else if (!before.started && state.started) alert("starts","Match started");
    }
    for (const s of m.score || []) {
      if (!s.innings || !Number.isInteger(s.wickets) || s.wickets<0 || s.wickets>10) continue;
      const key="i:"+s.innings;
      const last=state.scores[key];
      if (state.started && !state.ended && last!=null && s.wickets>last)
        alert("wickets",s.innings+" · Wickets "+last+" → "+s.wickets);
      state.scores[key]=Math.max(last??0,s.wickets);
    }
    states.push(state);
  }
  if(command.action==="setting") settings[command.key]=command.value;
  if(command.action==="read") items=items.map(i=>command.ids.includes(i.id)?{...i,read:true}:i);
  if(command.action==="dismiss") items=items.filter(i=>!command.ids.includes(i.id));
  return {settings,states,items:[...fresh,...items].sort((a,b)=>b.time-a.time).slice(0,50)};
}
module.exports={valid,advance};
