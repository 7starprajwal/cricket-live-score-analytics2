import { useEffect as useVoiceCleanup } from "react";
import { useNavigate as useNav6K } from "react-router-dom";
import { destination6K } from "../../services/aiService";
import VoiceCall from "../../components/ai/VoiceCall";

import { useRef, useState } from "react";
import {
  Bot,
  Brain,
  ChevronRight,
  Mic,
  Send,
  Sparkles,
  User,
  Volume2,
  X,
  LoaderCircle,
  Trash2,
} from "lucide-react";

import { sendAssistantMessage } from "../../services/aiService";

const suggestions = [
  "Who won the Orange Cap in IPL 2025?",
  "Compare King Kohli and Hitman in IPL 2025",
  "Who took the most wickets in IPL 2025?",
  "How many runs did Virat Kohli score in IPL 2025?",
];

import {
  useAuth
} from "../../context/AuthContext";

const AIAssistant = () => {
  const go6K=useNav6K();

  const {
    user,
    loading: authLoading
  } = useAuth();

  if (authLoading) {

    return null;

  }

  return (

    <ChatPanel

      key={

        user?._id ||

        user?.id ||

        user?.userId ||

        (user ? "member" : "guest")

      }

    />

  );

}

function ChatPanel() {

  useVoiceCleanup(() => {

    return () => {

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

    };

  }, []);


  const {
    user: voiceUser,
    loading: voiceAuthLoading
  } = useAuth();

  const canUseVoice = Boolean(
    voiceUser && !voiceAuthLoading
  );


  const [chatId, setChatId] = useState(

    () => crypto.randomUUID()

  );
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      const list = messagesEndRef.current?.parentElement;

      list?.scrollTo({
        behavior: "smooth",
        top: list.scrollHeight,
      });
    });
  };

  const handleSend = async (text = message) => {
    const trimmedMessage = text.trim();

    if (!trimmedMessage || loading) return;

    const userMessage = {
      id: `${Date.now()}-user`,
      role: "user",
      content: trimmedMessage,
    };

    // Save the question immediately.
    setMessages((previous) => [...previous, userMessage]);
    setMessage("");
    setError("");
    setLoading(true);
    scrollToBottom();

    try {
      // Send recent conversation context to the backend.
      const history = messages.slice(-16).map(({ role, content }) => ({
        role,
        content,
      }));

      const result = await sendAssistantMessage({

        chatId,
        question: trimmedMessage,
        history,
      });

      

      const target = destination6K(result);

      if(target){

        go6K(target);

        return;

      }

      const answer =
        typeof result?.answer === "string"
          ? result.answer
          : "I couldn't generate an answer. Please try again.";

      setMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          content: answer,
        },
      ]);
    } catch (err) {
      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Unable to connect to the AI assistant. Please try again.";

      setError(errorMessage);

      setMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-error`,
          role: "assistant",
          content: `Sorry, I couldn't answer that question. ${errorMessage}`,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
      scrollToBottom();
      inputRef.current?.focus({preventScroll:true});
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    if (loading) return;

    setChatId(crypto.randomUUID());

    setMessages([]);
    setError("");
    setMessage("");
  };

  const handleSpeak = (text) => {

    if (!canUseVoice) {
      return;
    }

    if (!("speechSynthesis" in window)) {
      setError("Speech playback is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;

    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="ai-room min-h-0 bg-slate-950 px-4 pt-3 text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex h-full max-w-3xl flex-col">
        {/* Header */}
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <Brain size={27} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight sm:text-2xl">
                Cricket AI Assistant
              </h1>
              <p className="mt-1 hidden text-sm text-slate-400 sm:block">
                Scores, statistics and conversations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleClearChat}
              disabled={loading || messages.length === 0}
              className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              title="Clear conversation"
            >
              <Trash2 size={16} />
              <span className="hidden sm:inline">Clear chat</span>
            </button>
          </div>
        </div>

        

        <div className="flex min-h-0 flex-1 flex-col">

          <div className="ai-messages min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain py-4 sm:px-4">
            {messages.length === 0 ? (
              

              <div className="flex min-h-[90%] flex-col items-center justify-center text-center">

                <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">

                  Ask Cricket AI

                </h2>

                <p className="mt-3 text-sm text-slate-400">

                  {canUseVoice ? "Type a question or tap Voice to talk." : "Ask about a match, a player or anything else."}

                </p>

              </div>

            ) : (

              messages.map((chatMessage) => {
                const isUser = chatMessage.role === "user";

                return (
                  <div
                    key={chatMessage.id}
                    className={`flex items-start gap-3 ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isUser && (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                        <Bot size={19} />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[78%] ${
                        isUser
                          ? "rounded-tr-sm bg-emerald-600 text-white"
                          : chatMessage.isError
                          ? "rounded-tl-sm border border-red-500/20 bg-red-500/10 text-red-200"
                          : "text-slate-200"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-base leading-7">
                        {chatMessage.content}
                      </p>

                      {canUseVoice && !isUser && !chatMessage.isError && (
                        <button
                          type="button"
                          onClick={() => handleSpeak(chatMessage.content)}
                          className="mt-3 flex items-center gap-2 text-xs text-slate-400 transition hover:text-emerald-400"
                          title="Read answer aloud"
                        >
                          <Volume2 size={15} />
                          Read aloud
                        </button>
                      )}
                    </div>

                    {isUser && (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-700 text-slate-200">
                        <User size={19} />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Bot size={19} />
                </div>

                <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-slate-700 bg-slate-800/80 px-4 py-3 text-sm text-slate-300">
                  <LoaderCircle size={16} className="animate-spin text-emerald-400" />
                  Gemini is thinking...
                </div>
              </div>
            )}

            {messages.length > 0 && <div ref={messagesEndRef} />}
          </div>

          {/* Error status */}
          {error && (
            <div
              role="status"
              className="mx-4 mb-3 flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200 sm:mx-6"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError("")}
                className="shrink-0 text-red-300 hover:text-white"
                aria-label="Dismiss error"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleSend();
            }}
            className="shrink-0 bg-slate-950 py-3"
          >
            <div className="flex items-end gap-2 rounded-3xl border border-slate-700 bg-slate-900 p-3 focus-within:border-emerald-500/60">
              <textarea
                ref={inputRef}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything..."
                rows={1}
                disabled={loading}
                aria-label="Your cricket question"
                className="max-h-32 min-h-11 min-w-0 flex-1 resize-y bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-60"
              />

              {canUseVoice && (
<VoiceCall language={voiceUser?.preferences?.language || "en"} disabled={loading} />
)}
              <button
                type="submit"
                disabled={loading || !message.trim()}
                title="Send message"
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? (
                  <LoaderCircle size={19} className="animate-spin" />
                ) : (
                  <Send size={19} />
                )}
              </button>
            </div>

            <p className="mt-3 text-center text-xs text-slate-500">
              AI-generated answers may be inaccurate. Verify important match
              statistics with reliable sources.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
