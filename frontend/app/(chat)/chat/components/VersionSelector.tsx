import { Button } from "@/components/ui/button";
import { useWorkflowVersionStore } from "@/shared/store/workflowVersionStore";
import { ChevronDown, HistoryIcon } from "lucide-react";
import { useState } from "react";

export function VersionSelector() {
  const { currentVersion, allVersions, setCurrentVersion } = useWorkflowVersionStore();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative z-50">
      <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)} className="text-xs flex items-center gap-1">
        <HistoryIcon className="w-4 h-4" />v{currentVersion?.version ?? "-"}
        <ChevronDown className="w-4 h-4" />
      </Button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 bg-background border rounded-md shadow-lg z-50">
          {allVersions.map((v) => (
            <button
              key={v.version}
              onClick={() => {
                setCurrentVersion(v);
                setOpen(false);
              }}
              className="block w-full text-left px-4 py-2 text-sm hover:bg-muted"
            >
              <span className="font-semibold">v{v.version}</span> – {v.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
