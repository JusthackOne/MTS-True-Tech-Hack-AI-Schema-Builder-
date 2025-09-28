import parse from "json-to-ast";

export function getLineFromJsonPointerByText(jsonText: string, pointer: string): number | null {
  const ast = parse(jsonText, { loc: true });

  const pathParts = pointer
    .split("/")
    .slice(1)
    .map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));

  let node: any = ast;

  for (const part of pathParts) {
    if (node.type === "Object") {
      const prop = node.children.find((c: any) => c.key.value === part);
      if (!prop) return null;
      node = prop.value;
    } else if (node.type === "Array") {
      const index = parseInt(part, 10);
      node = node.children[index];
    } else {
      return null;
    }
  }

  if (!node || !node.loc) return null;
  return node.loc.start.line;
}
