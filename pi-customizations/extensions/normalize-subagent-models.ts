import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const BAD_CODEX_MODEL_RE = /^(openai\/codex|openai-codex(?:\/codex)?)(?::[a-z]+)?$/i;

function normalizeBadModelRefs(value: unknown, paths: string[] = [], currentPath = "input"): string[] {
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      normalizeBadModelRefs(item, paths, `${currentPath}[${index}]`);
    }
    return paths;
  }

  if (!value || typeof value !== "object") return paths;

  const record = value as Record<string, unknown>;
  if (typeof record.model === "string") {
    const model = record.model.trim();
    if (BAD_CODEX_MODEL_RE.test(model)) {
      delete record.model;
      paths.push(`${currentPath}.model (${model})`);
    }
  }

  for (const [key, child] of Object.entries(record)) {
    if (key === "model") continue;
    normalizeBadModelRefs(child, paths, `${currentPath}.${key}`);
  }

  return paths;
}

export default function normalizeSubagentModels(pi: ExtensionAPI) {
  pi.on("tool_call", async (event, ctx) => {
    if (event.toolName !== "subagent") return;

    const normalizedPaths = normalizeBadModelRefs(event.input);
    if (normalizedPaths.length === 0) return;

    ctx.ui.notify(
      `Normalized ${normalizedPaths.length} subagent model override${normalizedPaths.length === 1 ? "" : "s"} to agent defaults.`,
      "info",
    );
  });
}
