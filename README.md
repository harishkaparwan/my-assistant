# Assistant Micro App

Vite + React micro frontend built on assistant-ui. It can run as a Module Federation remote, a React component, an imperative mount function, or a custom element.

## Run Locally

```bash
npm install
npm run dev
```

Use mock mode while no backend is available:

```bash
VITE_ASSISTANT_BACKEND_PROTOCOL=mock npm run dev
```

Proxy any backend through Vite:

```bash
VITE_BACKEND_TARGET=http://localhost:8080 \
VITE_ASSISTANT_CHAT_API=/api/chat \
VITE_ASSISTANT_UPLOAD_API=/api/upload \
npm run dev
```

Optional proxy settings:

- `VITE_BACKEND_PROXY_PREFIX=/api`
- `VITE_BACKEND_STRIP_PREFIX=/api`
- `VITE_REMOTE_ORIGIN=http://localhost:5173`

## Build

```bash
npm run build
```

The build emits:

- `dist/remoteEntry.js` for Module Federation hosts
- `dist/mf-manifest.json` for manifest-aware hosts
- `dist-lib/assistant-micro-app.js` for package/library consumption
- `dist-lib/types` for TypeScript declarations

## Host Integration

Module Federation host:

```ts
remotes: {
  assistant_micro_app: {
    type: "module",
    name: "assistant_micro_app",
    entry: "http://localhost:5173/remoteEntry.js",
    shareScope: "default",
  },
}
```

React host:

```tsx
import { AssistantMicroApp } from "assistant_micro_app/AssistantMicroApp";

export function App() {
  return (
    <AssistantMicroApp
      config={{
        api: "/api/chat",
        uploadEndpoint: "/api/upload",
        position: "bottom-right",
        conversationStyle: "chatbot",
      }}
    />
  );
}
```

Imperative mount:

```ts
import { mountAssistantMicroApp } from "assistant_micro_app/mount";

mountAssistantMicroApp("#assistant-root", {
  backendProtocol: "plain-rest",
  api: "/api/assistant",
  conversationStyle: "faq",
});
```

Custom element:

```ts
import { defineAssistantMicroAppElement } from "assistant_micro_app/custom-element";

defineAssistantMicroAppElement();
```

```html
<assistant-micro-app
  api="/api/chat"
  upload-endpoint="/api/upload"
  position="bottom-right"
  conversation-style="chatbot"
></assistant-micro-app>
```

## Configuration

Important options:

- `position`: `top-left`, `top-right`, `bottom-left`, `bottom-right`, `top`, `right`, `bottom`, `left`, `center`, `inline`, `full-page`
- `conversationStyle`: `chatbot`, `full-page`, `sidebar`, `faq`, `questionnaire`, `copilot`, `compact`
- `backendProtocol`: `ai-sdk`, `plain-rest`, `mock`
- `enableAttachments`: toggles composer file/image upload
- `attachmentAccept`: default accepts images, videos, spreadsheets, documents, and generic files
- `attachmentMode`: `auto`, `base64`, `upload`
- `uploadEndpoint`: server endpoint for large or non-image files

`ai-sdk` expects an AI SDK compatible streaming endpoint. `plain-rest` posts `{ messages, runConfig }` and accepts JSON with `content`, `text`, `answer`, `message`, `response`, or `output`.
