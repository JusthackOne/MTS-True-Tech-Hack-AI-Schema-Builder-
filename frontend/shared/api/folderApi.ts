import { api } from "@/shared/api/axios";
import { Chat } from "./types";

export interface Folder {
  id: string;
  client_id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at?: string;
}

export interface FolderCreateInput {
  client_id: string;
  name: string;
  description?: string;
}

export interface FolderUpdateInput {
  name?: string;
  description?: string;
}

// 1. Создание папки
export const createFolder = async (input: FolderCreateInput): Promise<Folder> => {
  const { data } = await api.post("folder/v1/folders", input);
  return data;
};

// 2. Получение всех папок клиента
export const fetchFolders = async (client_id: string): Promise<Folder[]> => {
  const { data } = await api.get("folder/v1/folders", {
    params: { client_id },
  });
  return data;
};

// 3. Обновление папки
export const updateFolder = async (folder_id: string, input: FolderUpdateInput): Promise<Folder> => {
  const { data } = await api.patch(`folder/v1/folders/${folder_id}`, input);
  return data;
};

// 4. Удаление папки
export const deleteFolder = async (folder_id: string): Promise<{ status: string; folder_id: string }> => {
  const { data } = await api.delete(`folder/v1/folders/${folder_id}`);
  return data;
};

// 5. Получение чатов папки

export const fetchFolderChats = async (folderId: string): Promise<Chat[]> => {
  const res = await api.get(`folder/v1/folders/${folderId}/chats`);
  return res.data;
};
