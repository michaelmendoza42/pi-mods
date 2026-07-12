import assert from "node:assert/strict";
import test from "node:test";
import askUserInline from "../pi-customizations/extensions/ask-user-inline.ts";

function createToolCallHandler() {
	let handler;
	askUserInline({
		on(eventName, registeredHandler) {
			assert.equal(eventName, "tool_call");
			handler = registeredHandler;
		},
	});
	return handler;
}

test("ask_user prompts default to inline rendering", () => {
	const handler = createToolCallHandler();
	const input = {};

	handler({ toolName: "ask_user", input });

	assert.equal(input.displayMode, "inline");
});

test("ask_user preserves an explicit display mode", () => {
	const handler = createToolCallHandler();
	const overlayInput = { displayMode: "overlay" };
	const inlineInput = { displayMode: "inline" };

	handler({ toolName: "ask_user", input: overlayInput });
	handler({ toolName: "ask_user", input: inlineInput });

	assert.equal(overlayInput.displayMode, "overlay");
	assert.equal(inlineInput.displayMode, "inline");
});

test("other tool calls are unchanged", () => {
	const handler = createToolCallHandler();
	const input = {};

	handler({ toolName: "bash", input });

	assert.deepEqual(input, {});
});
