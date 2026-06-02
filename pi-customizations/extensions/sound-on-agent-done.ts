import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const extensionDir = dirname(fileURLToPath(import.meta.url));
const soundsDir = join(extensionDir, "..", "sounds");
const DEV_URL_STATUS_KEY = "dev-url";
const WEB_MARKERS = new Set([
  "vite",
  "next",
  "astro",
  "nuxt",
  "nuxi",
  "react-scripts",
  "@sveltejs/kit",
  "gatsby",
  "@remix-run/dev",
  "@angular/cli",
  "parcel",
  "@parcel/core",
  "webpack-dev-server",
  "@storybook/react-vite",
  "@storybook/vue3-vite",
  "@storybook/html-vite",
  "@storybook/sveltekit",
  "@tanstack/start",
]);
const SCRIPT_PATTERNS = [
  /(^|[^a-z0-9_-])vite($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])next\s+dev($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])astro\s+dev($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])nuxt\s+dev($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])nuxi\s+dev($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])svelte-kit($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])remix\s+dev($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])react-scripts\s+start($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])ng\s+serve($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])gatsby\s+develop($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])webpack\s+serve($|[^a-z0-9_-])/i,
  /(^|[^a-z0-9_-])parcel($|[^a-z0-9_-])/i,
];
const CONFIG_MARKERS = [
  "vite.config.ts",
  "vite.config.js",
  "vite.config.mjs",
  "vite.config.cjs",
  "next.config.js",
  "next.config.mjs",
  "next.config.ts",
  "astro.config.mjs",
  "astro.config.ts",
  "nuxt.config.ts",
  "nuxt.config.js",
  "svelte.config.js",
  "svelte.config.ts",
  "remix.config.js",
  "remix.config.ts",
];

let cachedDevPortsScript: string | null | undefined;

function resolveRepoRoot(cwd: string): string {
  try {
    return execFileSync("git", ["-C", cwd, "rev-parse", "--show-toplevel"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return cwd;
  }
}

function looksLikeWebapp(repoRoot: string): boolean {
  const packageJsonPath = join(repoRoot, "package.json");
  if (!existsSync(packageJsonPath)) return false;

  try {
    const pkg = JSON.parse(readFileSync(packageJsonPath, "utf8")) as Record<string, unknown>;
    const scripts = pkg.scripts;
    if (scripts && typeof scripts === "object") {
      for (const value of Object.values(scripts as Record<string, unknown>)) {
        if (typeof value !== "string") continue;
        if (SCRIPT_PATTERNS.some((pattern) => pattern.test(value))) return true;
      }
    }

    for (const key of ["dependencies", "devDependencies", "peerDependencies"] as const) {
      const deps = pkg[key];
      if (!deps || typeof deps !== "object") continue;
      if (Object.keys(deps as Record<string, unknown>).some((name) => WEB_MARKERS.has(name))) {
        return true;
      }
    }
  } catch {
    return false;
  }

  return CONFIG_MARKERS.some((name) => existsSync(join(repoRoot, name)));
}

function resolveDevPortsScript(): string | null {
  if (cachedDevPortsScript !== undefined) return cachedDevPortsScript;

  const stablePath = join(homedir(), "Projects", "Code", "pi-mods", "bin", "dev-ports");
  if (existsSync(stablePath)) {
    cachedDevPortsScript = stablePath;
    return cachedDevPortsScript;
  }

  try {
    const searchRoot = join(homedir(), "Projects");
    const found = execFileSync(
      "find",
      [searchRoot, "-path", "*/pi-mods/bin/dev-ports", "-print", "-quit"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
    cachedDevPortsScript = found && existsSync(found) ? found : null;
    return cachedDevPortsScript;
  } catch {
    cachedDevPortsScript = null;
    return cachedDevPortsScript;
  }
}

function didWriteCode(messages: ReadonlyArray<{ role?: string; content?: unknown }>): boolean {
  return messages.some((message) => {
    if (message.role !== "assistant" || !Array.isArray(message.content)) return false;
    return message.content.some((item) => {
      if (!item || typeof item !== "object") return false;
      const part = item as { type?: unknown; name?: unknown };
      return part.type === "toolCall" && (part.name === "edit" || part.name === "write");
    });
  });
}

function getDevUrl(cwd: string): string | null {
  const repoRoot = resolveRepoRoot(cwd);
  if (!looksLikeWebapp(repoRoot)) return null;

  const devPortsScript = resolveDevPortsScript();
  if (!devPortsScript) return null;

  try {
    const port = execFileSync(devPortsScript, ["ensure", repoRoot], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return /^\d+$/.test(port) ? `http://127.0.0.1:${port}` : null;
  } catch {
    return null;
  }
}

export default function (pi: ExtensionAPI) {
  pi.on("session_start", async (_event, ctx) => {
    if (ctx.hasUI === false) return;
    ctx.ui.setStatus(DEV_URL_STATUS_KEY, undefined);
  });

  // Play a random sound whenever the interactive, user-facing agent finishes a
  // response and is waiting for the next prompt. If that turn edited code in a
  // local webapp repo, also surface the stable dev URL that should be running
  // on 127.0.0.1 while the server itself binds to 0.0.0.0.
  pi.on("agent_end", async (event, ctx) => {
    // Match the Superset hook behavior: subagents and other non-interactive
    // runs still emit agent_end, but they should not spam completion sounds.
    if (ctx.hasUI === false) return;

    if (didWriteCode(event.messages)) {
      const devUrl = getDevUrl(ctx.cwd);
      if (devUrl) {
        const summary = `Dev URL: ${devUrl} (bind 0.0.0.0)`;
        ctx.ui.setStatus(DEV_URL_STATUS_KEY, summary);
        ctx.ui.notify(summary, "info");
      }
    }

    try {
      const files = readdirSync(soundsDir).filter((f) => f.endsWith(".mp3"));
      if (files.length === 0) return;

      const randomSound = files[Math.floor(Math.random() * files.length)];
      const soundPath = join(soundsDir, randomSound);

      // Detached, fire-and-forget so it doesn't block pi.
      const child = spawn("afplay", [soundPath], {
        detached: true,
        stdio: "ignore",
      });
      child.unref();
    } catch {
      // Silently ignore if the sounds dir is missing or playback fails.
    }
  });
}
