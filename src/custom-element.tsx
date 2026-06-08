import { createRoot, type Root } from "react-dom/client";
import { AssistantMicroApp } from "./components/AssistantMicroApp";
import { readConfigFromElement } from "./config";
import type { AssistantMicroAppConfig } from "./types";
import styles from "./styles.css?inline";

export class AssistantMicroAppElement extends HTMLElement {
  static observedAttributes = [
    "api",
    "upload-endpoint",
    "backend-protocol",
    "position",
    "conversation-style",
    "title",
    "subtitle",
    "default-open",
    "enable-attachments",
    "attachment-accept",
    "config",
  ];

  private reactRoot: Root | null = null;
  private mountNode: HTMLElement | null = null;
  private providedConfig: AssistantMicroAppConfig = {};

  set config(value: AssistantMicroAppConfig) {
    this.providedConfig = value;
    this.render();
  }

  get config() {
    return this.providedConfig;
  }

  connectedCallback() {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = styles;
      this.mountNode = document.createElement("div");
      shadow.append(style, this.mountNode);
      this.reactRoot = createRoot(this.mountNode);
    }

    this.render();
  }

  disconnectedCallback() {
    this.reactRoot?.unmount();
    this.reactRoot = null;
    this.mountNode = null;
  }

  attributeChangedCallback() {
    this.render();
  }

  private render() {
    if (!this.reactRoot) return;
    this.reactRoot.render(
      <AssistantMicroApp
        config={{ ...readConfigFromElement(this), ...this.providedConfig }}
      />,
    );
  }
}

export function defineAssistantMicroAppElement(tagName = "assistant-micro-app") {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, AssistantMicroAppElement);
  }
}

