import ReactMarkdown from "react-markdown";

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={[
          "max-w-[85%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed",
          isUser
            ? "bg-primary text-primary-foreground"
            : "border border-border/70 bg-card/70 text-foreground",
        ].join(" ")}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="space-y-2 [&_a]:text-primary [&_a]:underline [&_li]:ml-4 [&_li]:list-disc [&_ol]:space-y-1 [&_p]:leading-relaxed [&_strong]:font-medium [&_ul]:space-y-1">
            <ReactMarkdown>{message.content || "…"}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}