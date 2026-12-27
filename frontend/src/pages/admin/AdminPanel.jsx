import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { getAccessToken } from "../../utils/storage";

const routes = {Dashboard:"/admin", Users:"/admin/users", Matches:"/admin/matches", Analytics:"/admin/analytics"};
const button = "rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold hover:border-emerald-600 disabled:opacity-50";
const box = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";
function credentials() {
  const token = getAccessToken();
  return {timeout:15000, headers:token ? {Authorization:"Bearer "+token} : {}};
}
function message(error) {
  const status = error.response?.status;
  if (status === 401) return "Your session has expired. Sign in again.";
  if (status === 403) return "Administrator access is required.";
  return error.response?.data?.message || "Unable to reach the server. Try Refresh.";
}
function date(value) {
  return value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST" : "Unknown";
}
function MatchRow({item}) {
  return <Link to={"/matches/"+encodeURIComponent(item.matchId)}
    className="block py-4 hover:text-emerald-700 sm:flex sm:items-center sm:justify-between sm:gap-6">
    <div className="min-w-0 break-words"><strong>{item.name}</strong>
      <p className="text-sm text-slate-600">{item.status || "No saved status"}</p></div>
    <div className="shrink-0 text-xs text-slate-500">Saved {date(item.lastSyncedAt)}</div>
  </Link>;
}
function Overview({data, analytics}) {
  const {accounts,formats,latest,recent} = data;
  const total = formats.reduce((sum,f)=>sum+f.total,0);
  const finished = formats.reduce((sum,f)=>sum+f.completed,0);
  const stats = analytics ? [["Saved matches",total],["Marked complete",finished],["Formats",formats.filter(f=>f._id && f._id!=="unknown").length]]
    : [["Accounts",accounts.total],["Active accounts",accounts.active],["Administrators",accounts.admins],["Saved matches",total]];
  return <>
    <div className="grid grid-cols-2 gap-3 md:flex">{stats.map(([label,count])=>
      <Link key={label} to={analytics || label==="Saved matches" ? routes.Matches : routes.Users} className={box+" flex-1 hover:border-emerald-500"}>
        <span className="text-sm text-slate-600">{label}</span>
        <div className="mt-2 text-3xl font-bold tabular-nums">{count.toLocaleString()}</div>
      </Link>)}</div>
    <section className={box}>
      <h2 className="text-xl font-bold">{analytics ? "Matches by format" : "Recently saved matches"}</h2>
      <p className="mb-3 text-sm text-slate-500">Latest stored update · {date(latest)}</p>
      {!total && <p>No saved matches yet.</p>}
      {analytics ? formats.map(f=><div className="my-5" key={f._id || "none"}>
        <div className="mb-2 flex justify-between text-sm"><strong>{(f._id || "unknown").toUpperCase()}</strong>
          <span>{f.total} matches · {f.completed} complete</span></div>
        <div className="h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{width:100*f.total/total+"%"}} /></div>
      </div>) : <div className="divide-y divide-slate-100">{recent.map(item=><MatchRow key={item.matchId} item={item}/>)}</div>}
      <Link className="inline-block pt-3 font-semibold text-emerald-700" to={analytics?"/analytics":routes.Matches}>{analytics?"View ML analytics":"Browse saved matches"} →</Link>
    </section>
  </>;
}

export default function AdminPanel({view}) {
  const users = view==="Users";
  const list = users || view==="Matches";
  const endpoint = users ? "/admin/users" : list ? "/admin/matches" : "/admin/overview";
  const [query,setQuery] = useState({q:"",filter:"all",page:1});
  const [draft,setDraft] = useState("");
  const [revision,setRevision] = useState(0);
  const [data,setData] = useState(null);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [saving,setSaving] = useState(false);
  const refresh = ()=>setRevision(n=>n+1);
  useEffect(()=>{
    const controller = new AbortController();
    setData(null);
    setError("");
    api.get(endpoint,{...credentials(),params:list?query:undefined,signal:controller.signal})
      .then(response=>{if(!controller.signal.aborted) setData(response.data.data);})
      .catch(e=>{if(!controller.signal.aborted) setError(message(e));});
    return ()=>controller.abort();
  },[endpoint,list,query,revision]);

  async function toggle(item) {
    const action = item.isActive ? "Disable" : "Enable";
    if(!window.confirm(action+" access for "+item.email+"? Existing sessions will end.")) return;
    setSaving(true);
    setNotice("");
    setError("");
    try {
      await api.patch("/admin/users/"+item._id+"/status",{isActive:!item.isActive},credentials());
      setNotice("Account "+action.toLowerCase()+"d.");
      refresh();
    } catch(e) { setData(null); setError(message(e)); }
    finally { setSaving(false); }
  }

  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8">
      <header className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 p-6 text-white">
        <div><p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Administration</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{view}</h1></div>
        <button className={button+" text-slate-900"} disabled={saving} onClick={refresh}>Refresh</button>
      </header>
      <nav aria-label="Administration" className="flex flex-wrap gap-2">
        {Object.entries(routes).map(([label,to])=><Link key={label} to={to} aria-current={view===label?"page":undefined}
          className={view===label?"rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white":button}>{label}</Link>)}
      </nav>
      {list && <form className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();setQuery({...query,q:draft.trim(),page:1});}}>
        <input type="search" maxLength={80} aria-label="Search" placeholder={users?"Name or email":"Team, series or venue"}
          value={draft} onChange={e=>setDraft(e.target.value)} className="min-w-0 flex-auto rounded-xl border border-slate-200 bg-white px-4 py-2"/>
        <select aria-label="Filter" className={button} value={query.filter} onChange={e=>setQuery({q:draft.trim(),filter:e.target.value,page:1})}>
          {(users?["All","Active","Disabled","Admins"]:["All","Test","ODI","T20"]).map(f=><option key={f} value={f.toLowerCase()}>{f}</option>)}
        </select>
        <button className={button} disabled={saving}>Search</button>
      </form>}
      {notice && <p role="status" className="text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-900">{error}</p>}
      {!error && !data && <p role="status">Loading records…</p>}
      {data && (!list ? <Overview data={data} analytics={view==="Analytics"}/> :
        <section className={box}>
          <h2 className="font-bold">{users?"Accounts":"Saved matches"} · {data.total}</h2>
          {!data.rows.length && <p className="py-6">No records found.</p>}
          <div className="divide-y divide-slate-100">{data.rows.map(item=>users?
            <div key={item._id} className="flex flex-wrap items-center gap-3 py-4">
              <div className="min-w-0 flex-auto break-words"><strong>{item.name}</strong>
                <p className="text-sm text-slate-600">{item.email}</p></div>
              <span className="text-sm">{item.role==="admin"?"Admin · ":""}{item.isActive?"Active":"Disabled"}</span>
              {item.role==="user" && <button className={button+(item.isActive?" text-red-700":" text-emerald-700")} disabled={saving} onClick={()=>toggle(item)}>{item.isActive?"Disable":"Enable"}</button>}
            </div> : <MatchRow key={item.matchId} item={item}/>)}</div>
          {data.pages>1 && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-sm">
            <button className={button} disabled={saving||data.page<=1} onClick={()=>setQuery({...query,page:data.page-1})}>Previous</button>
            {data.page} / {data.pages}
            <button className={button} disabled={saving||data.page>=data.pages} onClick={()=>setQuery({...query,page:data.page+1})}>Next</button>
          </div>}
        </section>)}
    </div>
  </div>;
}
