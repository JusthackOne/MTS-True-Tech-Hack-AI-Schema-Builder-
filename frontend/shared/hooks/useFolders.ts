import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Folder,
  createFolder,
  fetchFolders,
  updateFolder,
  deleteFolder,
  FolderCreateInput,
  FolderUpdateInput,
  fetchFolderChats,
} from "@/shared/api/folderApi";

// Получение всех папок
export const useFolders = (clientId?: string) => {
  return useQuery({
    queryKey: ["folders", clientId],
    queryFn: () => fetchFolders(clientId!),
    enabled: !!clientId,
  });
};

// Создание папки
export const useCreateFolder = (clientId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Omit<FolderCreateInput, "client_id">) => createFolder({ ...input, client_id: clientId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["folders", clientId] });
    },
  });
};

// Обновление папки
export const useUpdateFolder = (clientId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ folder_id, input }: { folder_id: string; input: FolderUpdateInput }) =>
      updateFolder(folder_id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["folders", clientId] });
    },
  });
};

// Удаление папки
export const useDeleteFolder = (clientId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (folder_id: string) => deleteFolder(folder_id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["folders", clientId] });
    },
  });
};

export const useFolderChats = (folderId: string) => {
  return useQuery({
    queryKey: ["folder-chats", folderId],
    queryFn: () => fetchFolderChats(folderId),
    enabled: !!folderId,
  });
};
