export type AssistantPosition =
  | "inline"
  | "full-page"
  | "center"
  | "top"
  | "right"
  | "bottom"
  | "left"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export type AssistantConversationStyle =
  | "chatbot"
  | "full-page"
  | "sidebar"
  | "faq"
  | "questionnaire"
  | "copilot"
  | "compact"
  | "inline-chat";

export type AssistantBackendProtocol = "ai-sdk" | "plain-rest" | "mock";

export type AssistantAttachmentMode = "auto" | "base64" | "upload";

export type AssistantTheme = {
  accentColor?: string;
  surfaceColor?: string;
  textColor?: string;
  radius?: string | number;
  fontFamily?: string;
};

export type AssistantFaqItem = {
  question: string;
  answer: string;
  prompt?: string;
};

export type QuestionnaireQuestion = {
  id: string;
  label: string;
  type?: "text" | "textarea" | "select" | "radio" | "checkbox";
  options?: string[];
  required?: boolean;
};

export type AssistantQuestionnaire = {
  title?: string;
  description?: string;
  submitLabel?: string;
  promptTemplate?: string;
  questions: QuestionnaireQuestion[];
};

export type AssistantMicroAppConfig = {
  api?: string;
  uploadEndpoint?: string;
  uploadFieldName?: string;
  backendProtocol?: AssistantBackendProtocol;
  headers?: Record<string, string>;
  position?: AssistantPosition;
  conversationStyle?: AssistantConversationStyle;
  title?: string;
  subtitle?: string;
  welcomeMessage?: string;
  launcherLabel?: string;
  placeholder?: string;
  defaultOpen?: boolean;
  width?: string | number;
  height?: string | number;
  zIndex?: number;
  className?: string;
  theme?: AssistantTheme;
  enableAttachments?: boolean;
  multipleAttachments?: boolean;
  attachmentAccept?: string;
  attachmentMode?: AssistantAttachmentMode;
  maxAttachmentMB?: number;
  faqItems?: AssistantFaqItem[];
  questionnaire?: AssistantQuestionnaire;
};

export type ResolvedAssistantConfig = Required<
  Pick<
    AssistantMicroAppConfig,
    | "api"
    | "backendProtocol"
    | "position"
    | "conversationStyle"
    | "title"
    | "subtitle"
    | "welcomeMessage"
    | "launcherLabel"
    | "placeholder"
    | "defaultOpen"
    | "width"
    | "height"
    | "zIndex"
    | "enableAttachments"
    | "multipleAttachments"
    | "attachmentAccept"
    | "attachmentMode"
    | "maxAttachmentMB"
  >
> &
  Omit<
    AssistantMicroAppConfig,
    | "api"
    | "backendProtocol"
    | "position"
    | "conversationStyle"
    | "title"
    | "subtitle"
    | "welcomeMessage"
    | "launcherLabel"
    | "placeholder"
    | "defaultOpen"
    | "width"
    | "height"
    | "zIndex"
    | "enableAttachments"
    | "multipleAttachments"
    | "attachmentAccept"
    | "attachmentMode"
    | "maxAttachmentMB"
  > & {
    faqItems: AssistantFaqItem[];
    questionnaire: AssistantQuestionnaire;
  };

export type AssistantMicroAppHandle = {
  update(config: AssistantMicroAppConfig): void;
  unmount(): void;
};

