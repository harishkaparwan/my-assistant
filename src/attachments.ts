import type {
  AttachmentAdapter,
  CompleteAttachment,
  PendingAttachment,
  ThreadUserMessagePart,
} from "@assistant-ui/react";
import type { ResolvedAssistantConfig } from "./types";

type UploadResponse = {
  url?: string;
  name?: string;
  filename?: string;
  contentType?: string;
  mimeType?: string;
  type?: "image" | "document" | "file" | string;
  content?: ThreadUserMessagePart[];
};

const createId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `attachment-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(file);
  });

const getAttachmentType = (file: File): CompleteAttachment["type"] => {
  if (file.type.startsWith("image/")) return "image";
  if (
    file.type === "application/pdf" ||
    file.name.match(/\.(pdf|docx?|pptx?|xlsx?)$/i)
  ) {
    return "document";
  }
  return "file";
};

const responseToContent = (
  response: UploadResponse,
  file: File,
): ThreadUserMessagePart[] => {
  if (Array.isArray(response.content)) return response.content;

  const url = response.url;
  const filename = response.filename ?? response.name ?? file.name;
  const mimeType = response.mimeType ?? response.contentType ?? file.type;

  if (url && mimeType.startsWith("image/")) {
    return [{ type: "image", image: url, filename }];
  }

  if (url) {
    return [{ type: "file", data: url, mimeType, filename }];
  }

  return [
    {
      type: "text",
      text: `[Attachment uploaded: ${filename}]`,
    },
  ];
};

export class FlexibleAttachmentAdapter implements AttachmentAdapter {
  accept: string;

  constructor(private readonly config: ResolvedAssistantConfig) {
    this.accept = config.attachmentAccept;
  }

  async add({ file }: { file: File }): Promise<PendingAttachment> {
    const maxBytes = this.config.maxAttachmentMB * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new Error(`Attachment exceeds ${this.config.maxAttachmentMB} MB.`);
    }

    return {
      id: createId(),
      type: getAttachmentType(file),
      name: file.name,
      contentType: file.type,
      file,
      status: { type: "requires-action", reason: "composer-send" },
    };
  }

  async send(attachment: PendingAttachment): Promise<CompleteAttachment> {
    const shouldUpload =
      this.config.attachmentMode === "upload" ||
      (this.config.attachmentMode === "auto" &&
        Boolean(this.config.uploadEndpoint) &&
        !attachment.file.type.startsWith("image/"));

    if (shouldUpload && this.config.uploadEndpoint) {
      return this.upload(attachment);
    }

    const dataUrl = await fileToDataUrl(attachment.file);
    const filename = attachment.file.name;
    const content: ThreadUserMessagePart[] = attachment.file.type.startsWith("image/")
      ? [{ type: "image", image: dataUrl, filename }]
      : [
          {
            type: "file",
            data: dataUrl,
            mimeType: attachment.file.type || "application/octet-stream",
            filename,
          },
        ];

    return {
      ...attachment,
      content,
      status: { type: "complete" },
    };
  }

  async remove(): Promise<void> {
    return Promise.resolve();
  }

  private async upload(attachment: PendingAttachment): Promise<CompleteAttachment> {
    const form = new FormData();
    form.append(this.config.uploadFieldName ?? "file", attachment.file);

    const response = await fetch(this.config.uploadEndpoint!, {
      method: "POST",
      headers: this.config.headers,
      body: form,
    });

    if (!response.ok) {
      throw new Error(`Upload failed with ${response.status}`);
    }

    const payload = (await response.json().catch(() => ({}))) as UploadResponse;
    return {
      ...attachment,
      type: payload.type ?? attachment.type,
      name: payload.name ?? payload.filename ?? attachment.name,
      contentType: payload.contentType ?? payload.mimeType ?? attachment.contentType,
      content: responseToContent(payload, attachment.file),
      status: { type: "complete" },
    };
  }
}

export const createAttachmentAdapter = (config: ResolvedAssistantConfig) =>
  config.enableAttachments ? new FlexibleAttachmentAdapter(config) : undefined;
