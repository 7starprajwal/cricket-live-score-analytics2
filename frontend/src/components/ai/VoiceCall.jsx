import { useAuth } from "../../context/AuthContext";
import { getAccessToken } from "../../utils/storage";
import { useNavigate as useNav6K } from "react-router-dom";
import { destination6K } from "../../services/aiService";

import {
    useRef,
    useState,
    useEffect
} from "react";

import {
    Mic,
    PhoneOff
} from "lucide-react";

import api from "../../services/api";

import {
    sendAssistantMessage
} from "../../services/aiService";

// ============================================================
// CRICKET AI MULTILINGUAL VOICE ENGINE
// ============================================================

const languages = {

    en:"English",

    kn:"Kannada",

    te:"Telugu",

    hi:"Hindi",

    ta:"Tamil",

    ml:"Malayalam",

    mr:"Marathi",

    bn:"Bengali",

    gu:"Gujarati",

    pa:"Punjabi"

};

// ============================================================
// SPOKEN LANGUAGE COMMANDS
// ============================================================

function languageCommand(text){

    const value=String(text||"")

        .toLowerCase()

        .replace(/[.!?]+$/g,"")

        .trim();

    for(const [code,name] of Object.entries(languages)){

        const pattern=new RegExp(

            "^(?:please )?" +

            "(?:speak in|speak|switch to|talk in|" +

            "continue in|respond in|reply in|" +

            "change language to|use) " +

            name +

            "(?: please)?$",

            "i"

        );

        if(pattern.test(value)){

            return code;

        }

    }

    return null;

}

// ============================================================
// MAIN COMPONENT
// ============================================================

// CRICKET VOICE AUTH 6O1
export default function VoiceCall(props) {

    const { user, loading } = useAuth();

    if (loading || !user || !getAccessToken()) {
        return null;
    }

    return (
        <AuthenticatedVoiceCall
            key={user._id || user.id || user.userId || "member"}
            {...props}
        />
    );
}

