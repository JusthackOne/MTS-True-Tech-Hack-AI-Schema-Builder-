"use client";
import { Button } from "@/components/ui/button";
import { useCreateChat } from "@/shared/hooks/useChat";
import { useFolderChats } from "@/shared/hooks/useFolders";
import { useChatContext } from "@/shared/store/chat-context";

import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";

import { useState } from "react";

export function FolderChats({ folderId }: { folderId: string }) {
  const { data: chats, isLoading } = useFolderChats(folderId);
  const { mutate: createChat, isPending: creating } = useCreateChat(folderId);
  const setChatId = useChatContext((s) => s.setChatId);

  const [newTitle, setNewTitle] = useState("");
  const [open, setOpen] = useState(false);

  const handleSubmit = () => {
    const trimmed = newTitle.trim();
    if (trimmed.length < 2) return;

    createChat(trimmed, {
      onSuccess: (res) => {
        setChatId(res.chat_id);
        setNewTitle("");
        setOpen(false);
      },
    });
  };

  return (
    <div className="space-y-1">
      {isLoading && <div className="text-xs text-muted-foreground">Загрузка чатов…</div>}

      {chats?.map((chat) => (
        <div
          key={chat.id}
          onClick={() => setChatId(chat.id)}
          className="truncate hover:text-primary cursor-pointer text-sm px-2 py-1 rounded hover:bg-muted"
          title={chat.title}
        >
          {chat.title}
        </div>
      ))}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            size="sm"
            variant="ghost"
            className="text-xs text-muted-foreground hover:text-primary px-2 py-1 w-full text-left"
          >
            + Новый чат
          </Button>
        </DialogTrigger>

        <DialogContent>
          <DialogHeader>
            <DialogTitle>Создать новый чат</DialogTitle>
          </DialogHeader>

          <Input
            placeholder="Название чата"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            autoFocus
            className="mt-2"
          />

          <DialogFooter className="gap-2 pt-4">
            <DialogClose asChild>
              <Button variant="ghost">Отмена</Button>
            </DialogClose>
            <Button disabled={creating || newTitle.trim().length < 2} onClick={handleSubmit}>
              {creating ? "Создание…" : "Создать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
