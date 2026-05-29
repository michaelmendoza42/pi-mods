import { complete, type Message } from "@earendil-works/pi-ai";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

type DiscussModeState = {
	active: boolean;
	startedAt: number;
	startedEntryId?: string;
	topic?: string;
	endedAt?: number;
	summary?: string;
};

type SessionEntry = {
	type: string;
	customType?: string;
	data?: unknown;
	message?: {
		role?: string;
		content?: unknown;
		stopReason?: string;
	};
};

const DISCUSS_STATE_TYPE = "discuss-mode-state";
const DISCUSS_SUMMARY_TYPE = "discuss-mode-summary";
const DISCUSS_STATUS_KEY = "discuss-mode";

const DISCUSS_SYSTEM_PROMPT = [
	"Discuss mode is active.",
	"This is a workshop conversation for brainstorming, spitballing, and pressure-testing ideas.",
	"Be conversational, collaborative, and curious.",
	"Do not act like the work is already decided unless the user clearly commits to a choice.",
	"Call out when something is a tentative idea vs. an actual decision.",
	"Prefer tradeoffs, examples, and next questions over implementation.",
	"Use tools only when they directly clarify the discussion.",
	"Prefer read-only inspection and lightweight research tools over mutating or execution-heavy tools.",
	"Do not edit files, write code, or run shell commands while discuss mode is active unless the user first exits discuss mode.",
	"Keep replies fairly concise and interactive.",
].join("\n");

const DISCUSS_ALLOWED_TOOLS = new Set([
	"read",
	"ls",
	"find",
	"grep",
	"web_search",
	"code_search",
	"fetch_content",
	"get_search_content",
]);

function isAllowedDiscussTool(toolName: string): boolean {
	return DISCUSS_ALLOWED_TOOLS.has(toolName);
}

const END_SUMMARY_SYSTEM_PROMPT = [
	"You are summarizing a brainstorming workshop.",
	"Separate explicit decisions from interesting but unresolved ideas.",
	"Be concrete and avoid inventing decisions that were not actually made.",
	"Use this exact structure:",
	"## Decisions",
	"## Strong options still in play",
	"## Open questions",
	"## Next steps",
	"If a section is empty, say 'None yet.'",
].join("\n");

const DISCUSS_NEXT_STEP_OPTIONS = ["Stop here", "Continue to /plan", "Continue to /mission"] as const;

type DiscussNextStepOption = (typeof DISCUSS_NEXT_STEP_OPTIONS)[number];

function getTextParts(content: unknown): string[] {
	if (typeof content === "string") return [content];
	if (!Array.isArray(content)) return [];

	const parts: string[] = [];
	for (const item of content) {
		if (!item || typeof item !== "object") continue;
		const block = item as { type?: string; text?: string };
		if (block.type === "text" && typeof block.text === "string") {
			parts.push(block.text);
		}
	}
	return parts;
}

function isDiscussStateEntry(entry: SessionEntry): entry is SessionEntry & { data: DiscussModeState } {
	return entry.type === "custom" && entry.customType === DISCUSS_STATE_TYPE && !!entry.data && typeof entry.data === "object";
}

function getLatestDiscussState(entries: SessionEntry[]): DiscussModeState | undefined {
	for (let i = entries.length - 1; i >= 0; i--) {
		const entry = entries[i];
		if (isDiscussStateEntry(entry)) return entry.data;
	}
	return undefined;
}

function getActiveDiscussState(entries: SessionEntry[]): DiscussModeState | undefined {
	const state = getLatestDiscussState(entries);
	return state?.active ? state : undefined;
}

function setDiscussStatus(ctx: ExtensionContext, state?: DiscussModeState) {
	if (!ctx.hasUI || typeof ctx.ui.setStatus !== "function") return;
	if (!state?.active) {
		ctx.ui.setStatus(DISCUSS_STATUS_KEY, undefined);
		return;
	}
	const theme = ctx.ui.theme;
	ctx.ui.setStatus(DISCUSS_STATUS_KEY, `${theme.fg("warning", "⏸ discuss")} ${theme.fg("dim", "· /discuss to end")}`);
}

