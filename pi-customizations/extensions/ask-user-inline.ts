import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

type AskUserInput = {
	displayMode?: "overlay" | "inline";
};

/**
 * Prefer in-flow ask_user prompts so a question stays visible while switching
 * between Pi sessions. An explicit per-call displayMode remains authoritative.
 */
export default function askUserInline(pi: ExtensionAPI) {
	pi.on("tool_call", (event) => {
		if (event.toolName !== "ask_user") return;

		const input = event.input as AskUserInput;
		if (input.displayMode === undefined) {
			input.displayMode = "inline";
		}
	});
}
