import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, test } from "vitest";

import { loadPlanModePrompt } from "../prompts";

const tempDirs: string[] = [];

afterEach(async () => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (!dir) {
			continue;
		}
		await rm(dir, { recursive: true, force: true });
	}
});

async function createPromptPaths() {
	const tempDir = await mkdtemp(path.join(os.tmpdir(), "plan-md-prompts-"));
	tempDirs.push(tempDir);

	const agentDirPath = path.join(tempDir, "agent");
	await mkdir(agentDirPath, { recursive: true });

	const bundledPromptPath = path.join(tempDir, "bundled", "PLAN.prompt.md");
	await mkdir(path.dirname(bundledPromptPath), { recursive: true });

	return {
		agentDirPath,
		bundledPromptPath,
	};
}

describe("loadPlanModePrompt", () => {
	test("loads bundled prompt when override is missing", async () => {
		const paths = await createPromptPaths();
		await writeFile(paths.bundledPromptPath, "bundled prompt\n", "utf8");

		const prompt = await loadPlanModePrompt(paths);
		expect(prompt).toBe("bundled prompt");
	});

	test("prefers override prompt when present", async () => {
		const paths = await createPromptPaths();
		await writeFile(paths.bundledPromptPath, "bundled prompt\n", "utf8");
		await writeFile(path.join(paths.agentDirPath, "PLAN.prompt.md"), "override prompt\n", "utf8");

		const prompt = await loadPlanModePrompt(paths);
		expect(prompt).toBe("override prompt");
	});

	test("falls back to bundled prompt when override is blank", async () => {
		const paths = await createPromptPaths();
		await writeFile(paths.bundledPromptPath, "bundled prompt\n", "utf8");
		await writeFile(path.join(paths.agentDirPath, "PLAN.prompt.md"), "  \n\t\n", "utf8");

		const prompt = await loadPlanModePrompt(paths);
		expect(prompt).toBe("bundled prompt");
	});

	test("prepends the active canonical plan file path when available", async () => {
		const paths = await createPromptPaths();
		await writeFile(paths.bundledPromptPath, "bundled prompt\n", "utf8");

		const prompt = await loadPlanModePrompt({
			...paths,
			activePlanFilePath: "/tmp/fresh.plan.md",
		});

		expect(prompt).toContain("[ACTIVE PLAN FILE]");
		expect(prompt).toContain("Canonical plan file for this /plan run: /tmp/fresh.plan.md");
		expect(prompt).toContain("If earlier conversation mentions a different plan path, treat that older path as stale");
		expect(prompt).toContain("bundled prompt");
	});

	test("prepends startup interview context when available", async () => {
		const paths = await createPromptPaths();
		await writeFile(paths.bundledPromptPath, "bundled prompt\n", "utf8");

		const prompt = await loadPlanModePrompt({
			...paths,
			interviewResponse: {
				answers: {
					work_type: { answers: ["Refactor"] },
					scope_risk: { answers: ["Breaking Changes", "user_note: avoid API churn"] },
					success_measure: { answers: ["Backwards Compatible"] },
				},
			},
		});

		expect(prompt).toContain("## Planning Context from Startup Interview");
		expect(prompt).toContain("**Work Type**: Refactor");
		expect(prompt).toContain("**Scope & Risk**: Breaking Changes — avoid API churn");
		expect(prompt).toContain("**Success Measure**: Backwards Compatible");
		expect(prompt).toContain("bundled prompt");
	});

	test("bundled prompt tells the model to put the goal at the top of the plan", async () => {
		const paths = await createPromptPaths();
		const prompt = await loadPlanModePrompt({
			agentDirPath: paths.agentDirPath,
			bundledPromptPath: fileURLToPath(new URL("../prompts/PLAN.prompt.md", import.meta.url)),
		});

		expect(prompt).toContain("Include the goal at the top of the plan.");
	});

	test("bundled prompt requires verification and evidence in non-trivial plans", async () => {
		const paths = await createPromptPaths();
		const prompt = await loadPlanModePrompt({
			agentDirPath: paths.agentDirPath,
			bundledPromptPath: fileURLToPath(new URL("../prompts/PLAN.prompt.md", import.meta.url)),
		});

		expect(prompt).toContain("include explicit acceptance criteria, a verification plan, and the required deliverables/evidence");
		expect(prompt).toContain("If a human would normally open the app or exercise the flow to inspect the result");
		expect(prompt).toContain("Design plans around `ready for review` handoffs");
	});
});
