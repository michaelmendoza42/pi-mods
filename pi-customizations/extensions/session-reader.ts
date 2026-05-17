/**
 * Session Reader Extension
 *
 * Adds tools the LLM can call to look through your past pi sessions:
 *
 *   - list_pi_sessions   List sessions with filters (project, name, date, limit)
 *   - read_pi_session    Read a full session as a readable transcript
 *   - search_pi_sessions Keyword/regex search across all sessions, with snippets
 *
 * Sessions live at ~/.pi/agent/sessions/<dir-slug>/<timestamp>_<uuid>.jsonl
 * See docs/session-format.md for the JSONL schema.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { promises as fs } from "node:fs";
import * as path from "node:path";
import * as os from "node:os";

const SESSIONS_DIR =
	process.env.PI_CODING_AGENT_SESSION_DIR ||
	path.join(process.env.PI_CODING_AGENT_DIR || path.join(os.homedir(), ".pi", "agent"), "sessions");

// ---------- helpers ----------

interface SessionMeta {
	file: string;
	id: string;
	cwd: string;
	createdAt: string;
	updatedAt: string;
	name?: string;
	messageCount: number;
	userMessageCount: number;
	firstUserText?: string;
	bytes: number;
}

interface ParsedEntry {
	type: string;
	id?: string;
	parentId?: string | null;
	timestamp?: string;
	[k: string]: any;
}

async function listSessionFiles(): Promise<string[]> {
	const files: string[] = [];
	let projectDirs: string[];
	try {
		projectDirs = await fs.readdir(SESSIONS_DIR);
	} catch {
		return [];
	}
	for (const d of projectDirs) {
		const full = path.join(SESSIONS_DIR, d);
		let stat;
		try {
			stat = await fs.stat(full);
		} catch {
			continue;
		}
		if (!stat.isDirectory()) continue;
		let inner: string[];
		try {
			inner = await fs.readdir(full);
		} catch {
			continue;
		}
		for (const f of inner) {
			if (f.endsWith(".jsonl")) files.push(path.join(full, f));
		}
	}
	return files;
}

async function readJsonl(file: string): Promise<ParsedEntry[]> {
	const raw = await fs.readFile(file, "utf8");
	const out: ParsedEntry[] = [];
	for (const line of raw.split("\n")) {
		const t = line.trim();
		if (!t) continue;
		try {
			out.push(JSON.parse(t));
		} catch {
			/* tolerate corrupt lines */
		}
	}
	return out;
}

function extractText(content: any): string {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	const parts: string[] = [];
	for (const c of content) {
		if (!c || typeof c !== "object") continue;
		if (c.type === "text" && typeof c.text === "string") parts.push(c.text);
		else if (c.type === "thinking" && typeof c.thinking === "string") parts.push(`[thinking] ${c.thinking}`);
		else if (c.type === "image") parts.push("[image]");
		else if (c.type === "toolCall") parts.push(`[toolCall ${c.name}] ${JSON.stringify(c.arguments)}`);
	}
	return parts.join("\n");
}

async function getSessionMeta(file: string): Promise<SessionMeta | null> {
	let entries: ParsedEntry[];
	try {
		entries = await readJsonl(file);
	} catch {
		return null;
	}
	if (entries.length === 0) return null;
	const header = entries[0];
	if (header.type !== "session") return null;

	let messageCount = 0;
	let userMessageCount = 0;
	let firstUserText: string | undefined;
	let name: string | undefined;
	let lastTs: string = header.timestamp || "";

	for (const e of entries) {
		if (e.timestamp && e.timestamp > lastTs) lastTs = e.timestamp;
		if (e.type === "message" && e.message) {
			messageCount++;
			if (e.message.role === "user") {
				userMessageCount++;
				if (!firstUserText) firstUserText = extractText(e.message.content).slice(0, 200);
			}
		} else if (e.type === "session_info" && typeof e.name === "string") {
			name = e.name;
		}
	}

	let bytes = 0;
	try {
		bytes = (await fs.stat(file)).size;
	} catch {}

	return {
		file,
		id: header.id,
		cwd: header.cwd || "",
		createdAt: header.timestamp || "",
		updatedAt: lastTs,
		name,
		messageCount,
		userMessageCount,
		firstUserText,
		bytes,
	};
}

