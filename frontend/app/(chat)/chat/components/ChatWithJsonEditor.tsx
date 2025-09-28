"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { useMonaco } from "@monaco-editor/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, ClipboardCopy, Save, GripVertical, Diff } from "lucide-react";
import { JsonPatchOp } from "@/shared/api/workflowApi";
import { getLineFromJsonPointerByText } from "@/shared/helpers/getLineFromJsonPointer";
import { editor } from "monaco-editor";

import parse, { ASTNode } from "json-to-ast";

import jsonpatch from "fast-json-patch";
import { useWorkflowVersionStore } from "@/shared/store/workflowVersionStore";
import { VersionDropdown } from "./VersionDropdown";
import {
  useBuildWorkflow,
  useWorkflowByChatId,
  useWorkflowDiff,
  useWorkflowRevision,
  useWorkflowRevisions,
} from "@/shared/hooks/useWorkFlow";
import { useJsonEditorStore } from "@/shared/store/workflowEditorStore";

interface Props {
  chatId: string;
  onChange?: (value: string) => void;
  children?: React.ReactNode;
}

export default function ChatWithJsonEditor({ chatId, onChange, children }: Props) {
  const editorRef = useRef<import("monaco-editor").editor.IStandaloneCodeEditor | null>(null);
  const monaco = useMonaco();

  const [showDiffState, setShowDiffState] = useState(true);
  const [width, setWidth] = useState(420);
  const [isEditorReady, setIsEditorReady] = useState(false);
  const dragging = useRef(false);

  const { open } = useJsonEditorStore();
  const { currentVersion } = useWorkflowVersionStore();

  const { data: latest } = useWorkflowByChatId(chatId);
  const workflowId = latest?.workflow_id;
  const currentVersionNumber = currentVersion?.version ?? latest?.version ?? 0;
  const previousVersionNumber = currentVersionNumber > 0 ? currentVersionNumber - 1 : undefined;
  const enabled = !!workflowId;
  const { data: builtWorkflow, refetch: refetchBuild } = useBuildWorkflow(workflowId, currentVersionNumber, enabled);
  const { data: prevVersion } = useBuildWorkflow(workflowId, previousVersionNumber, enabled);

  const {
    data: revisions = [],
    refetch: refetchRevisions,
    isSuccess: revisionsReady,
  } = useWorkflowRevisions(workflowId ?? "", chatId, enabled);

  const { data: diffData, refetch: refetchDiff } = useWorkflowDiff(
    workflowId,
    previousVersionNumber,
    currentVersionNumber
  );

  const { data: prev, refetch: refetchRevision } = useWorkflowRevision(workflowId, previousVersionNumber);

  useEffect(() => {
    if (workflowId && currentVersion?.version !== undefined) {
      refetchRevision();
      refetchDiff();
      refetchBuild();
      setUseBuilt(false); // отключаем показ built JSON при ручном переключении
    }
  }, [workflowId, currentVersion?.version]);

  useEffect(() => {
    console.log("🔄 useWorkflowRevisions", { revisions, revisionsReady, chatId });
    if (!revisionsReady) return;

    if (!revisions?.length) {
      useWorkflowVersionStore.setState({ currentVersion: null, allVersions: [] });
      return;
    }

    const store = useWorkflowVersionStore.getState();
    const current = store.currentVersion;
    const latestVersion = revisions[0]; // самый последний

    // const isSame = current?.version === latestVersion.version;

    useWorkflowVersionStore.setState({
      allVersions: revisions.map((rev) => ({
        version: rev.version,
        title: rev.comment ?? `Версия ${rev.version}`,
      })),
      currentVersion: {
        version: latestVersion.version,
        title: latestVersion.comment ?? `Версия ${latestVersion.version}`,
      },
    });
    console.log(
      revisions
        .map((rev) => ({
          version: rev.version,
          title: rev.comment ?? `Версия ${rev.version}`,
        }))
        .join("\n")
    );
  }, [revisionsReady, revisions, chatId]);

  const [useBuilt, setUseBuilt] = useState(false);
  const initial = useBuilt ? builtWorkflow?.specification ?? {} : latest?.specification ?? {};
  const baseJson = prevVersion?.specification ?? {};
  const diff = diffData?.diff ?? [];

  const jsonString = useMemo(() => {
    try {
      return applyVirtualDiff(initial, diff, baseJson, showDiffState); // 👈 передаём флаг
    } catch (e) {
      return "{}";
    }
  }, [showDiffState, initial, diff, baseJson]);

  useEffect(() => {
    function onMove(e: MouseEvent | TouchEvent) {
      if (!dragging.current) return;
      const clientX = (e as MouseEvent).clientX ?? (e as TouchEvent).touches[0].clientX;
      setWidth(Math.max(260, Math.min(window.innerWidth - 200, window.innerWidth - clientX)));
    }
    const stop = () => (dragging.current = false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onMove);
    window.addEventListener("mouseup", stop);
    window.addEventListener("touchend", stop);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("touchend", stop);
    };
  }, []);

  const [renderKey, setRenderKey] = useState(0);

  useEffect(() => {
    // При смене чата сбрасываем состояние редактора и стор версий
    setUseBuilt(false);
    setIsEditorReady(false);
    // useWorkflowVersionStore.setState({ currentVersion: null, allVersions: [] });
  }, [chatId]);

  useEffect(() => {
    console.log("💬 chatId changed", chatId);
    setRenderKey((prev) => prev + 1);
  }, [chatId]); // каждый раз при смене чата

  // и используем этот ключ
  useEffect(() => {
    if (!editorRef.current || !monaco || !isEditorReady) return;

    const decorations = showDiffState && diff?.length ? getPatchDecorations(monaco, jsonString, diff, baseJson) : [];
    const ids = editorRef.current.deltaDecorations([], decorations);
    return () => {
      editorRef.current?.deltaDecorations(ids, []);
    };
  }, [renderKey, monaco, diff, isEditorReady, baseJson, showDiffState, jsonString]);

  // при смене версии — прокручиваем к первой изменённой строке
  useEffect(() => {
    if (!editorRef.current || !monaco || !isEditorReady || !showDiffState || !diff?.length || !workflowId) return;

    const targetLine = diff
      .map((op) => getSafeLine(jsonString, op.path))
      .find((line) => typeof line === "number" && !isNaN(line));

    if (targetLine) {
      editorRef.current.revealLineInCenter(targetLine);
    }
  }, [monaco, diff, isEditorReady, baseJson, showDiffState, jsonString, chatId, workflowId]);

  useEffect(() => {
    if (!workflowId || !latest?.version) return;
    console.log("🔄 latest.version changed:", latest.version, "→ refetch revisions");
    refetchRevisions();
  }, [latest?.version, workflowId]);

  return (
    <div className="flex w-full h-full overflow-x-hidden overflow-y-auto relative z-0">
      <div className="flex w-full h-full overflow-x-hidden overflow-y-auto relative z-0">{children}</div>

      {open && (
        <Card
          className="relative h-full shadow-none border-l flex flex-col bg-muted/50 z-10 overflow-visible"
          style={{ width }}
        >
          <div
            className="absolute left-0 top-0 h-full w-2 cursor-col-resize z-20 flex items-center justify-center"
            onMouseDown={() => (dragging.current = true)}
            onTouchStart={() => (dragging.current = true)}
          >
            <GripVertical className="text-muted-foreground w-3" />
          </div>

          <div className="flex items-center gap-2 p-2 border-b bg-background/60 backdrop-blur-lg">
            <div className="ml-4 flex-1 flex items-center gap-2">
              {width > 500 && (
                <span className="font-medium text-sm truncate max-w-[130px] overflow-hidden whitespace-nowrap">
                  {currentVersion?.title ?? "Версия не выбрана"}
                </span>
              )}
              <VersionDropdown />
            </div>

            <div className="flex gap-1">
              <Button
                variant={showDiffState ? "default" : "ghost"}
                size="icon"
                onClick={() => setShowDiffState((s) => !s)}
                title="Показать изменения"
              >
                <Diff className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigator.clipboard.writeText(JSON.stringify(initial, null, 2))}
              >
                <ClipboardCopy className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  const blob = new Blob([JSON.stringify(initial, null, 2)], { type: "application/json" });
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = "model.json";
                  a.click();
                }}
              >
                <Save className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => useJsonEditorStore.getState().toggle()}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <CardContent className="p-0 flex-1 overflow-hidden">
            <Editor
              key={chatId} // 👈 ВАЖНО!
              defaultLanguage="json"
              value={jsonString}
              onMount={(editor) => {
                editorRef.current = editor;
                setIsEditorReady(true);
                console.log("Editor mounted", editor);
              }}
              onChange={(v) => onChange?.(v ?? "")}
              options={{
                minimap: { enabled: false },
                wordWrap: "on",
                automaticLayout: true,
                formatOnPaste: true,
                formatOnType: true,
              }}
              theme="vs-dark"
              className="h-full"
            />
          </CardContent>
        </Card>
      )}

      {!open && (
        <Button
          className="absolute right-0 top-1/2 -translate-y-1/2 rounded-l-none z-10"
          size="icon"
          onClick={() => useJsonEditorStore.getState().toggle()}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────

function getSafeLine(jsonText: string, pointer: string): number | null {
  try {
    const line = getLineFromJsonPointerByText(jsonText, pointer);
    // biome-ignore lint/suspicious/noGlobalIsNan: <explanation>
    if (line && !isNaN(line)) return line;

    const parentPointer = pointer.split("/").slice(0, -1).join("/");
    const fallbackLine = getLineFromJsonPointerByText(jsonText, parentPointer);

    return fallbackLine && !isNaN(fallbackLine) ? fallbackLine : null;
  } catch (e) {
    console.warn("Ошибка при получении строки по JSON Pointer:", pointer, e);
    return null;
  }
}

/**
 * Для отображения diff поверх новой версии JSON
 */
export function getPatchDecorations(
  monaco: typeof import("monaco-editor"),
  currentJsonText: string,
  patch: JsonPatchOp[],
  baseJson?: Record<string, any>
): editor.IModelDeltaDecoration[] {
  const decorations: editor.IModelDeltaDecoration[] = [];

  for (const { op, path, value } of patch) {
    let targetText = currentJsonText;

    // Симулируем "виртуальный JSON", в который добавлены/удалены элементы
    if ((op === "add" || op === "remove" || op === "replace") && baseJson) {
      try {
        const tempBase = structuredClone(baseJson);
        const simulatedPatch =
          op === "remove" ? [{ op: "add", path, value: getByJsonPointer(baseJson, path) }] : [{ op, path, value }];

        const simulated = jsonpatch.applyPatch(tempBase, simulatedPatch, true).newDocument;
        targetText = JSON.stringify(simulated, null, 2);
      } catch (e) {
        console.warn(`Не удалось симулировать ${op} по пути ${path}:`, e);
        continue;
      }
    }

    const normalizedPath = path.replace(/\/-$/, "");
    const range = getAstRangeFromJsonPointer(targetText, normalizedPath);
    if (!range) continue;

    decorations.push({
      range: new monaco.Range(range.start, 1, range.end, 1),
      options: {
        isWholeLine: true,
        className: op === "add" ? "json-line-added" : op === "remove" ? "json-line-removed" : "json-line-replaced",
        marginClassName: "json-line-margin",
      },
    });
  }

  return decorations;
}

// /shared/helpers/getByJsonPointer.ts

function getByJsonPointer(obj: any, pointer: string): any {
  const parts = pointer
    .split("/")
    .slice(1)
    .map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));

  return parts.reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
}

