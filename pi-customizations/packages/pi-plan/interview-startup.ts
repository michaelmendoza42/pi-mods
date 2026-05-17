import type { NormalizedRequestUserInputQuestion, RequestUserInputResponse } from "./types";

const STARTUP_INTERVIEW_QUESTIONS: NormalizedRequestUserInputQuestion[] = [
	{
		id: "work_type",
		header: "Work Type",
		question: "What kind of work are we planning for?",
		options: [
			{
				label: "New Feature",
				description: "Building something new or extending existing functionality.",
			},
			{
				label: "Bug Fix",
				description: "Fixing a specific issue or regression.",
			},
			{
				label: "Refactor",
				description: "Improving code quality, structure, or maintainability.",
			},
			{
				label: "Performance",
				description: "Optimizing speed, memory, or other metrics.",
			},
		],
	},
	{
		id: "scope_risk",
		header: "Scope & Risk",
		question: "Are there any constraints or risks we should keep front-and-center?",
		options: [
			{
				label: "None",
				description: "Proceed with standard assumptions.",
			},
			{
				label: "Tight Timeline",
				description: "Time pressure — prioritize simplicity and quick wins.",
			},
			{
				label: "High Complexity",
				description: "Complex domain — may need extra investigation or phasing.",
			},
			{
				label: "Breaking Changes",
				description: "Risk of API/behavior changes — careful migration planning needed.",
			},
			{
				label: "Other",
				description: "Something else — describe in the next prompt.",
			},
		],
	},
	{
		id: "success_measure",
		header: "Success",
		question: "How will we know the plan is good? What's the top priority?",
		options: [
			{
				label: "Correctness First",
				description: "Focus on getting it right, then optimize.",
			},
			{
				label: "Speed First",
				description: "Fast to implement and iterate.",
			},
			{
				label: "Maintainability",
				description: "Clear, documented, easy for others to understand and change.",
			},
			{
				label: "Backwards Compatible",
				description: "Zero breaking changes — migration or dual-path required.",
			},
		],
	},
];

/**
 * Format interview answers as a context preamble for the plan prompt.
 */
export function formatInterviewContextPreamble(response: RequestUserInputResponse): string {
	const lines: string[] = ["## Planning Context from Startup Interview"];
	lines.push("");

	const answers = response.answers;

	if (answers.work_type?.answers[0]) {
		lines.push(`**Work Type**: ${answers.work_type.answers[0]}`);
	}

	if (answers.scope_risk?.answers[0]) {
		let riskLine = `**Scope & Risk**: ${answers.scope_risk.answers[0]}`;
		if (answers.scope_risk.answers[1]?.startsWith("user_note:")) {
			const note = answers.scope_risk.answers[1].replace("user_note:", "").trim();
			if (note) {
				riskLine += ` — ${note}`;
			}
		}
		lines.push(riskLine);
	}

	if (answers.success_measure?.answers[0]) {
		lines.push(`**Success Measure**: ${answers.success_measure.answers[0]}`);
	}

	lines.push("");
	return lines.join("\n");
}

/**
 * Get the lightweight plan-startup interview questions.
 */
export function getStartupInterviewQuestions(): NormalizedRequestUserInputQuestion[] {
	return STARTUP_INTERVIEW_QUESTIONS.map((question) => ({
		...question,
		options: question.options.map((option) => ({ ...option })),
	}));
}
