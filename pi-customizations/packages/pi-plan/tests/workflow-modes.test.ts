import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import workflowModes from "../../../extensions/workflow-modes.js";
import { createExtensionHarness } from "../../../test-utils/extension-runtime-harness.js";

const tempDirs: string[] = [];

async function createTempDir(): Promise<string> {
	const tempDir = await mkdtemp(path.join(os.tmpdir(), "pi-workflow-modes-"));
	tempDirs.push(tempDir);
	return tempDir;
}

function latestPublishedStatus(setStatus: ReturnType<typeof vi.fn>) {
	const calls = setStatus.mock.calls.filter(([key]) => key === "workflow-modes");
	return calls.at(-1)?.[1];
}

afterEach(async () => {
	while (tempDirs.length > 0) {
		const tempDir = tempDirs.pop();
		if (tempDir) await rm(tempDir, { recursive: true, force: true });
	}
	vi.restoreAllMocks();
});

describe("workflow mode publisher", () => {
	it("detects plan, discuss, and ancestor mission state", async () => {
		const harness = createExtensionHarness();
		const projectDir = await createTempDir();
		const nestedDir = path.join(projectDir, "packages", "app");
		await mkdir(path.join(projectDir, ".pi", "mission-control"), { recursive: true });
		await mkdir(nestedDir, { recursive: true });
		await writeFile(
			path.join(projectDir, ".pi", "mission-control", "state.json"),
			JSON.stringify({ active_run_id: "run-1" }),
		);
		harness.ctx.cwd = nestedDir;
		harness.sessionEntries.push(
			{ type: "custom", customType: "pi-plan:state", data: { active: true } },
			{ type: "custom", customType: "discuss-mode-state", data: { active: true } },
		);
		const setStatus = vi.fn();
		harness.ctx.ui.setStatus = setStatus;
		harness.ctx.ui.setWidget = vi.fn();

		workflowModes(harness.pi as never);
		harness.emit("session_start", { type: "session_start" }, harness.ctx);

		expect(latestPublishedStatus(setStatus)).toBe(JSON.stringify({
			version: 1,
			activeModes: ["plan", "discuss", "mission"],
		}));
	});

	it("refreshes the versioned status across session and execution lifecycle events", () => {
		const harness = createExtensionHarness();
		const setStatus = vi.fn();
		harness.ctx.ui.setStatus = setStatus;
		harness.ctx.ui.setWidget = vi.fn();
		workflowModes(harness.pi as never);

		for (const eventName of [
			"session_start",
			"session_tree",
			"session_fork",
			"turn_end",
			"tool_execution_end",
		]) {
			harness.emit(eventName, { type: eventName }, harness.ctx);
		}

		expect(setStatus).toHaveBeenCalledTimes(5);
		for (const [, value] of setStatus.mock.calls) {
			expect(value).toBe(JSON.stringify({ version: 1, activeModes: [] }));
		}
	});

	it("keeps web status during shutdown while clearing the terminal widget", () => {
		const harness = createExtensionHarness();
		const setStatus = vi.fn();
		const setWidget = vi.fn();
		harness.ctx.ui.setStatus = setStatus;
		harness.ctx.ui.setWidget = setWidget;
		workflowModes(harness.pi as never);
		harness.emit("session_start", { type: "session_start" }, harness.ctx);

		setStatus.mockClear();
		setWidget.mockClear();
		harness.emit("session_shutdown", { type: "session_shutdown" }, harness.ctx);

		expect(setStatus).not.toHaveBeenCalled();
		expect(setWidget).toHaveBeenCalledWith(
			"workflow-modes",
			undefined,
			{ placement: "belowEditor" },
		);
	});

	it("blocks a conflicting user command but allows the sole active mode and extension input", () => {
		const harness = createExtensionHarness();
		harness.sessionEntries.push({
			type: "custom",
			customType: "pi-plan:state",
			data: { active: true },
		});
		harness.ctx.ui.setStatus = vi.fn();
		harness.ctx.ui.setWidget = vi.fn();
		harness.ctx.ui.notify = vi.fn();
		workflowModes(harness.pi as never);

		expect(harness.emit("input", { text: "/discuss ideas", source: "user" }, harness.ctx)).toEqual([
			{ action: "handled" },
		]);
		expect(harness.ctx.ui.notify).toHaveBeenCalledWith(
			"Already in /plan. Exit it before starting /discuss.",
			"warning",
		);
		expect(harness.emit("input", { text: "/plan", source: "user" }, harness.ctx)).toEqual([
			{ action: "continue" },
		]);
		expect(harness.emit("input", { text: "/mission", source: "extension" }, harness.ctx)).toEqual([
			{ action: "continue" },
		]);
	});

	it("blocks every user workflow command when multiple modes are active", () => {
		const harness = createExtensionHarness();
		harness.sessionEntries.push(
			{ type: "custom", customType: "pi-plan:state", data: { active: true } },
			{ type: "custom", customType: "discuss-mode-state", data: { active: true } },
		);
		harness.ctx.ui.setStatus = vi.fn();
		harness.ctx.ui.setWidget = vi.fn();
		harness.ctx.ui.notify = vi.fn();
		workflowModes(harness.pi as never);

		for (const command of ["/plan", "/mission"]) {
			expect(harness.emit("input", { text: command, source: "user" }, harness.ctx)).toEqual([
				{ action: "handled" },
			]);
		}
		expect(harness.ctx.ui.notify).toHaveBeenLastCalledWith(
			"Multiple workflow modes look active (/plan, /discuss). Clear them before starting /mission.",
			"warning",
		);
	});
});
