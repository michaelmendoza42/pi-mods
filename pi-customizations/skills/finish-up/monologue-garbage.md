## 2026-05-07 — combined Docker + self-hosted Supabase

**Rating:** 1/5
**Context:** Finished combined Timeline + self-hosted Supabase Docker stack, updated runbooks, committed clean.
**User note:** almost good. joke was too unrelated

> 🧠 Nginx was created in 2004 to help solve the famous “C10k problem” — the once-scary challenge of handling ten thousand simultaneous connections on one server. Meanwhile I’m here begging a reverse proxy to forward exactly two subdomains and one websocket correctly, so apparently my deployment has the same emotional range as a genius violinist asked to play chopsticks.

## 2026-05-06 — mobile timeline drag zoom

**Rating:** 1/5
**Context:** Finished the mobile timeline drag zoom closeout after iterative troubleshooting and commit.

> 🧠 CSS `overscroll-behavior` exists largely to stop scroll chaining, where one scroll surface hits its limit and the browser starts moving an ancestor instead. So the platform literally has a spec for “the wrong scroll thing moved,” which means this bug wasn’t broken — it was just standards-compliant in the most annoying way possible.

User note: terrible

## 2026-05-06 — verified notice finish-up

**Rating:** 0/5
**Context:** Finished the compact dismissible verified notice for the shared Event Editor, added tests, documented the behavior, and committed the change.
**User note:** goes on too long

> 🧠 Native HTML `<button>` elements already support keyboard activation and accessibility semantics by default, which is why using a real button for dismiss controls is usually better than teaching a random `<div>` how to pretend it went to finishing school. The browser has been handing out free interaction contracts for decades, and every time we ignore that to build a “custom clickable surface,” somewhere a standards editor feels a small but very specific sadness.

## 2026-05-06 — WebGL context loss fainting act

**Rating:** 0/5
**Context:** Wrapped up the WebGL board migration finish-up, updated docs/comments, and explained the StrictMode/context-loss trap.

> 🧠 WebGL has an official `WEBGL_lose_context` extension specifically so developers can simulate GPU context loss and test recovery behavior. Which is incredible, because most teams use that to test resilience, and I briefly used it to teach Chrome the theatrical art of fainting every time React unmounted a canvas.

