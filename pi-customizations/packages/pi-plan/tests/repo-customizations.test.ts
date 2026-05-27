import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

const testDir = path.dirname(fileURLToPath(import.meta.url));
const customizationsRoot = path.resolve(testDir, "../../..");

async function readCustomizationFile(relativePath: string) {
	return await readFile(path.join(customizationsRoot, relativePath), "utf8");
}

describe("repo workflow customizations", () => {
	test("AGENTS and /plan prompt define the execution mode workflow", async () => {
		const agents = await readCustomizationFile("config/AGENTS.md");
		const planPrompt = await readCustomizationFile("config/PLAN.prompt.md");

		expect(agents).toContain("## Execution mode selection");
		expect(agents).toContain("Default to `Standard`.");
		expect(agents).toContain("### Fast");
		expect(agents).toContain("### High-risk");
		expect(agents).toContain("## No freelancing default");

		expect(planPrompt).toContain("choose an execution mode during planning: `Fast`, `Standard`, or `High-risk`");
		expect(planPrompt).toContain("include a short `Execution mode` section");
		expect(planPrompt).toContain("approval gates");
		expect(planPrompt).toContain("verification expectations");
	});

	test("mission skills carry execution mode rules through requirements, planning, and execution", async () => {
		const research = await readCustomizationFile("skills/mission-research/SKILL.md");
		const techLead = await readCustomizationFile("skills/mission-tech-lead/SKILL.md");
		const pm = await readCustomizationFile("skills/mission-pm/SKILL.md");
		const orchestrator = await readCustomizationFile("skills/mission-orchestrator/SKILL.md");

		expect(research).toContain("Determine the mission execution mode early");
		expect(research).toContain("Before any approval request about `00-requirements.md`");
		expect(techLead).toContain("Execution mode impact");
		expect(techLead).toContain("Before any approval request about architecture, validation");
		expect(pm).toContain("per-phase mode overrides");
		expect(pm).toContain("task execution mode");
		expect(pm).toContain("Before any approval request about the task plan");
		expect(orchestrator).toContain("Execution mode: Fast | Standard | High-risk");
		expect(orchestrator).toContain("Mode-specific directives");
		expect(orchestrator).toContain("missing required evidence for the task's mode");
	});
});
