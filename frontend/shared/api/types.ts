export type ChatCreateResponse = {
  chat_id: string;
  workflow_id: string;
};

export type MessageToLLM = {
  message: string;
  client_id: string;
};

export type MessageOut = {
  id: string;
  isPatched: boolean;
  comment: string;
};

export type Chat = {
  id: string;
  title: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export interface WorkflowResponse {
  workflow_id: string;
  version: number;
  specification: Record<string, any>; // можно заменить на конкретную структуру позже
  updated_at: string; // ISO timestamp
}
