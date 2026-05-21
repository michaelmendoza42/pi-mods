import { getAgentDir } from "@earendil-works/pi-coding-agent";
import { readFile } from "node:fs/promises";
import path from "node:path";

import type { RequestUserInputResponse } from "./types";
import { formatInterviewContextPreamble } from "./interview-startup";

const PLAN_MODE_PROMPT_FILENAME = "PLAN.prompt.md";

function getBundledPromptPath(): string {
	return path.join(import.meta.dirname, "prompts", PLAN_MODE_PROMPT_FILENAME);
}

async function readNonEmptyFile(filePath: string): Promise<string | null> {
	try {
		const content = await readFile(filePath, "utf8");
		const trimmed = content.trim();
		return trimmed.length > 0 ? trimmed : null;
	} catch (error) {
		const { code } = error as NodeJS.ErrnoException;
		if (code === "ENOENT") {
			return null;
		}
		throw error;
	}
}

export async function loadPlanModePrompt(options?: {
	agentDirPath?: string;
	bundledPromptPath?: string;
	interviewResponse?: RequestUserInputResponse;
	activePlanFilePath?: string;
}): Promise<string> {
	const agentDirPath = options?.agentDirPath ?? getAgentDir();
	const bundledPromptPath = options?.bundledPromptPath ?? getBundledPromptPath();
	const overridePromptPath = path.join(agentDirPath, PLAN_MODE_PROMPT_FILENAME);

	// 2026-05-20: When /plan rotates to a fresh file, the hidden prompt must name the
	// canonical target so the model does not describe an older sibling plan path as updated.
	const activePlanFilePreamble = options?.activePlanFilePath
		? [
				"[ACTIVE PLAN FILE]",
				`Canonical plan file for this /plan run: ${options.activePlanFilePath}`,
				"When you call set_plan, it writes to this file.",
				"If earlier conversation mentions a different plan path, treat that older path as stale unless the user explicitly moved the plan with /plan <location>.",
				"When referring to the saved plan in prose, use this exact canonical path.",
			].join("\n")
		: null;

	const overridePrompt = await readNonEmptyFile(overridePromptPath);
	if (overridePrompt) {
		return activePlanFilePreamble ? `${activePlanFilePreamble}\n\n${overridePrompt}` : overridePrompt;
	}

	const bundledPrompt = await readNonEmptyFile(bundledPromptPath);
	if (bundledPrompt) {
		let finalPrompt = bundledPrompt;

		if (activePlanFilePreamble) {
			finalPrompt = activePlanFilePreamble + "\n\n" + finalPrompt;
		}

		// Inject interview context if available
		if (options?.interviewResponse) {
			const contextPreamble = formatInterviewContextPreamble(options.interviewResponse);
			finalPrompt = contextPreamble + "\n" + finalPrompt;
		}

		return finalPrompt;
	}

	throw new Error(`Plan mode prompt is missing or empty: ${bundledPromptPath}`);
}
