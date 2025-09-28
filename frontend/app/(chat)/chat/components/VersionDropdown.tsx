// components/VersionDropdown.tsx
import { useWorkflowVersionStore } from "@/shared/store/workflowVersionStore";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ChevronDown, HistoryIcon } from "lucide-react";

export function VersionDropdown() {
  const { currentVersion, allVersions, setCurrentVersion } = useWorkflowVersionStore();

  const handleSelect = (v: { version: number; title: string }) => {
    setCurrentVersion(v);
    console.log("Сборка обновлена на версию", v.version, "с заголовком", v.title);
    // 👉 здесь можешь сбросить сборку или показать тост
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="text-xs flex items-center gap-1 px-2">
          <HistoryIcon className="w-4 h-4" />v{currentVersion?.version ?? "-"}
          <ChevronDown className="w-4 h-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-0">
        {allVersions.map((v) => (
          <Button
            key={v.version}
            variant="ghost"
            className="w-full justify-start text-sm px-3 py-2 hover:bg-muted"
            onClick={() => handleSelect(v)}
          >
            <span className="font-semibold">v{v.version}</span> – {v.title}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