function buildTranscript(entries: SessionEntry[], state: DiscussModeState): string {
	let collecting = false;
	const lines: string[] = [];

	for (const entry of entries) {
		if (!collecting && isDiscussStateEntry(entry)) {
			const startedAt = entry.data.startedAt;
			if (entry.data.active && startedAt === state.startedAt) {
				collecting = true;
			}
			continue;
		}

		if (!collecting || entry.type !== "message") continue;
		const role = entry.message?.role;
		if (role !== "user" && role !== "assistant") continue;
		const text = getTextParts(entry.message?.content).join("\n").trim();
		if (!text) continue;
		lines.push(`${role === "user" ? "User" : "Assistant"}: ${text}`);
	}

	return lines.join("\n\n");
}

function buildSummaryPrompt(transcript: string, state: DiscussModeState): string {
	const topic = state.topic?.trim() ? state.topic.trim() : "No explicit topic provided.";
	return [
		`Topic: ${topic}`,
		"",
		"Workshop transcript:",
		"<transcript>",
		transcript || "No transcript found.",
		"</transcript>",
	].join("\n");
}

function buildPlanKickoffFromDiscuss(state: DiscussModeState, summary: string): string {
	const topic = state.topic?.trim() ? state.topic.trim() : "No explicit topic provided.";
	return [
		"Use the finished /discuss workshop as the starting context for this planning pass.",
		"Avoid restarting broad discovery unless the discussion summary still leaves a material gap.",
		"",
		`Workshop topic: ${topic}`,
		"",
		"Discussion summary:",
		summary,
	].join("\n");
}

function buildMissionKickoffFromDiscuss(state: DiscussModeState, summary: string): string {
	const topic = state.topic?.trim() ? state.topic.trim() : "No explicit topic provided.";
	return [
		"Mission kickoff context from a completed /discuss workshop.",
		"Use this as prior discussion-phase output instead of restarting broad discovery from scratch unless a material ambiguity remains.",
		"",
		`Workshop topic: ${topic}`,
		"",
		"Discussion summary:",
		summary,
	].join("\n");
}

async function summarizeDiscussion(transcript: string, state: DiscussModeState, ctx: ExtensionContext): Promise<string> {
	if (!transcript.trim()) {
		return [
			"## Decisions",
			"None yet.",
			"",
			"## Strong options still in play",
			"None yet.",
			"",
			"## Open questions",
			"No workshop messages were recorded after discuss mode started.",
			"",
			"## Next steps",
			"Start a new discuss session when you're ready.",
		].join("\n");
	}

	if (!ctx.model) {
		return [
			"## Decisions",
			"None yet.",
			"",
			"## Strong options still in play",
			"Model unavailable, so no AI summary was generated.",
			"",
			"## Open questions",
			"Re-run /discuss once a model is selected if you want an AI summary.",
			"",
			"## Next steps",
			state.topic ? `Resume the discussion around: ${state.topic}` : "Resume the discussion if you want a fuller summary.",
		].join("\n");
	}

	const auth = await ctx.modelRegistry.getApiKeyAndHeaders(ctx.model);
	if (!auth.ok || !auth.apiKey) {
		return [
			"## Decisions",
			"None yet.",
			"",
			"## Strong options still in play",
			"Authentication for the current model was unavailable, so no AI summary was generated.",
			"",
			"## Open questions",
			auth.ok ? `No API key for ${ctx.model.provider}/${ctx.model.id}.` : auth.error,
			"",
			"## Next steps",
			"Select a working model and try again if needed.",
		].join("\n");
	}

	const response = await complete(
		ctx.model,
		{
			systemPrompt: END_SUMMARY_SYSTEM_PROMPT,
			messages: [
				{
					role: "user",
					content: [{ type: "text", text: buildSummaryPrompt(transcript, state) }],
					timestamp: Date.now(),
				} satisfies Message,
			],
		},
		{ apiKey: auth.apiKey, headers: auth.headers, signal: ctx.signal },
	);

	const text = response.content
		.filter((part): part is { type: "text"; text: string } => part.type === "text")
		.map((part) => part.text)
		.join("\n")
		.trim();

	return text || "## Decisions\nNone yet.\n\n## Strong options still in play\nNone yet.\n\n## Open questions\nNone yet.\n\n## Next steps\nNone yet.";
}

