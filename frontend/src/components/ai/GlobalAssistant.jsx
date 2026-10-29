import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation } from "react-router-dom";
import {
  Bot,
  Mic,
  Send,
  Square,
  Trash2,
  Volume2,
  X,
  Minus,
} from "lucide-react";

import { sendAssistantMessage } from "../../services/aiService";

import {
  speechInputSupported,
  speechOutputSupported,
  useSpeechInput,
  useSpeechOutput,
} from "../../hooks/useSpeech";

const LANGUAGES = [
  { code: "en-IN", label: "English", instruction: "English" },
  { code: "kn-IN", label: "ಕನ್ನಡ", instruction: "Kannada" },
  { code: "hi-IN", label: "हिन्दी", instruction: "Hindi" },
  { code: "ta-IN", label: "தமிழ்", instruction: "Tamil" },
  { code: "te-IN", label: "తెలుగు", instruction: "Telugu" },
  { code: "ml-IN", label: "മലയാളം", instruction: "Malayalam" },
];

const SUGGESTIONS = {
  match: [
    "What is the current score?",
    "Who is batting now?",
    "Tell me the venue and start time",
  ],
  player: [
    "How has this player performed?",
    "What are this player's career numbers?",
  ],
  general: [
    "What are the current live matches?",
    "Explain the DLS method",
    "What is a powerplay?",
    "How do ML predictions work here?",
  ],
};

