import { Mic, Send } from "lucide-react";
import { useState } from "react";

const AIInput = ({
  onSend,
  onVoice,
  loading = false,
  placeholder = "Ask about a match, player, team or cricket analytics...",
}) => {
  const [value, setValue] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    const message = value.trim();

    if (!message || loading) {
      return;
    }

    onSend?.(message);
    setValue("");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmit(event);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
    >
      <textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={1}
        disabled={loading}
        className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-3 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
      />

      {onVoice && (
        <button
          type="button"
          onClick={onVoice}
          disabled={loading}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Voice input"
        >
          <Mic size={19} />
        </button>
      )}

      <button
        type="submit"
        disabled={loading || !value.trim()}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
        aria-label="Send message"
      >
        <Send size={18} />
      </button>
    </form>
  );
};

export default AIInput;