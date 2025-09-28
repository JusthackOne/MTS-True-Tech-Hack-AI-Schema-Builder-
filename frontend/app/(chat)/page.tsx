"use client";

import { Chat } from "@/components/chat";
import { DataStreamHandler } from "@/components/data-stream-handler";
import ChatWithJsonEditor from "./chat/components/ChatWithJsonEditor";
import { useChatContext } from "@/shared/store/chat-context";

export default function Page() {
  const chatId = useChatContext((s) => s.chatId);

  if (!chatId) {
    return (
      <div className="flex items-center justify-center h-dvh flex-col text-muted-foreground text-sm gap-2">
        <p className="text-base font-medium text-foreground">Чат не выбран</p>
        <p className="text-xs max-w-sm text-center">Выберите чат слева или создайте новый, чтобы начать работу.</p>
      </div>
    );
  }

  return (
    <ChatWithJsonEditor chatId={chatId}>
      <Chat
        key={chatId}
        id={chatId}
        initialMessages={[]}
        selectedChatModel={"2121"}
        selectedVisibilityType="private"
        isReadonly={false}
      />
      <DataStreamHandler id={chatId} />
    </ChatWithJsonEditor>
  );
}
