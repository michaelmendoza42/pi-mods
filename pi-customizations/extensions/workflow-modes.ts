import type { ExtensionAPI, ExtensionContext, InputEvent, InputEventResult } from "@earendil-works/pi-coding-agent";
import { truncateToWidth } from "@earendil-works/pi-tui";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

type WorkflowMode = "plan" | "discuss" | "mission";

type CustomSessionEntry = {
	type?: string;
	customType?: string;
	data?: unknown;
};

const WIDGET_KEY = "workflow-modes";
const WEB_STATUS_VERSION = 1;
const DISCUSS_STATE_TYPE = "discuss-mode-state";
const PLAN_STATE_TYPE = "pi-plan:state";
const MONITORED_COMMANDS = new Set<WorkflowMode>(["plan", "discuss", "mission"]);

function getLatestCustomEntry(ctx: ExtensionContext, customType: string): CustomSessionEntry | undefined {
	const entries = ctx.sessionManager.getEntries() as CustomSessionEntry[];
	for (let i = entries.length - 1; i >= 0; i--) {
		const entry = entries[i];
		if (entry?.type === "custom" && entry.customType === customType) {
			return entry;
		}
	}
	return undefined;
}

function isPlanActive(ctx: ExtensionContext): boolean {
	const entry = getLatestCustomEntry(ctx, PLAN_STATE_TYPE);
	const data = entry?.data;
	return !!data && typeof data === "object" && (data as { active?: unknown }).active === true;
}

function isDiscussActive(ctx: ExtensionContext): boolean {
	const entry = getLatestCustomEntry(ctx, DISCUSS_STATE_TYPE);
	const data = entry?.data;
	return !!data && typeof data === "object" && (data as { active?: unknown }).active === true;
}

function findMissionStateFile(startDir: string): string | null {
	let current = path.resolve(startDir);
	for (;;) {
		const candidate = path.join(current, ".pi", "mission-control", "state.json");
		if (existsSync(candidate)) return candidate;
		const parent = path.dirname(current);
		if (parent === current) return null;
		current = parent;
	}
}

function isMissionActive(ctx: ExtensionContext): boolean {
	const statePath = findMissionStateFile(ctx.cwd);
	if (!statePath) return false;
	try {
		const raw = JSON.parse(readFileSync(statePath, "utf8")) as { active_run_id?: unknown };
		return typeof raw.active_run_id === "string" && raw.active_run_id.trim().length > 0;
	} catch {
		return false;
	}
}

function getActiveModes(ctx: ExtensionContext): WorkflowMode[] {
	const modes: WorkflowMode[] = [];
	if (isPlanActive(ctx)) modes.push("plan");
	if (isDiscussActive(ctx)) modes.push("discuss");
	if (isMissionActive(ctx)) modes.push("mission");
	return modes;
}

function parseWorkflowCommand(text: string): WorkflowMode | null {
	const match = text.trim().match(/^\/(plan|discuss|mission)(?:\s|$)/);
	if (!match) return null;
	const command = match[1] as WorkflowMode;
	return MONITORED_COMMANDS.has(command) ? command : null;
}

function installWidget(ctx: ExtensionContext): void {
	if (ctx.hasUI === false) return;

	ctx.ui.setWidget(
		WIDGET_KEY,
		(_tui, theme) => ({
			invalidate() {},
			render(width: number): string[] {
				const activeModes = getActiveModes(ctx);
				const renderMode = (mode: WorkflowMode) => {
					const label = `/${mode}`;
					return activeModes.includes(mode)
						? theme.fg("accent", theme.bold(label))
						: theme.fg("muted", label);
				};

				let line = [
					theme.fg("dim", "Modes:"),
					renderMode("plan"),
					renderMode("discuss"),
					renderMode("mission"),
				].join("  ");

				if (activeModes.length === 1) {
					line += theme.fg("warning", "  • exit active mode before switching");
				} else if (activeModes.length > 1) {
					line += theme.fg("error", "  • multiple active modes detected");
				}

				return [truncateToWidth(line, Math.max(1, width), theme.fg("dim", "..."))];
			},
		}),
		{ placement: "belowEditor" },
	);
}

// PI WEB cannot render terminal widgets, so publish the same state through a
// versioned status value that browser clients can validate independently.
function syncWebStatus(ctx: ExtensionContext): void {
	if (ctx.hasUI === false) return;
	ctx.ui.setStatus(WIDGET_KEY, JSON.stringify({
		version: WEB_STATUS_VERSION,
		activeModes: getActiveModes(ctx),
	}));
}

function clearWidget(ctx: ExtensionContext): void {
	if (ctx.hasUI === false) return;
	ctx.ui.setWidget(WIDGET_KEY, undefined, { placement: "belowEditor" });
	// Keep the browser status until the session runtime is disposed. Pi emits
	// session_shutdown during a reload before its replacement emits session_start;
	// clearing it here makes the web mode rail disappear during that transition.
}

function buildModeConflictMessage(activeModes: WorkflowMode[], targetMode: WorkflowMode): string {
	const activeLabels = activeModes.map((mode) => `/${mode}`);
	if (activeModes.length === 1) {
		if (activeModes[0] === "mission") {
			return `Already in /mission. Finish or clear it before starting /${targetMode}.`;
		}
		return `Already in ${activeLabels[0]}. Exit it before starting /${targetMode}.`;
	}
	return `Multiple workflow modes look active (${activeLabels.join(", ")}). Clear them before starting /${targetMode}.`;
}

export default function workflowModes(pi: ExtensionAPI) {
	const refresh = (ctx: ExtensionContext) => {
		installWidget(ctx);
		syncWebStatus(ctx);
	};

	pi.on("session_start", (_event, ctx) => refresh(ctx));
	pi.on("session_tree", (_event, ctx) => refresh(ctx));
	pi.on("session_fork", (_event, ctx) => refresh(ctx));
	pi.on("session_shutdown", (_event, ctx) => clearWidget(ctx));
	pi.on("turn_end", (_event, ctx) => refresh(ctx));
	pi.on("tool_execution_end", (_event, ctx) => refresh(ctx));

	pi.on("input", (event: InputEvent, ctx): InputEventResult | undefined => {
		if (event.source === "extension") return { action: "continue" };
		const targetMode = parseWorkflowCommand(event.text);
		if (!targetMode) return { action: "continue" };

		const activeModes = getActiveModes(ctx);
		if (activeModes.length === 0 || (activeModes.length === 1 && activeModes[0] === targetMode)) {
			return { action: "continue" };
		}

		ctx.ui.notify(buildModeConflictMessage(activeModes, targetMode), "warning");
		return { action: "handled" };
	});
}