async function resolveSession(idOrPath: string): Promise<string | null> {
	// Absolute or relative path
	if (idOrPath.includes("/") || idOrPath.endsWith(".jsonl")) {
		try {
			await fs.access(idOrPath);
			return idOrPath;
		} catch {
			return null;
		}
	}
	// Match by session UUID prefix in header, or filename containing it
	const files = await listSessionFiles();
	const lower = idOrPath.toLowerCase();
	// Quick filename pass first (filenames typically contain the uuid)
	const fileMatches = files.filter((f) => path.basename(f).toLowerCase().includes(lower));
	if (fileMatches.length === 1) return fileMatches[0];
	if (fileMatches.length > 1) return null; // ambiguous

	// Header pass
	const matches: string[] = [];
	for (const f of files) {
		try {
			const raw = await fs.readFile(f, "utf8");
			const firstLine = raw.split("\n", 1)[0];
			const header = JSON.parse(firstLine);
			if (header?.id?.toLowerCase().startsWith(lower)) matches.push(f);
		} catch {}
		if (matches.length > 1) break;
	}
	if (matches.length === 1) return matches[0];
	return null;
}

function fmtMeta(m: SessionMeta): string {
	const created = m.createdAt ? new Date(m.createdAt).toISOString().replace("T", " ").slice(0, 16) : "";
	const updated = m.updatedAt ? new Date(m.updatedAt).toISOString().replace("T", " ").slice(0, 16) : "";
	const head = m.name ? `"${m.name}"` : (m.firstUserText ?? "").replace(/\s+/g, " ").slice(0, 80);
	return `${m.id.slice(0, 8)}  ${created}  →  ${updated}  msgs=${m.messageCount} (user=${m.userMessageCount})\n  cwd: ${m.cwd}\n  file: ${m.file}\n  ${head}`;
}

// ---------- extension ----------

