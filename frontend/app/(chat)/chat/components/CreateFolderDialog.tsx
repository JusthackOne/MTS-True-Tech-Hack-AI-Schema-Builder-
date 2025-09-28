"use client";

import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useCreateFolder } from "@/shared/hooks/useFolders";
import { useUserStore } from "@/shared/store/userStore";

export function CreateFolderDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const { userId } = useUserStore();
  const { mutate, isPending } = useCreateFolder(userId);

  const handleCreate = () => {
    if (!name.trim()) return;
    mutate(
      { name: name.trim(), description: "" },
      {
        onSuccess: () => {
          setName("");
          onClose();
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Новая папка</DialogTitle>
        </DialogHeader>

        <Input placeholder="Название папки" value={name} onChange={(e) => setName(e.target.value)} />

        <DialogFooter className="mt-4">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={handleCreate} disabled={isPending || !name.trim()}>
            Создать
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
