import { apiGet, apiPost } from "./client";

export type AssistantMode = "ai" | "local";

export type AssistantHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

export type AssistantSource = {
  id: string;
  title: string;
  category: string;
};

export type AssistantStatus = {
  mode: AssistantMode;
  model: string | null;
  remoteConfigured: boolean;
  message: string;
};

export type AssistantReply = {
  answer: string;
  mode: AssistantMode;
  model: string | null;
  notice: string | null;
  sources: AssistantSource[];
  suggestions: string[];
  requestId: string;
};

export function getAssistantStatus() {
  return apiGet<AssistantStatus>("/assistant/status");
}

export function askAssistant(
  message: string,
  history: AssistantHistoryItem[],
  pageContext: string,
) {
  return apiPost<AssistantReply>("/assistant/chat", {
    message,
    history,
    pageContext,
  });
}
