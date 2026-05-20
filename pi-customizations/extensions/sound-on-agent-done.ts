import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const extensionDir = dirname(fileURLToPath(import.meta.url));
const soundsDir = join(extensionDir, "..", "sounds");

export default function (pi: ExtensionAPI) {
  // Play a random sound whenever the interactive, user-facing agent finishes a
  // response and is waiting for the next prompt.
  pi.on("agent_end", async (_event, ctx) => {
    // Match the Superset hook behavior: subagents and other non-interactive
    // runs still emit agent_end, but they should not spam completion sounds.
    if (ctx.hasUI === false) return;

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
