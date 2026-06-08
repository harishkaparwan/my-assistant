import type {
  AssistantBackendProtocol,
  AssistantConversationStyle,
  AssistantMicroAppConfig,
  AssistantPosition,
  ResolvedAssistantConfig,
} from "./types";

const attachmentAccept =
  "image/*,video/*,.pdf,.txt,.md,.csv,.xls,.xlsx,.doc,.docx,.ppt,.pptx,.json";

const defaultFaqItems = [
  {
    question: "What can you help me with?",
    answer:
      "I can answer questions, collect details, and hand requests to your backend assistant.",
  },
  {
    question: "Can I share files?",
    answer:
      "Yes. Images, videos, spreadsheets, documents, and generic files can be attached when enabled.",
  },
  {
    question: "How does the host configure this?",
    answer:
      "Pass config as React props, mount options, custom-element attributes, or Module Federation remote props.",
  },
];

const defaultQuestionnaire = {
  title: "Start with a few details",
  description: "Share the basics and I will continue from there.",
  submitLabel: "Start",
  questions: [
    {
      id: "goal",
      label: "What are you trying to do?",
      type: "textarea" as const,
      required: true,
    },
    {
      id: "priority",
      label: "Priority",
      type: "select" as const,
      options: ["Normal", "High", "Urgent"],
    },
  ],
};

const validPositions: AssistantPosition[] = [
  "inline",
  "full-page",
  "center",
  "top",
  "right",
  "bottom",
  "left",
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
];

const validStyles: AssistantConversationStyle[] = [
  "chatbot",
  "full-page",
  "sidebar",
  "faq",
  "questionnaire",
  "copilot",
  "compact",
  "inline-chat",
];

const validProtocols: AssistantBackendProtocol[] = ["ai-sdk", "plain-rest", "mock"];

const parseBoolean = (value: string | null | undefined) => {
  if (value == null || value === "") return undefined;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
};

const pick = <T extends string>(
  value: string | undefined,
  valid: readonly T[],
  fallback: T,
) => (value && valid.includes(value as T) ? (value as T) : fallback);

const envConfig = (): AssistantMicroAppConfig => ({
  api: import.meta.env.VITE_ASSISTANT_CHAT_API || "/api/chat",
  uploadEndpoint: import.meta.env.VITE_ASSISTANT_UPLOAD_API || undefined,
  backendProtocol: pick(
    import.meta.env.VITE_ASSISTANT_BACKEND_PROTOCOL,
    validProtocols,
    "ai-sdk",
  ),
});

export const normalizeAssistantConfig = (
  config: AssistantMicroAppConfig = {},
): ResolvedAssistantConfig => {
  const fromEnv = envConfig();
  const conversationStyle = pick(
    config.conversationStyle ?? fromEnv.conversationStyle,
    validStyles,
    "chatbot",
  );
  const positionFallback =
    conversationStyle === "full-page" ? "full-page" : "bottom-right";
  const defaultOpen =
    config.defaultOpen ??
    (conversationStyle === "chatbot" ||
    conversationStyle === "compact" ||
    conversationStyle === "copilot" ||
    conversationStyle === "inline-chat"
      ? false
      : true);

  return {
    ...fromEnv,
    ...config,
    api: config.api ?? fromEnv.api ?? "/api/chat",
    backendProtocol: pick(
      config.backendProtocol ?? fromEnv.backendProtocol,
      validProtocols,
      "ai-sdk",
    ),
    position: pick(config.position ?? fromEnv.position, validPositions, positionFallback),
    conversationStyle,
    title: config.title ?? "Assistant",
    subtitle: config.subtitle ?? "Ready when you are",
    welcomeMessage:
      config.welcomeMessage ?? "Ask a question or start with one of the prompts.",
    launcherLabel: config.launcherLabel ?? "Assistant",
    placeholder: config.placeholder ?? "Ask anything",
    defaultOpen,
    width: config.width ?? "420px",
    height: config.height ?? "640px",
    zIndex: config.zIndex ?? 2147483000,
    enableAttachments: config.enableAttachments ?? true,
    multipleAttachments: config.multipleAttachments ?? true,
    attachmentAccept: config.attachmentAccept ?? attachmentAccept,
    attachmentMode: config.attachmentMode ?? "auto",
    maxAttachmentMB: config.maxAttachmentMB ?? 25,
    faqItems: config.faqItems?.length ? config.faqItems : defaultFaqItems,
    questionnaire: config.questionnaire ?? defaultQuestionnaire,
  };
};

export const readConfigFromElement = (element: HTMLElement): AssistantMicroAppConfig => {
  const jsonConfig = element.getAttribute("config");
  const parsed = jsonConfig ? parseJsonConfig(jsonConfig) : {};

  return {
    ...parsed,
    api: element.getAttribute("api") ?? parsed.api,
    uploadEndpoint: element.getAttribute("upload-endpoint") ?? parsed.uploadEndpoint,
    backendProtocol:
      (element.getAttribute("backend-protocol") as AssistantBackendProtocol | null) ??
      parsed.backendProtocol,
    position:
      (element.getAttribute("position") as AssistantPosition | null) ?? parsed.position,
    conversationStyle:
      (element.getAttribute("conversation-style") as AssistantConversationStyle | null) ??
      parsed.conversationStyle,
    title: element.getAttribute("title") ?? parsed.title,
    subtitle: element.getAttribute("subtitle") ?? parsed.subtitle,
    defaultOpen:
      parseBoolean(element.getAttribute("default-open")) ?? parsed.defaultOpen,
    enableAttachments:
      parseBoolean(element.getAttribute("enable-attachments")) ??
      parsed.enableAttachments,
    attachmentAccept:
      element.getAttribute("attachment-accept") ?? parsed.attachmentAccept,
  };
};

const parseJsonConfig = (value: string): AssistantMicroAppConfig => {
  try {
    return JSON.parse(value) as AssistantMicroAppConfig;
  } catch {
    return {};
  }
};

export const sizeToCss = (value: string | number) =>
  typeof value === "number" ? `${value}px` : value;

