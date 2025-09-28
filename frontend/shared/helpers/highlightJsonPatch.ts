import { editor } from "monaco-editor";
import { JsonPatchOp } from "../api/workflowApi";

export function highlightJsonPatch(
  monaco: typeof import("monaco-editor"),
  editorInstance: editor.IStandaloneCodeEditor,
  args: {
    baseJson: any;
    currentJson: any;
    patch: JsonPatchOp[];
  }
) {
  const model = editorInstance.getModel();
  if (!model) return;

  const baseLines = JSON.stringify(args.baseJson, null, 2).split("\n");
  const currentLines = JSON.stringify(args.currentJson, null, 2).split("\n");

  const decorations: editor.IModelDeltaDecoration[] = [];

  for (const op of args.patch) {
    const pathParts = op.path.split("/").filter(Boolean);
    const key = pathParts[pathParts.length - 1];
    const regex = new RegExp(`"${key}"\\s*:`);

    let lineIndex: number | undefined;

    if (op.op === "remove") {
      // ищем в старой версии
      lineIndex = baseLines.findIndex((line) => regex.test(line));
    } else {
      // ищем в новой версии
      lineIndex = currentLines.findIndex((line) => regex.test(line));
    }

    const line = lineIndex !== -1 ? lineIndex + 1 : null;
    if (!line) continue;

    decorations.push({
      range: new monaco.Range(line, 1, line, 1),
      options: {
        isWholeLine: true,
        className:
          op.op === "add"
            ? "json-line-added"
            : op.op === "remove"
            ? "json-line-removed"
            : op.op === "replace"
            ? "json-line-replaced"
            : "",
        marginClassName: "json-diff-margin",
      },
    });
  }

  editorInstance.deltaDecorations([], decorations);
}
