export function createExtensionHarness() {
	const eventHandlers = new Map();
	const tools = new Map();
	const commands = new Map();
	const shortcuts = new Map();
	const messageRenderers = new Map();
	const sentMessages = [];
	const sentUserMessages = [];
	const sessionEntries = [];
	let activeTools = [];
	let editorText = "";
	let entryCounter = 0;

	const ctx = {
		cwd: "/tmp",
		hasUI: true,
		isIdle: () => true,
		navigateTree: async () => ({ cancelled: false }),
		waitForIdle: async () => {},
		ui: {
			confirm: async () => true,
			custom: async () => null,
			getEditorText: () => editorText,
			notify: () => {},
			select: async () => undefined,
			setEditorText: (text) => {
				editorText = String(text ?? "");
			},
			setWidget: () => {},
		},
		sessionManager: {
			appendLabelChange: () => {},
			branch: () => {},
			getEntries: () => sessionEntries,
			getEntry: () => undefined,
			getLeafId: () => "leaf-1",
			getSessionDir: () => "/tmp",
			getSessionFile: () => undefined,
			getSessionId: () => "session-1",
			resetLeaf: () => {},
		},
	};

	const pi = {
		on: (eventName, handler) => {
			const handlers = eventHandlers.get(eventName) ?? [];
			handlers.push(handler);
			eventHandlers.set(eventName, handlers);
		},
		registerTool: (tool) => {
			tools.set(tool.name, tool);
		},
		registerCommand: (name, command) => {
			commands.set(name, command);
		},
		registerShortcut: (shortcut, options) => {
			shortcuts.set(shortcut, options);
		},
		registerMessageRenderer: (type, renderer) => {
			messageRenderers.set(type, renderer);
		},
		appendEntry: (customType, data) => {
			sessionEntries.push({
				id: `entry-${++entryCounter}`,
				type: "custom",
				customType,
				data,
			});
		},
		getActiveTools: () => [...activeTools],
		setActiveTools: (nextTools) => {
			activeTools = [...nextTools];
		},
		sendMessage: (message) => {
			sentMessages.push(message);
		},
		sendUserMessage: (message, options) => {
			sentUserMessages.push({ message, options });
		},
	};

	const emit = (eventName, event = { type: eventName }, emitCtx = ctx) => {
		const handlers = eventHandlers.get(eventName) ?? [];
		return handlers.map((handler) => handler(event, emitCtx));
	};

	const emitAsync = async (eventName, event = { type: eventName }, emitCtx = ctx) => {
		const handlers = eventHandlers.get(eventName) ?? [];
		const results = [];
		for (const handler of handlers) {
			results.push(await handler(event, emitCtx));
		}
		return results;
	};

	return {
		commands,
		ctx,
		emit,
		emitAsync,
		eventHandlers,
		messageRenderers,
		pi,
		sentMessages,
		sentUserMessages,
		sessionEntries,
		shortcuts,
		tools,
	};
}
