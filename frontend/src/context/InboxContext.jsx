import {createContext,useContext,useCallback,useEffect,useRef,useState} from "react";
import {useAuth} from "./AuthContext";
import {getAccessToken} from "../utils/storage";
import api from "../services/api";

const Context=createContext(null);
export const useInbox=()=>useContext(Context);
export function InboxProvider({children}) {
  const {user}=useAuth();
  const owner=user?.id || user?._id;
  const follows=JSON.stringify([user?.favorites?.matches,user?.favorites?.teams]);
  const [state,set]=useState({});
  const active=useRef(null);
  const send=useCallback(async (command={action:"sync"})=>{
    const token=getAccessToken();
    if(!owner || !token || active.current) return;
    const controller=new AbortController();
    active.current=controller;
    const current=()=>active.current===controller && token===getAccessToken();
    set(prev=>({...prev,busy:true,error:""}));
    try {
      const {data}=await api.post("/user/notifications",command,{
        headers:{Authorization:"Bearer "+token},signal:controller.signal,timeout:12000
      });
      if(!data?.success || !Array.isArray(data.data?.items)) throw Error();
      if(current()) set({owner,...data.data,busy:false});
    } catch(e) {
      if(current()) set(prev=>e.response?.status===401 ?
        {owner,error:"Session expired. Reload the page to reconnect."} :
        {...(prev.owner===owner?prev:{}),owner,busy:false,error:"Could not update notifications. Try Refresh."});
    } finally {if(active.current===controller) active.current=null;}
  },[owner]);
  useEffect(()=>{
    if(!owner) {set({});return;}
    const check=()=>{if(!document.hidden) send();};
    check();
    const timer=setInterval(check,60000);
    document.addEventListener("visibilitychange",check);
    return ()=>{
      clearInterval(timer);
      document.removeEventListener("visibilitychange",check);
      active.current?.abort();
      active.current=null;
    };
  },[owner,follows,send]);
  const inbox=owner && owner===state.owner?state:{busy:true};
  const items=inbox.items || [];
  return <Context.Provider value={{...inbox,items,unread:items.filter(i=>!i.read).length,send}}>{children}</Context.Provider>;
}
