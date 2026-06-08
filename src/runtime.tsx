import {
  AssistantRuntimeProvider,
  useLocalRuntime,
  type ChatModelAdapter,
  type ThreadAssistantMessagePart,
  type ThreadMessage,
} from "@assistant-ui/react";
import {
  AssistantChatTransport,
  useChatRuntime,
} from "@assistant-ui/react-ai-sdk";
import { type PropsWithChildren, useMemo } from "react";
import { createAttachmentAdapter } from "./attachments";
import type { ResolvedAssistantConfig } from "./types";

type RuntimeBoundaryProps = PropsWithChildren<{
  config: ResolvedAssistantConfig;
}>;

export function AssistantRuntimeBoundary({
  config,
  children,
}: RuntimeBoundaryProps) {
  if (config.backendProtocol === "mock") {
    return <MockRuntimeProvider config={config}>{children}</MockRuntimeProvider>;
  }

  if (config.backendProtocol === "plain-rest") {
    return <PlainRestRuntimeProvider config={config}>{children}</PlainRestRuntimeProvider>;
  }

  return <AiSdkRuntimeProvider config={config}>{children}</AiSdkRuntimeProvider>;
}

function AiSdkRuntimeProvider({ config, children }: RuntimeBoundaryProps) {
  const attachments = useMemo(() => createAttachmentAdapter(config), [config]);
  const transport = useMemo(
    () =>
      new AssistantChatTransport({
        api: config.api,
        headers: config.headers,
      }),
    [config.api, config.headers],
  );
  const runtime = useChatRuntime({
    transport,
    adapters: {
      attachments,
    },
  });

  return (
    <AssistantRuntimeProvider runtime={runtime}>{children}</AssistantRuntimeProvider>
  );
}

function PlainRestRuntimeProvider({ config, children }: RuntimeBoundaryProps) {
  const attachments = useMemo(() => createAttachmentAdapter(config), [config]);
  const chatModel = useMemo<ChatModelAdapter>(
    () => ({
      async run({ messages, runConfig, abortSignal }) {
        const response = await fetch(config.api, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...config.headers,
          },
          body: JSON.stringify({
            messages,
            runConfig,
          }),
          signal: abortSignal,
        });

        if (!response.ok) {
          throw new Error(`Assistant request failed with ${response.status}`);
        }

        const payload = await response.json();
        return {
          content: normalizePlainRestContent(payload),
        };
      },
    }),
    [config.api, config.headers],
  );
  const runtime = useLocalRuntime(chatModel, {
    adapters: {
      attachments,
    },
  });

  return (
    <AssistantRuntimeProvider runtime={runtime}>{children}</AssistantRuntimeProvider>
  );
}

function MockRuntimeProvider({ config, children }: RuntimeBoundaryProps) {
  const attachments = useMemo(() => createAttachmentAdapter(config), [config]);
  const chatModel = useMemo<ChatModelAdapter>(
    () => ({
      async run({ messages }) {
        const lastUser = [...messages]
          .reverse()
          .find((message) => message.role === "user");
        const text = summarizeUserMessage(lastUser);
        return {
          content: [
            {
              type: "text",
              text: `I received: ${text || "your message"}. Connect VITE_BACKEND_TARGET or pass api to use your backend.`,
            },
          ],
        };
      },
    }),
    [],
  );
  const runtime = useLocalRuntime(chatModel, {
    adapters: {
      attachments,
    },
  });

  return (
    <AssistantRuntimeProvider runtime={runtime}>{children}</AssistantRuntimeProvider>
  );
}

const normalizePlainRestContent = (payload: unknown): ThreadAssistantMessagePart[] => {
  if (Array.isArray(payload)) return payload as ThreadAssistantMessagePart[];

  if (payload && typeof payload === "object") {
    const value = payload as Record<string, unknown>;
    if (Array.isArray(value.content)) {
      return value.content as ThreadAssistantMessagePart[];
    }

    const text =
      value.text ?? value.answer ?? value.message ?? value.response ?? value.output;
    if (typeof text === "string") {
      return [{ type: "text", text }];
    }
  }

  return [{ type: "text", text: JSON.stringify(payload) }];
};

const summarizeUserMessage = (message: ThreadMessage | undefined) => {
  if (!message || message.role !== "user") return "";
  return message.content
    .map((part) => {
      if (part.type === "text") return part.text;
      if (part.type === "image") return part.filename ?? "image";
      if (part.type === "file") return part.filename ?? "file";
      return part.type;
    })
    .filter(Boolean)
    .join(", ");
};

