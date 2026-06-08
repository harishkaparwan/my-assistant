import {
  AttachmentPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useAui,
  useMessage,
} from "@assistant-ui/react";
import type {
  FileMessagePartProps,
  ImageMessagePartProps,
  TextMessagePartProps,
} from "@assistant-ui/react";
import {
  ArrowUp,
  Bot,
  ChevronRight,
  ClipboardList,
  FileText,
  HelpCircle,
  ImageIcon,
  Maximize2,
  MessageCircle,
  Minus,
  Paperclip,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { type CSSProperties, type FormEvent, useMemo, useState } from "react";
import { normalizeAssistantConfig, sizeToCss } from "../config";
import { AssistantRuntimeBoundary } from "../runtime";
import type {
  AssistantMicroAppConfig,
  QuestionnaireQuestion,
  ResolvedAssistantConfig,
} from "../types";
import "../styles.css";

export type AssistantMicroAppProps = {
  config?: AssistantMicroAppConfig;
};

export function AssistantMicroApp({ config }: AssistantMicroAppProps) {
  const resolved = useMemo(() => normalizeAssistantConfig(config), [config]);
  const [open, setOpen] = useState(resolved.defaultOpen);
  const isAlwaysOpen =
    resolved.position === "inline" ||
    resolved.position === "full-page" ||
    resolved.conversationStyle === "full-page";
  const showLauncher = !open && !isAlwaysOpen;
  const cssVars = useMemo(() => createCssVars(resolved), [resolved]);

  if (showLauncher) {
    return (
      <div
        className={rootClassName(resolved, false)}
        style={cssVars}
        data-assistant-micro-app
      >
        <button
          className="aui-launcher"
          type="button"
          onClick={() => setOpen(true)}
          aria-label={resolved.launcherLabel}
        >
          <MessageCircle aria-hidden="true" />
          <span>{resolved.launcherLabel}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={rootClassName(resolved, true)}
      style={cssVars}
      data-assistant-micro-app
    >
      <section className="aui-panel" aria-label={resolved.title}>
        <header className="aui-header">
          <div className="aui-brand-mark" aria-hidden="true">
            {iconForStyle(resolved.conversationStyle)}
          </div>
          <div className="aui-title-block">
            <h2>{resolved.title}</h2>
            <p>{resolved.subtitle}</p>
          </div>
          <div className="aui-header-actions">
            {resolved.conversationStyle !== "full-page" && (
              <button
                className="aui-icon-button"
                type="button"
                title={open ? "Minimize" : "Open"}
                aria-label={open ? "Minimize" : "Open"}
                onClick={() => setOpen((value) => !value)}
              >
                {open ? <Minus aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
              </button>
            )}
            {!isAlwaysOpen && (
              <button
                className="aui-icon-button"
                type="button"
                title="Close"
                aria-label="Close"
                onClick={() => setOpen(false)}
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>
        </header>
        <AssistantRuntimeBoundary config={resolved}>
          <AssistantThread config={resolved} />
        </AssistantRuntimeBoundary>
      </section>
    </div>
  );
}

type QAItem = {
  id: string;
  question: string;
  answer: string;
  error: boolean;
  loading: boolean;
};

async function callInlineChat(
  config: ResolvedAssistantConfig,
  question: string,
): Promise<string> {
  if (config.backendProtocol === "mock") {
    await new Promise((resolve) => setTimeout(resolve, 700));
    return `I received: "${question}". Connect your backend via the \`api\` config to get real AI responses.`;
  }
  const response = await fetch(config.api, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...config.headers },
    body: JSON.stringify({
      messages: [{ role: "user", content: [{ type: "text", text: question }] }],
    }),
  });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  const data: unknown = await response.json();
  return extractInlineChatText(data);
}

function extractInlineChatText(data: unknown): string {
  if (typeof data === "string") return data;
  if (Array.isArray(data)) {
    return (data as Array<{ type?: string; text?: string }>)
      .filter((p) => p.type === "text")
      .map((p) => p.text ?? "")
      .join("\n");
  }
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const text = obj.text ?? obj.answer ?? obj.message ?? obj.response ?? obj.output;
    if (typeof text === "string") return text;
    if (Array.isArray(obj.content)) {
      return (obj.content as Array<{ type?: string; text?: string }>)
        .filter((p) => p.type === "text")
        .map((p) => p.text ?? "")
        .join("\n");
    }
  }
  return JSON.stringify(data);
}

function InlineChatSurface({ config }: { config: ResolvedAssistantConfig }) {
  const [items, setItems] = useState<QAItem[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const question = inputValue.trim();
    if (!question || isSubmitting) return;
    const id = String(Date.now());
    setInputValue("");
    setIsSubmitting(true);
    setItems((prev) => [
      { id, question, answer: "", error: false, loading: true },
      ...prev,
    ]);
    try {
      const answer = await callInlineChat(config, question);
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, answer, loading: false } : item,
        ),
      );
    } catch {
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                answer: "Could not get a response. Please try again.",
                error: true,
                loading: false,
              }
            : item,
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="aui-inline-chat">
      <form className="aui-inline-chat-form" onSubmit={handleSubmit}>
        <label className="aui-search aui-inline-chat-search">
          <Search aria-hidden="true" />
          <input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={config.placeholder}
            disabled={isSubmitting}
            autoFocus
          />
          <button
            className="aui-send-button"
            type="submit"
            disabled={!inputValue.trim() || isSubmitting}
            title="Send"
            aria-label="Send"
          >
            {isSubmitting ? (
              <span className="aui-typing" aria-label="Sending">
                <span />
                <span />
                <span />
              </span>
            ) : (
              <Send aria-hidden="true" />
            )}
          </button>
        </label>
      </form>

      {items.length === 0 ? (
        <div className="aui-qa-empty">
          <MessageCircle aria-hidden="true" />
          <p>{config.welcomeMessage}</p>
        </div>
      ) : (
        <div className="aui-qa-cards">
          {items.map((item) => (
            <article className="aui-qa-card" key={item.id}>
              <div className="aui-qa-card-question">
                <span className="aui-qa-label aui-qa-q-label" aria-hidden="true">
                  Q
                </span>
                <p>{item.question}</p>
              </div>
              {item.loading ? (
                <div className="aui-qa-card-answer">
                  <span className="aui-qa-label aui-qa-a-label" aria-hidden="true">
                    A
                  </span>
                  <span className="aui-typing" aria-label="Loading answer">
                    <span />
                    <span />
                    <span />
                  </span>
                </div>
              ) : (
                <div
                  className={`aui-qa-card-answer${
                    item.error ? " aui-qa-error" : ""
                  }`}
                >
                  <span className="aui-qa-label aui-qa-a-label" aria-hidden="true">
                    A
                  </span>
                  <p>{item.answer}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function AssistantThread({ config }: { config: ResolvedAssistantConfig }) {
  if (config.conversationStyle === "inline-chat") {
    return <InlineChatSurface config={config} />;
  }
  return (
    <ThreadPrimitive.Root className="aui-thread">
      <ThreadPrimitive.Viewport className="aui-viewport" autoScroll>
        <ThreadPrimitive.Empty>
          <StarterSurface config={config} />
        </ThreadPrimitive.Empty>
        <ThreadPrimitive.Messages
          components={{
            UserMessage,
            AssistantMessage,
            SystemMessage,
          }}
        />
        <ThreadPrimitive.ViewportFooter className="aui-footer">
          <Composer config={config} />
        </ThreadPrimitive.ViewportFooter>
      </ThreadPrimitive.Viewport>
    </ThreadPrimitive.Root>
  );
}

function StarterSurface({ config }: { config: ResolvedAssistantConfig }) {
  if (config.conversationStyle === "faq") return <FaqSurface config={config} />;
  if (config.conversationStyle === "questionnaire") {
    return <QuestionnaireSurface config={config} />;
  }

  return (
    <div className="aui-empty">
      <div className="aui-empty-icon" aria-hidden="true">
        <Sparkles />
      </div>
      <p>{config.welcomeMessage}</p>
    </div>
  );
}

function FaqSurface({ config }: { config: ResolvedAssistantConfig }) {
  const aui = useAui();
  const [query, setQuery] = useState("");
  const items = config.faqItems.filter((item) => {
    const haystack = `${item.question} ${item.answer}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  return (
    <div className="aui-faq">
      <label className="aui-search">
        <Search aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search"
        />
      </label>
      <div className="aui-faq-list">
        {items.map((item) => (
          <article className="aui-faq-item" key={item.question}>
            <div>
              <h3>{item.question}</h3>
              <p>{item.answer}</p>
            </div>
            <button
              className="aui-icon-button"
              type="button"
              aria-label={`Ask: ${item.question}`}
              title="Ask"
              onClick={() =>
                aui.thread().append({
                  role: "user",
                  content: [
                    {
                      type: "text",
                      text: item.prompt ?? item.question,
                    },
                  ],
                  startRun: true,
                })
              }
            >
              <ChevronRight aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

function QuestionnaireSurface({ config }: { config: ResolvedAssistantConfig }) {
  const aui = useAui();
  const questionnaire = config.questionnaire;
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});

  const setAnswer = (id: string, value: string | string[]) => {
    setAnswers((current) => ({ ...current, [id]: value }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const prompt = createQuestionnairePrompt(questionnaire.questions, answers, config);
    aui.thread().append({
      role: "user",
      content: [{ type: "text", text: prompt }],
      startRun: true,
    });
  };

  return (
    <form className="aui-questionnaire" onSubmit={submit}>
      <div className="aui-form-heading">
        <ClipboardList aria-hidden="true" />
        <div>
          <h3>{questionnaire.title}</h3>
          {questionnaire.description && <p>{questionnaire.description}</p>}
        </div>
      </div>
      {questionnaire.questions.map((question) => (
        <QuestionField
          key={question.id}
          question={question}
          value={answers[question.id]}
          onChange={(value) => setAnswer(question.id, value)}
        />
      ))}
      <button className="aui-primary-button" type="submit">
        <ArrowUp aria-hidden="true" />
        <span>{questionnaire.submitLabel ?? "Start"}</span>
      </button>
    </form>
  );
}

function QuestionField({
  question,
  value,
  onChange,
}: {
  question: QuestionnaireQuestion;
  value: string | string[] | undefined;
  onChange(value: string | string[]): void;
}) {
  const type = question.type ?? "text";

  if (type === "textarea") {
    return (
      <label className="aui-field">
        <span>{question.label}</span>
        <textarea
          required={question.required}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    );
  }

  if (type === "select") {
    return (
      <label className="aui-field">
        <span>{question.label}</span>
        <select
          required={question.required}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="" />
          {(question.options ?? []).map((option) => (
            <option value={option} key={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (type === "radio") {
    return (
      <fieldset className="aui-fieldset">
        <legend>{question.label}</legend>
        {(question.options ?? []).map((option) => (
          <label className="aui-choice" key={option}>
            <input
              required={question.required}
              name={question.id}
              type="radio"
              value={option}
              checked={value === option}
              onChange={(event) => onChange(event.target.value)}
            />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
    );
  }

  if (type === "checkbox") {
    const selected = Array.isArray(value) ? value : [];
    return (
      <fieldset className="aui-fieldset">
        <legend>{question.label}</legend>
        {(question.options ?? []).map((option) => (
          <label className="aui-choice" key={option}>
            <input
              type="checkbox"
              value={option}
              checked={selected.includes(option)}
              onChange={(event) => {
                onChange(
                  event.target.checked
                    ? [...selected, option]
                    : selected.filter((item) => item !== option),
                );
              }}
            />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
    );
  }

  return (
    <label className="aui-field">
      <span>{question.label}</span>
      <input
        required={question.required}
        value={String(value ?? "")}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Composer({ config }: { config: ResolvedAssistantConfig }) {
  return (
    <ComposerPrimitive.Root className="aui-composer">
      <ComposerPrimitive.Attachments>
        {() => <AttachmentChip removable />}
      </ComposerPrimitive.Attachments>
      <div className="aui-composer-row">
        {config.enableAttachments && (
          <ComposerPrimitive.AddAttachment
            className="aui-icon-button"
            title="Attach"
            aria-label="Attach"
            multiple={config.multipleAttachments}
          >
            <Paperclip aria-hidden="true" />
          </ComposerPrimitive.AddAttachment>
        )}
        <ComposerPrimitive.Input
          className="aui-input"
          placeholder={config.placeholder}
          rows={1}
          submitMode="enter"
        />
        <ComposerPrimitive.Send
          className="aui-send-button"
          title="Send"
          aria-label="Send"
        >
          <Send aria-hidden="true" />
        </ComposerPrimitive.Send>
      </div>
    </ComposerPrimitive.Root>
  );
}

function UserMessage() {
  return <ChatMessage tone="user" />;
}

function AssistantMessage() {
  return <ChatMessage tone="assistant" />;
}

function SystemMessage() {
  return <ChatMessage tone="system" />;
}

function ChatMessage({ tone }: { tone: "user" | "assistant" | "system" }) {
  const role = useMessage((state) => state.role);
  return (
    <MessagePrimitive.Root className="aui-message" data-tone={tone} data-role={role}>
      <div className="aui-message-avatar" aria-hidden="true">
        {tone === "user" ? <span>U</span> : <Bot />}
      </div>
      <div className="aui-bubble">
        <MessagePrimitive.Attachments>
          {() => <AttachmentChip />}
        </MessagePrimitive.Attachments>
        <MessagePrimitive.Parts
          components={{
            Text: TextPart,
            Image: ImagePart,
            File: FilePart,
            Empty: EmptyPart,
          }}
        />
        <MessagePrimitive.Error>
          <div className="aui-error">The assistant could not complete the request.</div>
        </MessagePrimitive.Error>
      </div>
    </MessagePrimitive.Root>
  );
}

function TextPart({ text }: TextMessagePartProps) {
  return <span className="aui-text-part">{text}</span>;
}

function ImagePart({ image, filename }: ImageMessagePartProps) {
  return (
    <a className="aui-image-part" href={image} target="_blank" rel="noreferrer">
      <img src={image} alt={filename ?? "Attachment"} />
    </a>
  );
}

function FilePart({ data, filename, mimeType }: FileMessagePartProps) {
  return (
    <a className="aui-file-part" href={data} target="_blank" rel="noreferrer">
      <FileText aria-hidden="true" />
      <span>{filename ?? mimeType ?? "File"}</span>
    </a>
  );
}

function EmptyPart() {
  return (
    <span className="aui-typing" aria-label="Assistant is typing">
      <span />
      <span />
      <span />
    </span>
  );
}

function AttachmentChip({ removable = false }: { removable?: boolean }) {
  return (
    <AttachmentPrimitive.Root className="aui-attachment-chip">
      <AttachmentPrimitive.unstable_Thumb className="aui-attachment-thumb">
        <ImageIcon aria-hidden="true" />
      </AttachmentPrimitive.unstable_Thumb>
      <AttachmentPrimitive.Name />
      {removable && (
        <AttachmentPrimitive.Remove className="aui-attachment-remove" aria-label="Remove">
          <X aria-hidden="true" />
        </AttachmentPrimitive.Remove>
      )}
    </AttachmentPrimitive.Root>
  );
}

const createQuestionnairePrompt = (
  questions: QuestionnaireQuestion[],
  answers: Record<string, string | string[]>,
  config: ResolvedAssistantConfig,
) => {
  const answerLines = questions
    .map((question) => {
      const value = answers[question.id];
      const rendered = Array.isArray(value) ? value.join(", ") : value;
      return `${question.label}: ${rendered || "Not provided"}`;
    })
    .join("\n");

  const template = config.questionnaire.promptTemplate;
  if (template) {
    return template.replace("{answers}", answerLines);
  }

  return `Use these details to continue the conversation:\n${answerLines}`;
};

const iconForStyle = (style: ResolvedAssistantConfig["conversationStyle"]) => {
  if (style === "faq") return <HelpCircle />;
  if (style === "questionnaire") return <ClipboardList />;
  if (style === "copilot") return <Sparkles />;
  if (style === "inline-chat") return <MessageCircle />;
  return <Bot />;
};

const rootClassName = (config: ResolvedAssistantConfig, open: boolean) =>
  [
    "aui-micro",
    `aui-position-${config.position}`,
    `aui-style-${config.conversationStyle}`,
    open ? "aui-open" : "aui-closed",
    config.className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

const createCssVars = (config: ResolvedAssistantConfig) =>
  ({
    "--aui-width": sizeToCss(config.width),
    "--aui-height": sizeToCss(config.height),
    "--aui-z-index": String(config.zIndex),
    "--aui-accent": config.theme?.accentColor ?? "#2563eb",
    "--aui-surface": config.theme?.surfaceColor ?? "#ffffff",
    "--aui-text": config.theme?.textColor ?? "#162033",
    "--aui-radius": sizeToCss(config.theme?.radius ?? "18px"),
    "--aui-font":
      config.theme?.fontFamily ?? "Inter, ui-sans-serif, system-ui, sans-serif",
  }) as CSSProperties;

export default AssistantMicroApp;