/**
 * Возвращает координаты начала и конца блока JSON-элемента по JSON Pointer.
 */
export function getAstRangeFromJsonPointer(jsonText: string, pointer: string): { start: number; end: number } | null {
  const ast = parse(jsonText, { loc: true });

  const pathParts = pointer
    .split("/")
    .slice(1)
    .map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));

  let node: ASTNode | undefined = ast;

  for (const part of pathParts) {
    if (!node) return null;

    if (node.type === "Object") {
      // Находим свойство по имени (включая числовые ключи, сравнение по ==)
      const prop = node.children.find((c) => c.key.value == part);
      if (!prop) return null;
      node = prop.value;
    } else if (node.type === "Array") {
      const index = parseInt(part, 10);
      if (isNaN(index) || index >= node.children.length) return null;
      node = node.children[index];
    } else {
      return null; // Неизвестный тип узла
    }
  }

  if (!node?.loc) return null;

  return {
    start: node.loc.start.line,
    end: node.loc.end.line,
  };
}

export function applyVirtualRemovals(
  json: Record<string, any>,
  patch: JsonPatchOp[] | undefined,
  baseJson?: Record<string, any>
) {
  try {
    if (!patch || !baseJson) return JSON.stringify(json, null, 2);

    const jsonText = JSON.stringify(json, null, 2);
    let lines = jsonText.split("\n");

    for (const { op, path } of patch) {
      if (op === "remove") {
        const line = getSafeLine(jsonText, path);

        if (!line || isNaN(line)) {
          console.warn("⚠️ Не удалось определить строку для удаления по path:", path);
          continue;
        }

        const index = line - 1;
        if (index >= 0 && index < lines.length) {
          console.log(`✂️ Удаляем строку ${index + 1}:`, lines[index]);
          lines.splice(index, 1);
        }
      }
    }

    return lines.join("\n");
  } catch (err) {
    console.error("🔥 Ошибка в applyVirtualRemovals:", err instanceof Error ? err.message : JSON.stringify(err));
    return JSON.stringify(json, null, 2); // fallback
  }
}

function applyVirtualDiff(
  json: Record<string, any>,
  patch: JsonPatchOp[] | undefined,
  baseJson?: Record<string, any>,
  showRemoved = true // 👈 флаг по умолчанию
): string {
  try {
    if (!patch) return JSON.stringify(json, null, 2);

    const jsonClone = structuredClone(json);

    if (showRemoved && baseJson) {
      for (const { op, path } of patch) {
        if (op === "remove") {
          const valueToRestore = getByJsonPointer(baseJson, path);
          console.log("🔍 valueToRestore for", path, "=", valueToRestore);
          if (valueToRestore !== undefined) {
            jsonpatch.applyPatch(jsonClone, [{ op: "add", path, value: valueToRestore }], true);
          }
        }
      }
    }

    // применяем add/replace/move всегда (даже если showRemoved === false)
    const filteredPatch = patch.filter((p) => p.op !== "remove");
    jsonpatch.applyPatch(jsonClone, filteredPatch, true);

    return JSON.stringify(jsonClone, null, 2);
  } catch (e) {
    console.warn("⚠️ Ошибка в applyVirtualDiff", e);
    return JSON.stringify(json, null, 2);
  }
}
