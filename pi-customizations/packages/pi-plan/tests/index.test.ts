import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createExtensionHarness } from "../../../test-utils/extension-runtime-harness.js";
import planExtension from "../index.js";

const tempDirs: string[] = [];

async function createTempDir(): Promise<string> {
	const tempDir = await mkdtemp(path.join(os.tmpdir(), "oh-pi-plan-index-"));
	tempDirs.push(tempDir);
	return tempDir;
}

afterEach(async () => {
	while (tempDirs.length > 0) {
		const tempDir = tempDirs.pop();
		if (!tempDir) {
			continue;
		}
		await rm(tempDir, { recursive: true, force: true });
	}
	vi.restoreAllMocks();
});

describe("plan extension", () => {
	it("writes plans only while plan mode is active", async () => {
		const harness = createExtensionHarness();
		planExtension(harness.pi as never);
		const setPlan = harness.tools.get("set_plan");

		const inactive = await setPlan.execute(
			"tool-1",
			{ plan: "# New plan" },
			new AbortController().signal,
			() => {},
			harness.ctx,
		);
		expect(inactive.isError).toBe(true);
		expect(inactive.content).toEqual([
			{
				type: "text",
				text: "set_plan is only available while plan mode is active.",
			},
		]);
	});

	it("rejects empty plans and writes the canonical plan file when active", async () => {
		const harness = createExtensionHarness();
		const tempDir = await createTempDir();
		const planFilePath = path.join(tempDir, "session.plan.md");
		harness.ctx.ui.setWidget = vi.fn();
		harness.ctx.sessionManager.getEntries = () => [
			{
				type: "custom",
				customType: "pi-plan:state",
				data: {
					version: 1,
					active: true,
					originLeafId: "leaf-1",
					planFilePath,
					lastPlanLeafId: null,
				},
			},
		];

		planExtension(harness.pi as never);
		await harness.emitAsync("session_switch", { type: "session_switch" }, harness.ctx);
		const setPlan = harness.tools.get("set_plan");

		const empty = await setPlan.execute("tool-2", { plan: "   " }, new AbortController().signal, () => {}, harness.ctx);
		expect(empty.isError).toBe(true);
		expect(empty.content).toEqual([
			{
				type: "text",
				text: "set_plan requires non-empty plan text.",
			},
		]);

		const result = await setPlan.execute(
			"tool-3",
			{ plan: "# Canonical Plan\n\n- verify behavior\n- add coverage" },
			new AbortController().signal,
			() => {},
			harness.ctx,
		);
		expect(result.content).toEqual([{ type: "text", text: "Plan written." }]);
		expect(result.details).toEqual({
			plan: "# Canonical Plan\n\n- verify behavior\n- add coverage",
		});
		expect(await readFile(planFilePath, "utf8")).toBe("# Canonical Plan\n\n- verify behavior\n- add coverage\n");
		expect(harness.ctx.ui.setWidget).toHaveBeenCalledWith(
			"pi-plan-banner",
			expect.any(Function),
			expect.objectContaining({ placement: "aboveEditor" }),
		);
	});

	it("injects the plan prompt before agent start when plan mode is active", async () => {
		const harness = createExtensionHarness();
		harness.ctx.sessionManager.getEntries = () => [
			{
				type: "custom",
				customType: "pi-plan:state",
				data: {
					version: 1,
					active: true,
					originLeafId: "leaf-1",
					planFilePath: "/tmp/fresh.plan.md",
					lastPlanLeafId: null,
				},
			},
		];

		planExtension(harness.pi as never);
		await harness.emitAsync("session_switch", { type: "session_switch" }, harness.ctx);
		const [entry] = await harness.emitAsync("before_agent_start", { type: "before_agent_start" }, harness.ctx);

		expect(entry).toEqual({
			message: expect.objectContaining({
				customType: "pi-plan:context",
				content: expect.stringContaining("set_plan"),
				display: false,
			}),
		});
		expect(entry?.message?.content).toContain("[ACTIVE PLAN FILE]");
		expect(entry?.message?.content).toContain("Canonical plan file for this /plan run: /tmp/fresh.plan.md");
	});

	it("queues review-plan plus /mission handoff when exiting into mission", async () => {
		const harness = createExtensionHarness();
		const tempDir = await createTempDir();
		const planFilePath = path.join(tempDir, "session.plan.md");
		harness.ctx.cwd = tempDir;
		harness.ctx.ui.select = vi.fn(async () => "Exit & continue to /mission");
		harness.ctx.sessionManager.getEntries = () => [
			{
				id: "origin-leaf",
				type: "message",
				message: { role: "assistant", content: [{ type: "text", text: "origin" }] },
			},
			{
				id: "planning-leaf",
				type: "message",
				message: { role: "assistant", content: [{ type: "text", text: "planning" }] },
			},
			{
				id: "state-entry",
				type: "custom",
				customType: "pi-plan:state",
				data: {
					version: 1,
					active: true,
					originLeafId: "origin-leaf",
					planFilePath,
					lastPlanLeafId: null,
				},
			},
		];
		harness.ctx.sessionManager.getLeafId = () => "planning-leaf";
		harness.ctx.sessionManager.getSessionDir = () => tempDir;
		harness.ctx.sessionManager.getSessionId = () => "session-1";

		await writeFile(planFilePath, "# Ready plan\n", "utf8");

		planExtension(harness.pi as never);
		await harness.emitAsync("session_switch", { type: "session_switch" }, harness.ctx);
		const planCommand = harness.commands.get("plan");
		await planCommand.handler("", harness.ctx);

		expect(harness.sentUserMessages).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					message: expect.stringContaining("/skill:review-plan Review the active plan file"),
					options: { deliverAs: "followUp" },
				}),
				expect.objectContaining({
					message: expect.stringContaining("/mission Mission kickoff context from a completed /plan pass."),
				}),
				expect.objectContaining({
					message: expect.stringContaining(`Plan file: ${planFilePath}`),
				}),
			]),
		);
	});
});