function AuthenticatedVoiceCall({

    language="en-IN",

    disabled=false,

    matchId,

    playerName

}){

    const modal=useRef(null);
  const go6K=useNav6K();

    const active=useRef(null);

    const [phase,setPhase]=useState("");

    const initial=String(language||"en")

        .toLowerCase()

        .split("-")[0];

    const [lang,setLang]=useState(

        Object.hasOwn(languages,initial)

            ?initial

            :"en"

    );

    // ========================================================
    // STOP MICROPHONE AND AUDIO
    // ========================================================

    function stop(reason=""){

        const session=active.current;

        active.current=null;

        if(session){

            clearTimeout(session.timer);

            session.abort.abort();

            try{

                session.mic?.abort();

            }catch{}

            try{

                session.player?.stop();

            }catch{}

            session.ctx.close().catch(()=>{});

        }

        if(!reason){

            modal.current?.close();

        }

        setPhase(reason);

    }

    // ========================================================
    // AUTOMATIC CLEANUP
    // ========================================================

    useEffect(()=>{

        const hide=()=>{

            if(document.hidden&&active.current){

                stop();

            }

        };

        document.addEventListener(
            "visibilitychange",
            hide
        );

        return ()=>{

            document.removeEventListener(
                "visibilitychange",
                hide
            );

            stop();

        };

    },[]);

    // ========================================================
    // BEGIN VOICE CONVERSATION
    // ========================================================

    function begin(){

        if(active.current){

            return;

        }

        if(!modal.current.open){

            modal.current.showModal();

        }

        const Recognition=

            window.SpeechRecognition||

            window.webkitSpeechRecognition;

        if(

            !Recognition||

            !window.AudioContext||

            !window.isSecureContext

        ){

            return stop(

                "Use Chrome or Edge on localhost or HTTPS."

            );

        }

        const session={

            id:crypto.randomUUID(),

            ctx:new AudioContext(),

            abort:new AbortController(),

            history:[],

            lang,

            quiet:0,

            mic:null,

            player:null,

            timer:null

        };

        active.current=session;

        const live=()=>active.current===session;

        function later(){

            if(live()){

                session.timer=setTimeout(

                    listen,

                    450

                );

            }

        }

        // ====================================================
        // CLOUD VOICE API
        // ====================================================

        async function voice(mode,text){

            const voiceToken = getAccessToken();

            if (!voiceToken) {

                throw new Error(
                    "Please log in to use voice assistance."
                );

            }


            const response=await api.post(

                "/ai/voice",

                {

                    mode,

                    text,

                    lang:session.lang

                },

                {

                    headers: {
                        Authorization: "Bearer " + voiceToken
                    },

                    signal: session.abort.signal,

                    timeout:100000

                }

            );

            if(!response.data?.success){

                throw new Error(

                    "Voice request failed"

                );

            }

            return response.data;

        }

        // ====================================================
        // GENERATE ANSWER
        // ====================================================

        async function respond(transcript){

            try{

                setPhase("Thinking");

                const question=

                    session.lang==="en"

                        ?transcript

                        :(await voice(

                            "input",

                            transcript

                        )).line;

                if(!live()){

                    return;

                }

                const clean=question

                    .toLowerCase()

                    .replace(/[.!?]+$/g,"")

                    .trim();

                if(

                    /^(end call|end the call|stop listening|goodbye|exit voice mode)$/

                        .test(clean)

                ){

                    return stop();

                }

                const requested=

                    languageCommand(question);

                let reply;

                // ============================================
                // CHANGE LANGUAGE
                // ============================================

                if(requested){

                    session.lang=requested;

                    setLang(requested);

                    reply=

                        "Sure. I will speak in "+

                        languages[requested]+

                        ".";

                }else{

                    // ========================================
                    // EXISTING AI AND DATABASE
                    // ========================================

                    const result=

                        await sendAssistantMessage({

                            question,

                            language:"en",

                            chatId:session.id,

                            history:session.history,

                            matchId,

                            playerName

                        });

                    if(!live()){

                        return;

                    }

                    

                    session.target =

                        destination6K(result);

                    reply=result?.answer;



                    if(

                        typeof reply!=="string"||

                        !reply.trim()

                    ){

                        throw new Error(

                            "Empty AI answer"

                        );

                    }

                    session.history=[

                        ...session.history,

                        {

                            role:"user",

                            content:question

                        },

                        {

                            role:"assistant",

                            content:reply

                        }

                    ].slice(-16);

                }

                if(reply.length>2000){

                    reply=

                        "That answer is too long to read aloud. " +

                        "Please ask for a shorter summary.";

                }

                // ============================================
                // NATURAL SPEECH CLEANUP
                // ============================================

                reply=reply

                    .replace(

                        /^Cricsheet dataset\s*\|\s*/i,

                        ""

                    )

                    .replace(

                        /\bV Kohli\b/g,

                        "Virat Kohli"

                    )

                    .replace(

                        /\bRG Sharma\b/g,

                        "Rohit Sharma"

                    )

                    .replace(

                        /\bJJ Bumrah\b/g,

                        "Jasprit Bumrah"

                    )

                    .replace(

                        /[*#_|]/g,

                        " "

                    )

                    .trim();

                setPhase("Preparing voice");

                const response=await voice(

                    "reply",

                    reply

                );

                if(!live()){

                    return;

                }

                // ============================================
                // PLAY GEMINI WAV AUDIO
                // ============================================

                const bytes=Uint8Array.from(

                    atob(response.audio),

                    char=>char.charCodeAt(0)

                );

                const buffer=

                    await session.ctx.decodeAudioData(

                        bytes.buffer

                    );

                if(!live()){

                    return;

                }

                const player=

                    session.ctx.createBufferSource();

                session.player=player;

                player.buffer=buffer;

                player.connect(

                    session.ctx.destination

                );

                player.onended=()=>{

                    if(!live()){

                        return;

                    }

                    

                    session.player=null;

                    // Navigate after spoken reply ends.

                    if(session.target){

                        const target=session.target;

                        session.target=null;

                        stop();

                        go6K(target);

                        return;

                    }



                    setPhase("Ready");

                    later();

                };

                setPhase("Speaking");

                player.start();

            }catch(error){

                if(!live()){

                    return;

                }

                console.error(

                    "Voice conversation failed",

                    error.response?.status||

                    error.message

                );

                stop(

                    error.response?.data?.message||

                    "Voice unavailable. Check backend and try again."

                );

            }

        }

        // ====================================================
        // MICROPHONE RECOGNITION
        // ====================================================

        function listen(){

            if(!live()){

                return;

            }

            const recognition=new Recognition();

            session.mic=recognition;

            recognition.lang=

                session.lang+"-IN";

            recognition.continuous=false;

            recognition.interimResults=false;

            recognition.maxAlternatives=1;

            let transcript="";

            setPhase("Listening");

            recognition.onresult=event=>{

                transcript=

                    event.results[0][0]

                        .transcript

                        .trim();

            };

            recognition.onerror=event=>{

                if(!live()){

                    return;

                }

                if(event.error==="no-speech"){

                    return;

                }

                if(event.error==="not-allowed"){

                    return stop(

                        "Allow microphone access and try again."

                    );

                }

                if(event.error==="network"){

                    return stop(

                        "Speech recognition network error."

                    );

                }

                stop(

                    "Microphone error: "+event.error

                );

            };

            recognition.onend=()=>{

                if(!live()){

                    return;

                }

                session.mic=null;

                if(transcript){

                    session.quiet=0;

                    respond(transcript);

                }else if(++session.quiet<3){

                    later();

                }else{

                    stop(

                        "Paused after silence."

                    );

                }

            };

            try{

                recognition.start();

            }catch{

                stop(

                    "Microphone could not start."

                );

            }

        }

        session.ctx.resume()

            .then(listen)

            .catch(()=>{

                if(live()){

                    stop(

                        "Allow audio playback and try again."

                    );

                }

            });

    }

    // ========================================================
    // VOICE BUTTON
    // ========================================================

    return (

        <>

            <button

                type="button"

                disabled={disabled}

                onClick={begin}

                aria-label="Start voice conversation"

                className="flex items-center gap-2 rounded-full bg-emerald-600 p-3 text-white transition hover:bg-emerald-500 disabled:opacity-50"

            >

                <Mic size={19}/>

                <span className="hidden sm:inline">

                    Voice

                </span>

            </button>

<dialog
  ref={modal}
  aria-label="AI voice conversation"
  onCancel={() => stop()}
  style={{
    margin:0,
    padding:0,
    border:0,
    borderRadius:0,
    width:"100vw",
    height:"100dvh",
    maxWidth:"none",
    maxHeight:"none",
    background:"#070d19",
    color:"white",
    outline:"none"
  }}
>

  <style>
    {'@keyframes cricketWave{from{transform:scaleY(.22);opacity:.5}to{transform:scaleY(1);opacity:1}} @media(prefers-reduced-motion:reduce){.voice-wave-bar{animation:none!important}}'}
  </style>

  <div
    style={{
      minHeight:"100dvh",
      display:"flex",
      flexDirection:"column",
      justifyContent:"space-between",
      alignItems:"center",
      padding:"40px 20px",
      boxSizing:"border-box"
    }}
  >

    <div className="text-sm text-slate-400">

<select
    aria-label="Voice language"
    value={lang}
    onChange={event=>{

        setLang(event.target.value);

        stop("Language changed. Tap Try again.");

    }}
    className="rounded-lg border-0 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none"
>

    {Object.entries(languages).map(([code,name])=>(

        <option
            key={code}
            value={code}
        >
            {name}
        </option>

    ))}

</select>

</div>

    <div className="flex flex-col items-center gap-10">

      <div
        aria-hidden="true"
        className="flex h-40 items-center justify-center gap-2"
      >

        {[22,42,65,92,58,110,78,125,82,55,96,65,44,30,18]
          .map((height,index) => (

            <span
              key={index}
              className="voice-wave-bar"
              style={{
                display:"block",
                width:"7px",
                height:phase==="Thinking"?24:height,
                borderRadius:"20px",

                background:
                  phase==="Speaking"
                    ? "#60a5fa"
                    : phase==="Thinking"
                    ? "#a78bfa"
                    : "#34d399",

                animationName:
                  active.current
                    ? "cricketWave"
                    : "none",

                animationDuration:
                  phase==="Speaking"
                    ? "0.35s"
                    : phase==="Thinking"
                    ? "1.1s"
                    : "0.8s",

                animationDelay:
                  -(index*0.17)+"s",

                animationTimingFunction:"ease-in-out",
                animationIterationCount:"infinite",
                animationDirection:"alternate",
                transition:"background .3s,height .3s"
              }}
            />

          ))}

      </div>

      <div
        role="status"
        aria-live="polite"
        className="max-w-sm text-center text-2xl font-medium text-slate-200"
      >
        {phase}
      </div>

      {!active.current && (

        <button
          type="button"
          onClick={begin}
          className="px-5 py-3 text-emerald-400"
        >
          Try again
        </button>

      )}

    </div>

    <button
      type="button"
      onClick={() => stop()}
      className="flex items-center gap-3 rounded-full bg-rose-600 px-8 py-4 font-semibold text-white transition hover:bg-rose-700"
    >

      <PhoneOff size={21}/>

      End call

    </button>

  </div>

</dialog>
</>
);
}
