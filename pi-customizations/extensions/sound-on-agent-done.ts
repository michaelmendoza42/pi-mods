import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

export default function (pi: ExtensionAPI) {
  // Play a random sound whenever the agent finishes a response
  // and is waiting for the user's next input.
  pi.on("agent_end", async (_event, _ctx) => {
    const soundsDir = join(homedir(), ".claude", "sounds");

    try {
      const files = readdirSync(soundsDir).filter((f) => f.endsWith(".mp3"));
      if (files.length === 0) return;

      const randomSound = files[Math.floor(Math.random() * files.length)];
      const soundPath = join(soundsDir, randomSound);

      // Detached, fire-and-forget so it doesn't block pi
      const child = spawn("afplay", [soundPath], {
        detached: true,
        stdio: "ignore",
      });
      child.unref();
    } catch {
      // Silently ignore if sounds dir is missing or playback fails
    }
  });
}
