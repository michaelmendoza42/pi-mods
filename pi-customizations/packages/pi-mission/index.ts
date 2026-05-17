import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

type AskUserOption = string | { title?: string; description?: string };

type AskUserInput = {
	question?: string;
	context?: string;
	options?: AskUserOption[];
};

const GUIDANCE_TTL_MS = 5 * 60 * 1000;
const MISSION_PATH_RE = /(?:\.\/)?\.pi\/mission-control\/runs\/[\w-]+\/[\w./-]+\.md/g;
const REVIEW_MARKERS = [
	"/skill:review-plan",
	"review-plan",
	"Verdict:",
	"READY WITH MINOR CHANGES",
	"NOT READY",
	"reviewed requirements",
	"reviewed architecture",
	"reviewed validation",
	"reviewed plan",
	"I ran a pragmatic review",
	"I already folded those changes",
];

function stringifyOption(option: AskUserOption): string {
	if (typeof option === "string") return option;
	return [option.title, option.description].filter(Boolean).join(" — ");
}

function collectText(input: AskUserInput): string {
	return [input.question, input.context, ...(input.options ?? []).map(stringifyOption)].filter(Boolean).join("\n");
}

function normalize(text: string): string {
	return text.toLowerCase();
}

function looksLikeApprovalRequest(input: AskUserInput): boolean {
	const question = normalize(input.question ?? "");
	if (question.includes("approve")) return true;
	return (input.options ?? []).some((option) => normalize(stringifyOption(option)).includes("approve"));
}

function looksMissionScoped(input: AskUserInput): boolean {
	const combined = normalize(collectText(input));
	return combined.includes(".pi/mission-control/") || combined.includes("mission");
}

function alreadyReviewed(input: AskUserInput): boolean {
	const combined = collectText(input);
	return REVIEW_MARKERS.some((marker) => combined.includes(marker));
}

function extractMissionFiles(input: AskUserInput): string[] {
	const matches = collectText(input).match(MISSION_PATH_RE) ?? [];
	return [...new Set(matches)];
}

function inferArtifactHint(input: AskUserInput): string {
	const combined = normalize(collectText(input));
	if (combined.includes("requirements")) return "the current requirements artifact";
	if (combined.includes("architecture") || combined.includes("validation")) return "the current architecture and validation artifacts";
	if (combined.includes("phases") || combined.includes("tasks") || combined.includes("execution plan")) return "the current planning artifact(s)";
	return "the current mission artifact(s)";
}

function buildReviewInstruction(input: AskUserInput): string {
	const files = extractMissionFiles(input);
	const fileLines = files.length > 0 ? files.map((file) => `- \`${file}\``).join("\n") : "";
	const targetText = files.length > 0 ? `Review these mission artifacts before asking for approval:\n${fileLines}` : `Review ${inferArtifactHint(input)} before asking for approval.`;

	return [
		`/skill:review-plan ${targetText}`,
		"Apply the review-plan rubric pragmatically.",
		"If you find material issues, update the relevant mission artifact(s) before re-asking.",
		"Then ask the approval question again with the review verdict and any applied changes summarized in the context.",
	].join("\n\n");
}

function buildRequestKey(input: AskUserInput): string {
	return `${input.question ?? ""}\n---\n${input.context ?? ""}`;
}

function cleanupRecentGuidance(recentGuidance: Map<string, number>): void {
	const now = Date.now();
	for (const [key, timestamp] of recentGuidance.entries()) {
		if (now - timestamp > GUIDANCE_TTL_MS) recentGuidance.delete(key);
	}
}

function looksLikeMissionSession(ctx: ExtensionContext, prompt: string): boolean {
	if (normalize(prompt).includes("/mission") || prompt.includes(".pi/mission-control/")) return true;
	return ctx.sessionManager.getEntries().slice(-24).some((entry) => {
		const text = JSON.stringify(entry);
		return text.includes(".pi/mission-control/") || text.includes("mission-orchestrator") || text.includes("/mission");
	});
}

export default function missionReviewGate(pi: ExtensionAPI) {
	const recentGuidance = new Map<string, number>();

	pi.on("before_agent_start", async (event, ctx) => {
		if (!looksLikeMissionSession(ctx, event.prompt)) return;
		return {
			systemPrompt: `${event.systemPrompt}\n\nMission approval gate: before any ask_user approval request about mission artifacts or mission stage transitions, run /skill:review-plan on the relevant current artifact(s) first, apply any material fixes if needed, and only then ask for approval. The approval context must include the review verdict and any important edits that were applied.`,
		};
	});

	pi.on("tool_call", async (event) => {
		if (event.toolName !== "ask_user") return;
		const input = (event.input ?? {}) as AskUserInput;
		if (!looksLikeApprovalRequest(input)) return;
		if (!looksMissionScoped(input)) return;
		if (alreadyReviewed(input)) return;

		cleanupRecentGuidance(recentGuidance);
		const key = buildRequestKey(input);
		if (!recentGuidance.has(key)) {
			recentGuidance.set(key, Date.now());
			pi.sendUserMessage(buildReviewInstruction(input), { deliverAs: "steer" });
		}

		return {
			block: true,
			reason: "Local /mission policy: run /skill:review-plan on the relevant mission artifact(s), apply any material fixes, then re-ask this approval with the review verdict summarized in the context.",
		};
	});
}
