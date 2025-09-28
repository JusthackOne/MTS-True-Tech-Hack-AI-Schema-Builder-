import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createChatAndWorkflow, fetchChatMessages, sendMessageToLLM } from "@/shared/api/chatApi";
import type { MessageToLLM } from "@/shared/api/types";
import { useState } from "react";
import { useUserStore } from "../store/userStore";

// Создание чата
export const useCreateChat = (folderId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (title: string) => createChatAndWorkflow(folderId, title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["folder-chats", folderId] });
    },
  });
};

// Получить сообщения чата
export const useChatMessages = (chatId: string) => {
  return useQuery({
    queryKey: ["chatMessages", chatId],
    queryFn: () => fetchChatMessages(chatId),
    enabled: !!chatId,
  });
};

export const useSendMessage = (chatId: string, workflowId?: string, version?: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: MessageToLLM) => sendMessageToLLM(chatId, data),
    onSuccess: () => {
      // 🟢 invalidate chat messages
      queryClient.invalidateQueries({ queryKey: ["chatMessages", chatId] });

      // // 🟢 invalidate workflow (по chatId)
      queryClient.invalidateQueries({ queryKey: ["workflow", chatId] });

      // if (workflowId) {
      //   // 🟢 invalidate все workflow hooks
      //   queryClient.invalidateQueries({ queryKey: ["workflow-revisions", workflowId] });
      //   // queryClient.invalidateQueries({ queryKey: ["workflow-editor", workflowId] });

      //   if (version !== undefined) {
      //     queryClient.invalidateQueries({ queryKey: ["workflow-revision", workflowId, version] });
      //     // queryClient.invalidateQueries({ queryKey: ["workflow-build", workflowId, version] });

      //     queryClient.invalidateQueries({
      //       predicate: (q) =>
      //         q.queryKey[0] === "workflow-diff" && q.queryKey[1] === workflowId && q.queryKey.includes(version),
      //     });
      //   }
      // }
    },
  });
};

export function useChat(chatId: string) {
  const { data: messages = [], refetch } = useChatMessages(chatId);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"ready" | "streaming" | "submitted">("ready");
  const { userId, setUserId } = useUserStore();

  const sendMutation = useSendMessage(chatId);

  const handleSubmit = async () => {
    if (!input.trim() || status !== "ready") return;
    const trimmed = input.trim();
    setInput("");
    setStatus("submitted");

    const payload = {
      message: trimmed,
      client_id: userId, // или получай client_id из user session/store
    };

    sendMutation.mutate(payload, {
      onSuccess: () => {
        setStatus("ready");
        refetch();
      },
      onError: () => {
        setStatus("ready");
      },
    });
  };

  const stop = () => {
    setStatus("ready");
    // В реальной логике ты можешь послать "stop" сигнал, если API это поддерживает
  };

  const reload = () => {
    refetch();
  };

  const append = (msg: ChatMessage) => {
    console.warn("append() пока не поддержан в боевом режиме.");
    // если нужно вручную добавлять — требуется поддержка на бэке
  };

  const setMessages = (newMessages: ChatMessage[]) => {
    console.warn("setMessages() недоступен — сообщения идут только из API.");
  };

  return {
    input,
    setInput,
    handleSubmit,
    status,
    stop,
    append,
    setMessages,
    messages,
    reload,
    sendMessage: sendMutation.mutate,
    isSending: sendMutation.isPending,
  };
}
