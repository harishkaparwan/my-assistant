import { mountAssistantMicroApp } from "./mount";

const root = document.getElementById("root");

if (root) {
  mountAssistantMicroApp(root, {
    title: "Assistant",
    subtitle: "Micro frontend remote",
    backendProtocol:
      (import.meta.env.VITE_ASSISTANT_BACKEND_PROTOCOL as
        | "ai-sdk"
        | "plain-rest"
        | "mock") ?? "mock",
    api: import.meta.env.VITE_ASSISTANT_CHAT_API || "/api/chat",
    uploadEndpoint: import.meta.env.VITE_ASSISTANT_UPLOAD_API || "/api/upload",
    position: "bottom-right",
    conversationStyle: "chatbot",
    defaultOpen: true,
    faqItems: [
      {
        question: "How do I embed this in a host?",
        answer: "Use the remote entry, React component, mount function, or custom element.",
        prompt: "Show me how to embed this assistant micro frontend in a host app.",
      },
      {
        question: "Can I use my backend?",
        answer: "Yes. Point api at your endpoint or proxy /api through Vite.",
        prompt: "Explain the backend configuration for this assistant.",
      },
    ],
  });
}