function routeContext(pathname, search) {
  const match = /^\/matches\/([^/?#]+)/.exec(pathname);

  if (match) {
    return {
      kind: "match",
      matchId: decodeURIComponent(match[1]),
    };
  }

  const player = /^\/players\/([^/?#]+)/.exec(pathname);

  if (player && player[1] !== "compare") {
    const params = new URLSearchParams(search);

    return {
      kind: "player",
      playerName:
        params.get("name") || decodeURIComponent(player[1]),
    };
  }

  return { kind: "general" };
}

export default function GlobalAssistant() {
  const { pathname, search } = useLocation();

  const ctx = useMemo(
    () => routeContext(pathname, search),
    [pathname, search]
  );

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState("en-IN");
  const [micNoticeSeen, setMicNoticeSeen] = useState(false);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const sendingRef = useRef(false);

  const {
    listening,
    error: micError,
    start,
    stop: stopListening,
  } = useSpeechInput(setInput);

  const {
    speakingId,
    speak,
    stop: stopSpeaking,
  } = useSpeechOutput();

  const selectedLanguage =
    LANGUAGES.find((item) => item.code === language) || LANGUAGES[0];

  const close = useCallback(() => {
    stopListening();
    stopSpeaking();
    setOpen(false);
  }, [stopListening, stopSpeaking]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") close();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, close]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [messages, busy, open, error]);

  useEffect(() => {
    if (!open) return undefined;

    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [open]);

  const send = async (text) => {
    const question = (text ?? input).trim();

    if (!question || sendingRef.current) return;

    sendingRef.current = true;

    stopListening();
    stopSpeaking();

    setError("");
    setBusy(true);
    setInput("");

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
    };

    setMessages((previous) => [...previous, userMessage]);

    try {
      const history = messages.slice(-8).map(({ role, content }) => ({
        role,
        content,
      }));

      const languageInstruction =
        `Answer entirely in ${selectedLanguage.instruction}. ` +
        "Use natural, easy-to-understand language. " +
        "For cricket questions, use only the match/player information " +
        "provided by the backend. Do not invent live scores, deliveries, " +
        "wickets, players, or commentary. If data is unavailable, say so. " +
        "Keep the answer concise and suitable for reading aloud.";

      const data = await sendAssistantMessage({
        question:
          `${languageInstruction}\n\nUser question: ${question}`,
        history,
        matchId: ctx.matchId,
        playerName: ctx.playerName,
      });

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            data?.answer ||
            "I couldn't generate an answer. Please try again.",
          source: data?.source,
          used: data?.used,
          ctxKind: ctx.kind,
        },
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "The assistant could not answer. Please try again."
      );
    } finally {
      sendingRef.current = false;
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  const contextLabel =
    ctx.kind === "match"
      ? "Current match page"
      : ctx.kind === "player"
        ? `Player: ${ctx.playerName}`
        : "General cricket questions";

  const clearConversation = () => {
    if (busy) return;

    stopSpeaking();
    setMessages([]);
    setError("");
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Assistant"
          title="Ask Cricket AI"
          style={{
            bottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))",
            right: "max(1rem, env(safe-area-inset-right, 0px))",
          }}
          className="fixed z-[100] flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-600 text-white shadow-xl transition hover:scale-105 hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
        >
          <Bot className="h-7 w-7" />
          <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-400" />
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="Cricket AI Assistant"
          aria-modal="false"
          style={{
            bottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))",
            right: "max(0.75rem, env(safe-area-inset-right, 0px))",
            maxHeight:
              "calc(100dvh - 7.5rem - env(safe-area-inset-bottom, 0px))",
          }}
          className="fixed z-[100] flex h-[min(650px,78dvh)] w-[min(420px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-[420px]"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 bg-emerald-700 px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Bot className="h-6 w-6" />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold">Cricket AI Assistant</p>
                <p className="truncate text-[11px] text-emerald-100">
                  {contextLabel}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  aria-label="Clear conversation"
                  title="Clear conversation"
                  onClick={clearConversation}
                  disabled={busy}
                  className="rounded-lg p-2 transition hover:bg-emerald-800 disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                aria-label="Minimize assistant"
                title="Minimize"
                onClick={close}
                className="rounded-lg p-2 transition hover:bg-emerald-800"
              >
                <Minus className="h-4 w-4" />
              </button>

              <button
                type="button"
                aria-label="Close assistant"
                title="Close"
                onClick={close}
                className="rounded-lg p-2 transition hover:bg-emerald-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div
            className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4"
            aria-live="polite"
          >
            {messages.length === 0 && (
              <div className="py-2 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Bot className="h-7 w-7" />
                </div>

                <p className="text-sm font-semibold text-slate-800">
                  How can I help with cricket?
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Ask about matches, players, scores, cricket rules, or predictions.
                </p>

                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS[ctx.kind].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => send(suggestion)}
                      disabled={busy}
                      className="rounded-full border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-600 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => {
              const isUser = message.role === "user";

              return (
                <div
                  key={message.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-6 ${
                      isUser
                        ? "rounded-br-md bg-emerald-700 text-white"
                        : "rounded-bl-md bg-slate-100 text-slate-800"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">
                      {message.content}
                    </p>

                    {!isUser && (
                      <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-1 text-[10px] text-slate-500">
                        <span>
                          {message.source === "gemini"
                            ? "Gemini AI"
                            : "Cricket assistant"}
                          {message.ctxKind === "match" && !message.used?.match
                            ? " · match data may be unavailable"
                            : ""}
                        </span>

                        {speechOutputSupported &&
                          (speakingId === message.id ? (
                            <button
                              type="button"
                              aria-label="Stop speaking"
                              title="Stop speaking"
                              onClick={stopSpeaking}
                              className="rounded p-1 text-red-600 hover:bg-red-50"
                            >
                              <Square className="h-4 w-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label="Read answer aloud"
                              title="Read answer aloud"
                              onClick={() => speak(message.id, message.content)}
                              className="rounded p-1 hover:bg-slate-200 hover:text-emerald-700"
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {busy && (
              <div
                className="flex items-center gap-2 text-xs text-slate-500"
                role="status"
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                Cricket AI is thinking...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="break-words rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700"
              >
                {error}
                <button
                  type="button"
                  onClick={() => setError("")}
                  className="ml-2 font-semibold underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="shrink-0 border-t border-slate-200 bg-white p-3">
            {listening && (
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-red-600" role="status">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                Listening... speak now
              </p>
            )}

            {micError && (
              <p role="alert" className="mb-2 text-xs text-amber-700">
                {micError}
              </p>
            )}

            {!micNoticeSeen && speechInputSupported && (
              <p className="mb-2 text-[10px] leading-4 text-slate-500">
                Select your language before using the microphone.
              </p>
            )}

            {!speechInputSupported && (
              <p className="mb-2 text-[10px] text-slate-400">
                Voice input is unavailable in this browser. You can still type.
              </p>
            )}

            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="assistant-language"
                className="text-xs font-medium text-slate-600"
              >
                Response and microphone language
              </label>

              <select
                id="assistant-language"
                value={language}
                onChange={(event) => {
                  stopListening();
                  stopSpeaking();
                  setLanguage(event.target.value);
                }}
                className="max-w-40 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
              >
                {LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-emerald-500 focus-within:bg-white">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    send();
                  }
                }}
                rows={1}
                maxLength={500}
                aria-label="Ask a cricket question"
                placeholder={
                  listening ? "Listening..." : "Ask anything about cricket..."
                }
                className="max-h-24 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />

              {speechInputSupported && (
                <button
                  type="button"
                  aria-label={listening ? "Stop voice input" : "Start voice input"}
                  title={listening ? "Stop listening" : `Speak in ${selectedLanguage.label}`}
                  onClick={() => {
                    setMicNoticeSeen(true);
                    if (listening) {
                      stopListening();
                    } else {
                      start(language);
                    }
                  }}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    listening
                      ? "bg-red-100 text-red-600"
                      : "text-slate-500 hover:bg-slate-200"
                  }`}
                >
                  {listening ? (
                    <Square className="h-4 w-4" />
                  ) : (
                    <Mic className="h-5 w-5" />
                  )}
                </button>
              )}

              <button
                type="button"
                aria-label="Send question"
                title="Send question"
                onClick={() => send()}
                disabled={!input.trim() || busy}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white transition hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-center text-[10px] text-slate-400">
              Press Enter to send · Shift + Enter for a new line
            </p>
          </div>
        </section>
      )}
    </>
  );
}