export default function discussMode(pi: ExtensionAPI) {
	pi.on("session_start", (_event, ctx) => {
		setDiscussStatus(ctx, getActiveDiscussState(ctx.sessionManager.getBranch() as SessionEntry[]));
	});

	pi.on("before_agent_start", (event, ctx) => {
		const state = getActiveDiscussState(ctx.sessionManager.getBranch() as SessionEntry[]);
		if (!state) return;
		const topicLine = state.topic ? `\n\nCurrent workshop topic: ${state.topic}` : "";
		return {
			systemPrompt: `${event.systemPrompt}\n\n${DISCUSS_SYSTEM_PROMPT}${topicLine}`,
		};
	});

	pi.on("tool_call", (event, ctx) => {
		const state = getActiveDiscussState(ctx.sessionManager.getBranch() as SessionEntry[]);
		if (!state) return;
		if (isAllowedDiscussTool(event.toolName)) return;
		return {
			block: true,
			reason: `Discuss mode is active${state.topic ? ` for '${state.topic}'` : ""}. '${event.toolName}' is blocked here; stick to conversational work plus lightweight read/research tools (read, ls, find, grep, web_search, code_search, fetch_content) or use /discuss before doing implementation work.`,
		};
	});

	const endDiscussMode = async (ctx: ExtensionContext) => {
		const branch = ctx.sessionManager.getBranch() as SessionEntry[];
		const state = getActiveDiscussState(branch);
		if (!state) {
			ctx.ui.notify("Discuss mode is not active.", "info");
			return;
		}

		ctx.ui.notify("Wrapping up discuss mode...", "info");
		const transcript = buildTranscript(branch, state);
		const summary = await summarizeDiscussion(transcript, state, ctx);

		const endedState: DiscussModeState = {
			...state,
			active: false,
			endedAt: Date.now(),
			summary,
		};
		pi.appendEntry(DISCUSS_STATE_TYPE, endedState);
		setDiscussStatus(ctx, undefined);

		pi.sendMessage({
			customType: DISCUSS_SUMMARY_TYPE,
			content: `# Discuss summary${state.topic ? ` — ${state.topic}` : ""}\n\n${summary}`,
			display: true,
			details: {
				startedAt: state.startedAt,
				endedAt: endedState.endedAt,
				topic: state.topic,
			},
		});
		ctx.ui.notify("Discuss mode ended.", "success");

		if (!ctx.hasUI) {
			return;
		}

		const nextStep = (await ctx.ui.select(
			"Discuss next step",
			[...DISCUSS_NEXT_STEP_OPTIONS],
		)) as DiscussNextStepOption | undefined;
		if (!nextStep || nextStep === "Stop here") {
			return;
		}

		if (nextStep === "Continue to /plan") {
			pi.sendUserMessage("/plan");
			pi.sendUserMessage(buildPlanKickoffFromDiscuss(state, summary), { deliverAs: "followUp" });
			ctx.ui.notify("Queued /plan with the discussion summary as kickoff context.", "success");
			return;
		}

		pi.sendUserMessage(`/mission ${buildMissionKickoffFromDiscuss(state, summary)}`);
		ctx.ui.notify("Queued /mission with the discussion summary as kickoff context.", "success");
	};

	pi.registerCommand("discuss", {
		description: "Toggle conversational workshop mode (usage: /discuss [topic])",
		handler: async (args, ctx) => {
			const existing = getActiveDiscussState(ctx.sessionManager.getBranch() as SessionEntry[]);
			if (existing) {
				await endDiscussMode(ctx);
				return;
			}

			const topic = args.trim() || undefined;
			const state: DiscussModeState = {
				active: true,
				startedAt: Date.now(),
				startedEntryId: ctx.sessionManager.getLeafId(),
				topic,
			};

			pi.appendEntry(DISCUSS_STATE_TYPE, state);
			setDiscussStatus(ctx, state);
			ctx.ui.notify(topic ? `Discuss mode on: ${topic}` : "Discuss mode on. Use /discuss when you want a summary.", "success");

			if (topic) {
				if (ctx.isIdle()) {
					pi.sendUserMessage(topic);
				} else {
					pi.sendUserMessage(topic, { deliverAs: "steer" });
				}
			}
		},
	});

}
