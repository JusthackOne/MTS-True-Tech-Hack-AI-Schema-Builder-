import { api } from "./axios"; // ← ваш axios instance
import type { ChatCreateResponse, MessageOut, MessageToLLM } from "./types"; // если выносил типы

// Создать новый чат + workflow
export const createChatAndWorkflow = async (folderId: string, title: string) => {
  const res = await api.post<ChatCreateResponse>(`chat/v1/folders/${folderId}/chats`, { title });
  return res.data;
};

// Отправить сообщение в чат
export const sendMessageToLLM = async (chatId: string, payload: MessageToLLM) => {
  const res = await api.post(`chat/v1/chats/${chatId}/new_message`, payload);
  return res.data;
};

// Получить все сообщения чата
export const fetchChatMessages = async (chatId: string) => {
  const res = await api.get<MessageOut[]>(`chat/v1/chats/${chatId}/messages`);
  return res.data;
};
