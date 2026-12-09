# agent-browser Starter (TypeScript)

[agent-browser](https://github.com/vercel-labs/agent-browser) is a CLI from Vercel Labs built for AI agents: each command (`open`, `snapshot`, `click @e3`, `get title`) is one shell call, and a background daemon keeps the browser alive between calls. It normally launches Chrome for Testing, but `connect <url>` attaches it to any Chrome that speaks the Chrome DevTools Protocol. This recipe points it at a Steel session and drives it from a Node script.

```typescript
const session = await client.sessions.create();
const name = `steel-${session.id}`;
const cdpUrl = `${session.websocketUrl}&apiKey=${STEEL_API_KEY}`;

await ab(name, "connect", cdpUrl);
await ab(name, "open", TARGET_URL);
```

`ab` is a small wrapper around `execFile` that runs the local `agent-browser` binary with `--session <name>`. The named session matters. agent-browser's default session is shared by every caller on the machine and outlives your script, so the recipe scopes everything to `steel-<session id>`. Once `connect` succeeds, later commands in that session go to the Steel browser without repeating the URL.

## Run it

```bash
cd examples/agent-browser
cp .env.example .env          # set STEEL_API_KEY
npm install
npm start
```

Get a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys). No local Chrome download is needed; the browser lives in Steel. Open the printed session URL to watch the page load.

Your output varies. Structure looks like this:

```text
Session: https://app.steel.dev/sessions/4d12cf61-0d00-80d4-8999-28622fd1f929
agent-browser attached to Steel
Title: Hacker News

Interactive snapshot (first 30 lines):
- link "Hacker News" [ref=e163]
- link "new" [ref=e164]
- link "past" [ref=e165]
...
- cell "Anneal – Formal verification for Rust programs in Lean 4 (github.com/google)" [ref=e12]
  - link "Anneal – Formal verification for Rust programs in Lean 4" [ref=e172]
  - link "github.com/google" [ref=e173]
- cell "250 points by droidjj 4 hours ago | 84 comments" [ref=e14]
...

Top stories:
1. Anneal – Formal verification for Rust programs in Lean 4
2. Nano Banana 3
3. The Intel 8087 chip: logarithm algorithms
4. Kodak Revives Microfilm for Long-Term Records Preservation
5. Un cri de Cœur chiffré: restricting LLM usage for cryptography research is bad
Session released
```

The run takes ~10 seconds. The `finally` block runs `agent-browser close` for the named session, then `client.sessions.release()`. Release is the call that stops Steel billing; skip it and the browser idles until the 5-minute default timeout.

## Hand it to an agent

The script plays the role an agent would. To give a coding agent (Claude Code, Codex, Cursor) the Steel browser instead, run the `connect` step yourself and tell the agent which session name to use:

```bash
npx agent-browser --session steel connect "wss://connect.steel.dev?sessionId=…&apiKey=…"
```

The agent then calls `agent-browser --session steel snapshot -i`, reads the `@e` refs, and clicks or fills by ref. `npx agent-browser skills get core` prints the usage guide agents are meant to read.

## Make it yours

- **Change the page.** Set `TARGET_URL` in `.env`, then replace the `eval` script in `main`.
- **Act on refs.** After `snapshot -i`, call `ab(name, "click", "@e2")` or `ab(name, "fill", "@e5", "text")`.
- **Harden the session.** Pass `useProxy`, `solveCaptcha`, or `sessionTimeout` to `sessions.create()` for sites with bot checks.

## Related

[agent-browser CDP mode](https://agent-browser.dev/cdp-mode) · [Playwright version](../playwright-ts) · [Hermes Agent](../hermes-agent), which drives agent-browser for you
