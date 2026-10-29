import { Bot, Sparkles } from "lucide-react";
import { useState } from "react";
import AIInput from "./AIInput";
import AIMessage from "./AIMessage";

const AIChat = ({
  messages = [],
  onSend,
  onVoice,
  loading = false,
}) => {
  const [localMessages, setLocalMessages] = useState([]);

  const chatMessages =
    messages.length > 0 ? messages : localMessages;

  const handleSend = async (message) => {
    if (!message.trim() || loading) {
      return;
    }

    if (messages.length === 0) {
      setLocalMessages((previous) => [
        ...previous,
        {
          role: "user",
          content: message,
          timestamp: new Date().toISOString(),
        },
      ]);
    }

    await onSend?.(message);
  };

  return (
    <div className="flex min-h-[600px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
          <Bot size={22} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="font-black text-slate-900">
              Cricket AI Assistant
            </h2>

            <Sparkles
              size={15}
              className="text-emerald-500"
            />
          </div>

          <p className="mt-0.5 text-xs text-slate-400">
            Ask about matches, players, teams and cricket analytics
          </p>
        </div>

        <div className="hidden rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700 sm:block">
          AI
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
        {chatMessages.length === 0 ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Bot size={32} />
            </div>

            <h3 className="mt-5 text-xl font-black text-slate-900">
              How can I help?
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              Ask questions about cricket matches, player
              statistics, teams, historical performances or
              analytics.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {[
                "Who scored the most runs?",
                "Explain this player's form",
                "Predict the innings score",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleSend(suggestion)}
                  disabled={loading}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          chatMessages.map((message, index) => (
            <AIMessage
              key={
                message.id ||
                `${message.timestamp || "message"}-${index}`
              }
              message={message}
            />
          ))
        )}

        {loading && (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Bot size={18} />
            </div>

            <div className="rounded-2xl rounded-bl-md bg-slate-100 px-4 py-3">
              <div className="flex gap-1">
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:150ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="border-t border-slate-200 bg-slate-50 p-3 sm:p-4">
        <AIInput
          onSend={handleSend}
          onVoice={onVoice}
          loading={loading}
        />

        <p className="mt-2 text-center text-[10px] text-slate-400">
          AI responses are generated from available cricket data and analytics.
        </p>
      </div>
    </div>
  );
};

export default AIChat;