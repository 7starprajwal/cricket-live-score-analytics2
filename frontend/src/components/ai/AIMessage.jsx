import { Bot, User } from "lucide-react";

const AIMessage = ({ message }) => {
  if (!message) return null;

  const isUser =
    message.role === "user" ||
    message.sender === "user";

  const content =
    message.content ||
    message.message ||
    message.text ||
    "";

  return (
    <div
      className={`flex gap-3 ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {!isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <Bot size={18} />
        </div>
      )}

      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[75%] ${
          isUser
            ? "rounded-br-md bg-emerald-600 text-white"
            : "rounded-bl-md bg-slate-100 text-slate-700"
        }`}
      >
        <p className="whitespace-pre-wrap">
          {content}
        </p>

        {message.timestamp && (
          <p
            className={`mt-2 text-[10px] ${
              isUser
                ? "text-emerald-100"
                : "text-slate-400"
            }`}
          >
            {new Date(
              message.timestamp
            ).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        )}
      </div>

      {isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600">
          <User size={18} />
        </div>
      )}
    </div>
  );
};

export default AIMessage;