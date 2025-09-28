import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FolderChats } from "./FolderChats";
import { Pencil, X, Check, ChevronDown, ChevronRight } from "lucide-react";
import { useUserStore } from "@/shared/store/userStore";
import { useFolders, useUpdateFolder } from "@/shared/hooks/useFolders";

export function FolderList() {
  const userId = useUserStore((s) => s.userId);
  const { data: folders = [] } = useFolders(userId);
  const updateFolderMutation = useUpdateFolder(userId);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});

  const handleToggleExpand = (id: string) => {
    setExpandedFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const startEdit = (id: string, name: string) => {
    setEditingId(id);
    setEditValue(name);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue("");
  };

  const saveEdit = () => {
    if (editingId && editValue.trim()) {
      updateFolderMutation.mutate({
        folder_id: editingId,
        input: { name: editValue.trim() },
      });
      cancelEdit();
    }
  };

  return (
    <div className="space-y-4">
      {folders.map((folder) => (
        <Card key={folder.id}>
          <CardContent className="p-4 space-y-2">
            {editingId === folder.id ? (
              <div className="flex items-center gap-2">
                <Input
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="flex-1 h-8"
                  autoFocus
                />
                <Button onClick={saveEdit} size="sm" className="h-8 px-2" variant="default">
                  <Check className="w-4 h-4" />
                </Button>
                <Button onClick={cancelEdit} size="sm" variant="ghost" className="h-8 px-2">
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div
                role="button"
                onClick={() => handleToggleExpand(folder.id)}
                className="flex items-center justify-between gap-2 cursor-pointer group px-2 py-1 rounded hover:bg-muted"
              >
                <div className="flex items-center gap-2 truncate w-full">
                  {expandedFolders[folder.id] ? (
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  )}
                  <span className="truncate group-hover:underline">{folder.name}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    startEdit(folder.id, folder.name);
                  }}
                  className="h-8 w-8"
                >
                  <Pencil className="w-4 h-4" />
                </Button>
              </div>
            )}

            {expandedFolders[folder.id] && (
              <div className="text-sm text-muted-foreground space-y-1 pl-4 border-l border-muted">
                <FolderChats folderId={folder.id} />
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
