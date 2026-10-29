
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
  "What is a powerplay in cricket?",
  "Explain the Duckworth-Lewis-Stern method.",
  "Who are the best performers in recent matches?",
  "How do cricket win predictions work?",
];

const AIAssistant = () => {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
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
      const history = messages.slice(-8).map(({ role, content }) => ({
        role,
        content,
      }));

      const result = await sendAssistantMessage({
        question: trimmedMessage,
        history,
      });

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
      inputRef.current?.focus();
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

    setMessages([]);
    setError("");
    setMessage("");
  };

  const handleSpeak = (text) => {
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

  const handleVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Voice input is not supported in this browser. Try a supported version of Chrome or Edge."
      );
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setError("");

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setMessage(transcript);
    };

    recognition.onerror = (event) => {
      setError(`Voice input failed: ${event.error}. You can type your question instead.`);
    };

    recognition.start();
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl flex-col">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <Brain size={27} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Cricket AI Assistant
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Your intelligent cricket companion
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Gemini AI
            </span>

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

        {/* Introduction */}
        <div className="mb-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 sm:flex">
              <Sparkles size={23} />
            </div>

            <div>
              <h2 className="mb-2 text-lg font-semibold">
                Ask anything about cricket
              </h2>
              <p className="max-w-3xl text-sm leading-6 text-slate-400">
                Explore cricket rules, match strategies, player statistics,
                performance analysis, and prediction concepts. Ask a question
                below to get started.
              </p>
            </div>
          </div>
        </div>

        {/* Chat area */}
        <div className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/50">
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
            <div className="flex items-center gap-3">
              <Bot className="text-emerald-400" size={22} />
              <div>
                <p className="font-semibold">AI Chat</p>
                <p className="text-xs text-slate-500">
                  Ask a cricket question
                </p>
              </div>
            </div>

            <span className="text-xs text-slate-500">
              {messages.length} messages
            </span>
          </div>

          <div className="flex-1 space-y-5 p-4 sm:p-6">
            {messages.length === 0 ? (
              <div className="flex min-h-[290px] flex-col items-center justify-center py-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                  <Bot size={34} />
                </div>

                <h3 className="text-lg font-semibold">
                  How can I help you today?
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
                  Choose a suggested question or type your own cricket-related
                  question below.
                </p>

                <div className="mt-6 grid w-full max-w-2xl gap-3 sm:grid-cols-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => handleSend(suggestion)}
                      disabled={loading}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-950/60 p-4 text-left text-sm text-slate-300 transition hover:border-emerald-500/50 hover:bg-emerald-500/5 disabled:opacity-50"
                    >
                      <span>{suggestion}</span>
                      <ChevronRight
                        size={17}
                        className="shrink-0 text-slate-500 transition group-hover:translate-x-1 group-hover:text-emerald-400"
                      />
                    </button>
                  ))}
                </div>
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
                          : "rounded-tl-sm border border-slate-700 bg-slate-800/80 text-slate-200"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-sm leading-7">
                        {chatMessage.content}
                      </p>

                      {!isUser && !chatMessage.isError && (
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

            <div ref={messagesEndRef} />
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
            className="border-t border-slate-800 bg-slate-950/70 p-4 sm:p-5"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-slate-700 bg-slate-900 p-2 focus-within:border-emerald-500/60">
              <textarea
                ref={inputRef}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question about cricket..."
                rows={1}
                disabled={loading}
                aria-label="Your cricket question"
                className="max-h-32 min-h-11 flex-1 resize-y bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-60"
              />

              <button
                type="button"
                onClick={handleVoiceInput}
                disabled={loading}
                title="Speak your question"
                aria-label="Speak your question"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-800 hover:text-emerald-400 disabled:opacity-40"
              >
                <Mic size={20} />
              </button>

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