export default function sessionReaderExtension(pi: ExtensionAPI) {
	pi.registerTool({
		name: "list_pi_sessions",
		label: "List Pi Sessions",
		description:
			"List past pi coding agent sessions stored under ~/.pi/agent/sessions. Supports filtering by project (cwd substring), session name/first-message text, and date range. Returns metadata, not full transcripts — use read_pi_session to read a session.",
		parameters: Type.Object({
			cwdContains: Type.Optional(
				Type.String({ description: "Filter to sessions whose cwd contains this substring (case-insensitive)." }),
			),
			textContains: Type.Optional(
				Type.String({
					description:
						"Filter to sessions whose name or first user message contains this substring (case-insensitive).",
				}),
			),
			since: Type.Optional(
				Type.String({ description: "Only sessions updated on/after this ISO date (e.g. 2026-04-01)." }),
			),
			until: Type.Optional(
				Type.String({ description: "Only sessions updated on/before this ISO date." }),
			),
			limit: Type.Optional(Type.Number({ description: "Max sessions to return. Default 30." })),
			sort: Type.Optional(
				Type.Union(
					[Type.Literal("updated"), Type.Literal("created"), Type.Literal("messages")],
					{ description: "Sort key. Default 'updated'." },
				),
			),
		}),
		async execute(_id, params) {
			const files = await listSessionFiles();
			const metas: SessionMeta[] = [];
			for (const f of files) {
				const m = await getSessionMeta(f);
				if (!m) continue;
				if (params.cwdContains && !m.cwd.toLowerCase().includes(params.cwdContains.toLowerCase())) continue;
				if (params.textContains) {
					const needle = params.textContains.toLowerCase();
					const hay = `${m.name || ""}\n${m.firstUserText || ""}`.toLowerCase();
					if (!hay.includes(needle)) continue;
				}
				if (params.since && m.updatedAt < params.since) continue;
				if (params.until && m.updatedAt > params.until + "T23:59:59") continue;
				metas.push(m);
			}
			const sortKey = params.sort || "updated";
			metas.sort((a, b) => {
				if (sortKey === "messages") return b.messageCount - a.messageCount;
				if (sortKey === "created") return b.createdAt.localeCompare(a.createdAt);
				return b.updatedAt.localeCompare(a.updatedAt);
			});
			const limit = params.limit ?? 30;
			const shown = metas.slice(0, limit);
			const text = [
				`Found ${metas.length} session(s) matching filters; showing ${shown.length}.`,
				"",
				...shown.map(fmtMeta),
			].join("\n");
			return {
				content: [{ type: "text", text }],
				details: { total: metas.length, shown: shown.length, sessions: shown },
			};
		},
	});

	pi.registerTool({
		name: "read_pi_session",
		label: "Read Pi Session",
		description:
			"Read a past pi session as a readable transcript. Accepts a session ID prefix (matching the UUID in the JSONL header), an absolute .jsonl path, or a filename substring. Returns the full conversation in linear file order with optional inclusion of tool calls/results and thinking blocks.",
		parameters: Type.Object({
			session: Type.String({
				description: "Session UUID prefix, .jsonl path, or filename substring.",
			}),
			includeToolCalls: Type.Optional(
				Type.Boolean({ description: "Include assistant tool calls. Default true." }),
			),
			includeToolResults: Type.Optional(
				Type.Boolean({ description: "Include tool results. Default true." }),
			),
			includeThinking: Type.Optional(
				Type.Boolean({ description: "Include assistant thinking blocks. Default false." }),
			),
			toolResultMaxChars: Type.Optional(
				Type.Number({ description: "Truncate each tool result to this many chars. Default 1500." }),
			),
			maxChars: Type.Optional(
				Type.Number({ description: "Hard cap on returned transcript length. Default 200000." }),
			),
		}),
		async execute(_id, params) {
			const file = await resolveSession(params.session);
			if (!file) {
				return {
					content: [
						{
							type: "text",
							text: `No session matched "${params.session}" (or match was ambiguous). Use list_pi_sessions to find one.`,
						},
					],
					details: { error: "not_found" },
					isError: true,
				};
			}
			const includeToolCalls = params.includeToolCalls ?? true;
			const includeToolResults = params.includeToolResults ?? true;
			const includeThinking = params.includeThinking ?? false;
			const toolResultMaxChars = params.toolResultMaxChars ?? 1500;
			const maxChars = params.maxChars ?? 200_000;

			const entries = await readJsonl(file);
			const header = entries[0];
			const lines: string[] = [];
			lines.push(`# Session ${header?.id || ""}`);
			lines.push(`file: ${file}`);
			if (header?.cwd) lines.push(`cwd:  ${header.cwd}`);
			if (header?.timestamp) lines.push(`created: ${header.timestamp}`);
			lines.push("");

			let truncated = false;
			let charCount = lines.join("\n").length;
			const push = (s: string) => {
				if (truncated) return;
				if (charCount + s.length + 1 > maxChars) {
					lines.push(`\n[transcript truncated at ${maxChars} chars]`);
					truncated = true;
					return;
				}
				lines.push(s);
				charCount += s.length + 1;
			};

			for (const e of entries) {
				if (truncated) break;
				if (e.type === "session") continue;
				if (e.type === "message" && e.message) {
					const m = e.message;
					const ts = e.timestamp ? ` (${e.timestamp})` : "";
					if (m.role === "user") {
						push(`\n--- USER${ts} ---`);
						push(extractText(m.content));
					} else if (m.role === "assistant") {
						push(`\n--- ASSISTANT [${m.model || m.provider || "?"}]${ts} ---`);
						const content = Array.isArray(m.content) ? m.content : [];
						for (const c of content) {
							if (c.type === "text") push(c.text);
							else if (c.type === "thinking" && includeThinking) push(`[thinking]\n${c.thinking}`);
							else if (c.type === "toolCall" && includeToolCalls) {
								const args = JSON.stringify(c.arguments);
								const trimmed = args.length > 500 ? args.slice(0, 500) + "…" : args;
								push(`[tool ${c.name}] ${trimmed}`);
							}
						}
						if (m.stopReason && m.stopReason !== "stop") push(`[stop: ${m.stopReason}]`);
					} else if (m.role === "toolResult" && includeToolResults) {
						const txt = extractText(m.content);
						const trimmed = txt.length > toolResultMaxChars ? txt.slice(0, toolResultMaxChars) + "…[truncated]" : txt;
						push(`\n--- TOOL RESULT [${m.toolName}]${m.isError ? " (error)" : ""} ---`);
						push(trimmed);
					} else if (m.role === "bashExecution") {
						push(`\n--- BASH ---`);
						push(`$ ${m.command}`);
						const out = (m.output || "").trim();
						if (out) {
							const trimmed = out.length > toolResultMaxChars ? out.slice(0, toolResultMaxChars) + "…[truncated]" : out;
							push(trimmed);
						}
						if (m.exitCode !== undefined && m.exitCode !== 0) push(`[exit ${m.exitCode}]`);
					} else if (m.role === "compactionSummary") {
						push(`\n--- COMPACTION SUMMARY ---`);
						push(m.summary || "");
					} else if (m.role === "branchSummary") {
						push(`\n--- BRANCH SUMMARY ---`);
						push(m.summary || "");
					}
				} else if (e.type === "compaction") {
					push(`\n--- COMPACTION ---`);
					push(e.summary || "");
				} else if (e.type === "branch_summary") {
					push(`\n--- BRANCH SUMMARY (from ${e.fromId}) ---`);
					push(e.summary || "");
				} else if (e.type === "model_change") {
					push(`\n[model changed → ${e.provider}/${e.modelId}]`);
				} else if (e.type === "session_info") {
					push(`\n[session named: ${e.name}]`);
				}
			}

			return {
				content: [{ type: "text", text: lines.join("\n") }],
				details: { file, sessionId: header?.id, truncated, totalChars: charCount },
			};
		},
	});

	pi.registerTool({
		name: "search_pi_sessions",
		label: "Search Pi Sessions",
		description:
			"Search the text content of past pi sessions for a keyword or regex. Returns a ranked list of matching sessions with snippets. Use read_pi_session to read a full match.",
		parameters: Type.Object({
			query: Type.String({ description: "Substring or regex to search for." }),
			regex: Type.Optional(
				Type.Boolean({ description: "Treat query as a JS regex (case-insensitive). Default false (plain substring)." }),
			),
			cwdContains: Type.Optional(
				Type.String({ description: "Restrict to sessions whose cwd contains this substring." }),
			),
			roles: Type.Optional(
				Type.Array(
					Type.Union([
						Type.Literal("user"),
						Type.Literal("assistant"),
						Type.Literal("toolResult"),
						Type.Literal("bashExecution"),
					]),
					{ description: "Limit which message roles are searched. Default: user + assistant." },
				),
			),
			since: Type.Optional(Type.String({ description: "Only sessions updated on/after this ISO date." })),
			until: Type.Optional(Type.String({ description: "Only sessions updated on/before this ISO date." })),
			maxSessions: Type.Optional(Type.Number({ description: "Max matching sessions to return. Default 20." })),
			maxSnippetsPerSession: Type.Optional(
				Type.Number({ description: "Max snippets per session. Default 3." }),
			),
			snippetContext: Type.Optional(
				Type.Number({ description: "Chars of context around each match. Default 120." }),
			),
		}),
		async execute(_id, params) {
			const roles = new Set(params.roles ?? ["user", "assistant"]);
			const ctxN = params.snippetContext ?? 120;
			const maxSessions = params.maxSessions ?? 20;
			const maxSnips = params.maxSnippetsPerSession ?? 3;
			let re: RegExp;
			try {
				re = params.regex
					? new RegExp(params.query, "gi")
					: new RegExp(params.query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
			} catch (err) {
				return {
					content: [{ type: "text", text: `Invalid regex: ${(err as Error).message}` }],
					details: { error: "bad_regex" },
					isError: true,
				};
			}

			const files = await listSessionFiles();
			interface Hit {
				meta: SessionMeta;
				snippets: string[];
				totalMatches: number;
			}
			const hits: Hit[] = [];

			for (const f of files) {
				const meta = await getSessionMeta(f);
				if (!meta) continue;
				if (params.cwdContains && !meta.cwd.toLowerCase().includes(params.cwdContains.toLowerCase())) continue;
				if (params.since && meta.updatedAt < params.since) continue;
				if (params.until && meta.updatedAt > params.until + "T23:59:59") continue;

				let entries: ParsedEntry[];
				try {
					entries = await readJsonl(f);
				} catch {
					continue;
				}

				const snippets: string[] = [];
				let totalMatches = 0;

				for (const e of entries) {
					if (e.type !== "message" || !e.message) continue;
					const role = e.message.role;
					if (!roles.has(role)) continue;
					let text = "";
					if (role === "bashExecution") text = `${e.message.command}\n${e.message.output || ""}`;
					else if (role === "toolResult") text = extractText(e.message.content);
					else text = extractText(e.message.content);
					if (!text) continue;

					re.lastIndex = 0;
					let m: RegExpExecArray | null;
					while ((m = re.exec(text)) !== null) {
						totalMatches++;
						if (snippets.length < maxSnips) {
							const start = Math.max(0, m.index - ctxN);
							const end = Math.min(text.length, m.index + m[0].length + ctxN);
							const snip = (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
							snippets.push(`[${role}] ${snip.replace(/\s+/g, " ")}`);
						}
						if (m.index === re.lastIndex) re.lastIndex++; // avoid zero-width loop
					}
				}

				if (totalMatches > 0) hits.push({ meta, snippets, totalMatches });
			}

			hits.sort((a, b) => b.totalMatches - a.totalMatches || b.meta.updatedAt.localeCompare(a.meta.updatedAt));
			const shown = hits.slice(0, maxSessions);

			const lines: string[] = [
				`Searched ${files.length} session(s). ${hits.length} matched. Showing top ${shown.length}.`,
				"",
			];
			for (const h of shown) {
				lines.push(`### ${h.meta.id.slice(0, 8)}  matches=${h.totalMatches}  updated=${h.meta.updatedAt}`);
				lines.push(`  cwd:  ${h.meta.cwd}`);
				lines.push(`  file: ${h.meta.file}`);
				if (h.meta.name) lines.push(`  name: ${h.meta.name}`);
				for (const s of h.snippets) lines.push(`  • ${s}`);
				lines.push("");
			}

			return {
				content: [{ type: "text", text: lines.join("\n") }],
				details: {
					filesScanned: files.length,
					sessionsMatched: hits.length,
					results: shown.map((h) => ({
						sessionId: h.meta.id,
						file: h.meta.file,
						cwd: h.meta.cwd,
						updatedAt: h.meta.updatedAt,
						totalMatches: h.totalMatches,
						snippets: h.snippets,
					})),
				},
			};
		},
	});
}
