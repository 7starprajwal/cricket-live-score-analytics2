import {useState} from "react";
import {Link} from "react-router-dom";
import {Bell,CheckCheck,RefreshCw,X} from "lucide-react";
import {useInbox} from "../../context/InboxContext";

const options={starts:"Match starts",results:"Match results",wickets:"Wicket changes",teams:"Include favourite teams"};
const btn="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50";
export default function Notifications(){
  const {items,settings,error,busy,unread,tracked,send}=useInbox();
  const [onlyUnread,filter]=useState(false);
  const rows=items.filter(i=>!onlyUnread || !i.read);
  return <main className="min-h-[70vh] bg-slate-50 px-4 py-8 text-slate-900">
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="flex items-center gap-3 text-3xl font-bold"><Bell className="text-emerald-700"/>Notifications</h1>
          <p className="mt-2 text-sm text-slate-600">{settings ? unread+" unread · "+tracked+" matches tracked" : "Your match inbox"}</p></div>
        <button className={btn+" border border-slate-200 bg-white"} disabled={busy} onClick={()=>send()}><RefreshCw size={16}/>{busy?"Checking…":"Refresh"}</button>
      </header>
      {error && <p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-900">{error}</p>}
      {settings && <div className="grid items-start gap-5 md:grid-cols-3">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-3">
            <div>{["All","Unread"].map((name,n)=><button key={name} aria-pressed={onlyUnread===!!n}
              className={onlyUnread===!!n?"rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white":btn}
              onClick={()=>filter(!!n)}>{name}</button>)}</div>
            {unread>0 && <button className={btn} disabled={busy} onClick={()=>send({action:"read",ids:items.filter(i=>!i.read).map(i=>i.id)})}><CheckCheck size={16}/>Mark all read</button>}
          </div>
          {!rows.length && <div className="px-5 py-12 text-center">
            <h2 className="font-bold">{items.length?"You're all caught up":"No updates yet"}</h2>
            {!items.length && <p className="mt-2 text-sm text-slate-600">{tracked?"New changes will appear here after the next saved score update.":"Save a match or team to follow its score changes."}</p>}
            <Link to="/matches" className={btn}>Browse matches →</Link>
          </div>}
          {rows.map(i=><article key={i.id} className={"flex items-start gap-2 border-b border-slate-100 p-4 "+(!i.read?"bg-emerald-50":"")}>
            <div className="min-w-0 flex-1 break-words">
              <p className="text-xs font-semibold text-emerald-800">{!i.read && "NEW · "}{i.title}</p>
              <Link to={"/matches/"+encodeURIComponent(i.matchId)} onClick={()=>{if(!i.read)send({action:"read",ids:[i.id]});}} className="my-1 block font-bold hover:underline">{i.name}</Link>
              <p className="text-sm text-slate-600">{i.status}</p>
              <p className="mt-2 text-xs text-slate-500">Saved {new Date(i.time).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST</p>
              {!i.read && <button disabled={busy} className="mt-3 text-sm font-semibold text-emerald-800" onClick={()=>send({action:"read",ids:[i.id]})}>Mark read</button>}
            </div>
            <button disabled={busy} className={btn} aria-label={"Dismiss "+i.title} onClick={()=>send({action:"dismiss",ids:[i.id]})}><X size={17}/></button>
          </article>)}
        </section>
        <aside className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-bold">Alert settings</h2>
          {Object.entries(options).map(([key,label])=><label key={key} className="flex items-center justify-between gap-2 py-3 text-sm font-medium">{label}
            <input className="h-5 w-5 accent-emerald-700" type="checkbox" disabled={busy} checked={settings[key]} onChange={e=>send({action:"setting",key,value:e.target.checked})}/></label>)}
          <p className="mt-3 border-t border-slate-100 pt-4 text-sm leading-6 text-slate-600">Checks saved scores every minute while this tab is visible. Tracking starts with the first saved score. Updates may be delayed.</p>
          <p className="mt-2 text-xs text-slate-500">Up to 100 recently synced matches and 50 alerts.</p>
          <Link to="/profile/favorites" className="mt-4 block text-sm font-bold text-emerald-800">Manage favourites →</Link>
        </aside>
      </div>}
    </div>
  </main>;
}
