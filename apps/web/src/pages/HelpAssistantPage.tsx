import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  askAssistant,
  getAssistantStatus,
} from "../api/helpAssistantApi";

import type {
  AssistantHistoryItem,
  AssistantMode,
  AssistantSource,
} from "../api/helpAssistantApi";

import "./HelpAssistantPage.css";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: AssistantSource[];
  notice?: string | null;
};

const welcomeMessage: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi, I’m CloudOps Guide. I can help diagnose AWS deployment and API problems, explain CloudOps features, guide you through Jumper 3D and GameOps, or help you prepare a clear incident report. What would you like help with?",
};

const starterPrompts = [
  "Why can’t the deployed dashboard reach the API?",
  "Help me diagnose a failed ECS deployment.",
  "Where do I edit and deploy the web app?",
  "How are Jumper 3D scores and analytics saved?",
];

type HelpAssistantPageProps = {
  embedded?: boolean;
  contextLabel?: string;
};

function makeMessageId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function HelpAssistantPage({
  embedded = false,
  contextLabel = "CloudOps Command Center",
}: HelpAssistantPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    welcomeMessage,
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [mode, setMode] = useState<AssistantMode>("local");
  const [model, setModel] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState(
    "Checking assistant status...",
  );
  const conversationEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;

    getAssistantStatus()
      .then((status) => {
        if (!active) {
          return;
        }
        setMode(status.mode);
        setModel(status.model);
        setStatusMessage(status.message);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setMode("local");
        setModel(null);
        setStatusMessage("Local knowledge mode is available.");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isSending]);

  async function sendQuestion(question: string) {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || isSending) {
      return;
    }

    const history: AssistantHistoryItem[] = messages
      .filter((message) => message.id !== "welcome")
      .map((message) => ({
        role: message.role,
        content: message.content,
      }))
      .slice(-8);

    const userMessage: ChatMessage = {
      id: makeMessageId("user"),
      role: "user",
      content: trimmedQuestion,
    };

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setIsSending(true);

    try {
      const reply = await askAssistant(
        trimmedQuestion,
        history,
        `${contextLabel} · ${window.location.pathname}`,
      );

      setMode(reply.mode);
      setModel(reply.model);
      setStatusMessage(
        reply.mode === "ai"
          ? `Secure AI connected${reply.model ? ` · ${reply.model}` : ""}`
          : "Verified local CloudOps knowledge",
      );
      setMessages((current) => [
        ...current,
        {
          id: reply.requestId || makeMessageId("assistant"),
          role: "assistant",
          content: reply.answer,
          sources: reply.sources,
          notice: reply.notice,
        },
      ]);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "CloudOps Guide could not answer that question.";
      setMessages((current) => [
        ...current,
        {
          id: makeMessageId("error"),
          role: "assistant",
          content:
            `${message}\n\nCheck the backend ECS service and CloudWatch logs, then try again.`,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  function clearConversation() {
    setMessages([welcomeMessage]);
    setInput("");
  }

  return (
    <div
      className={`assistant-page${
        embedded ? " assistant-page-embedded" : ""
      }`}
    >
      <section className="assistant-header">
        <div className="assistant-brand">
          <div className="assistant-orb" aria-hidden="true">
            AI
          </div>

          <div>
            <span className="assistant-eyebrow">
              CloudOps intelligent support
            </span>
            <h1>CloudOps Guide</h1>
            <p>
              Context-aware help for services, accounts, incidents,
              editable code, Jumper 3D, and GameOps.
            </p>
          </div>
        </div>

        <div className="assistant-header-actions">
          <div
            className={`assistant-mode assistant-mode-${mode}`}
            title={statusMessage}
          >
            <span aria-hidden="true" />
            <div>
              <strong>
                {mode === "ai" ? "AI connected" : "Local knowledge"}
              </strong>
              <small>{model || "Private and available offline"}</small>
            </div>
          </div>

          <button
            type="button"
            className="assistant-clear"
            onClick={clearConversation}
            disabled={isSending || messages.length === 1}
          >
            Clear chat
          </button>
        </div>
      </section>

      <div className="assistant-workspace">
        <aside className="assistant-capabilities">
          <div>
            <span className="assistant-panel-label">Built to help with</span>
            <h2>Operational answers, not generic guesses</h2>
          </div>

          <ul>
            <li>
              <strong>Service diagnostics</strong>
              <span>Pipeline failures, ECS health, crashes, and API reachability</span>
            </li>
            <li>
              <strong>CloudOps guidance</strong>
              <span>Users, security, incidents, settings, and AWS deployment</span>
            </li>
            <li>
              <strong>GameOps support</strong>
              <span>Jumper 3D, player results, analytics, and leaderboards</span>
            </li>
            <li>
              <strong>Safer conversations</strong>
              <span>Bounded requests with no command or file execution</span>
            </li>
          </ul>

          <div className="assistant-safety-note">
            <strong>Keep secrets private</strong>
            <p>
              Remove passwords, tokens, API keys, and personal data before
              pasting logs.
            </p>
          </div>
        </aside>

        <section className="assistant-chat" aria-label="CloudOps Guide chat">
          <div className="assistant-chat-status">
            <span>
              <i aria-hidden="true" />
              {statusMessage}
            </span>
            <small>Answers are guidance only; no actions run automatically.</small>
          </div>

          <div className="assistant-messages" aria-live="polite">
            {messages.map((message) => (
              <article
                className={`assistant-message assistant-message-${message.role}`}
                key={message.id}
              >
                <div className="assistant-avatar" aria-hidden="true">
                  {message.role === "assistant" ? "AI" : "You"}
                </div>

                <div className="assistant-bubble">
                  <span className="assistant-speaker">
                    {message.role === "assistant"
                      ? "CloudOps Guide"
                      : "You"}
                  </span>
                  <p>{message.content}</p>

                  {message.notice && (
                    <div className="assistant-notice">{message.notice}</div>
                  )}

                  {message.sources && message.sources.length > 0 && (
                    <div className="assistant-sources">
                      <span>Knowledge used</span>
                      <div>
                        {message.sources.map((source) => (
                          <span key={source.id}>
                            {source.category} · {source.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            ))}

            {messages.length === 1 && (
              <div className="assistant-prompts">
                <span>Try asking</span>
                <div>
                  {starterPrompts.map((prompt) => (
                    <button
                      type="button"
                      key={prompt}
                      onClick={() => sendQuestion(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isSending && (
              <article className="assistant-message assistant-message-assistant">
                <div className="assistant-avatar" aria-hidden="true">
                  AI
                </div>
                <div className="assistant-bubble assistant-thinking">
                  <span />
                  <span />
                  <span />
                  <small>Reviewing CloudOps knowledge...</small>
                </div>
              </article>
            )}

            <div ref={conversationEndRef} />
          </div>

          <form
            className="assistant-composer"
            onSubmit={(event) => {
              event.preventDefault();
              sendQuestion(input);
            }}
          >
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendQuestion(input);
                }
              }}
              maxLength={2000}
              rows={2}
              placeholder="Ask about an error, service, feature, or GameOps task..."
              disabled={isSending}
              aria-label="Message CloudOps Guide"
            />

            <div className="assistant-composer-footer">
              <span>{input.length.toLocaleString()} / 2,000</span>
              <button
                type="submit"
                disabled={isSending || !input.trim()}
              >
                {isSending ? "Thinking..." : "Send question"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
