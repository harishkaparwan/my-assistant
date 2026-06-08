import { createRoot, type Root } from "react-dom/client";
import { AssistantMicroApp } from "./components/AssistantMicroApp";
import type { AssistantMicroAppConfig, AssistantMicroAppHandle } from "./types";
import "./styles.css";

export function mountAssistantMicroApp(
  target: HTMLElement | string,
  config: AssistantMicroAppConfig = {},
): AssistantMicroAppHandle {
  const element =
    typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;

  if (!element) {
    throw new Error("Assistant micro app target was not found.");
  }

  let currentConfig = config;
  const root: Root = createRoot(element);
  const render = () => root.render(<AssistantMicroApp config={currentConfig} />);
  render();

  return {
    update(nextConfig) {
      currentConfig = { ...currentConfig, ...nextConfig };
      render();
    },
    unmount() {
      root.unmount();
    },
  };
}

