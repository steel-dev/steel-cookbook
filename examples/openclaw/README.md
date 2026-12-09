# OpenClaw Starter (TypeScript)

[OpenClaw](https://github.com/openclaw/openclaw) is a self-hosted agent gateway whose browser tool can target named profiles. A profile with a `cdpUrl` attaches to a remote Chrome over the Chrome DevTools Protocol instead of launching one. This recipe creates a Steel session, writes a throwaway OpenClaw config whose default browser profile points at it, and runs one agent turn with `openclaw agent --local`.

```typescript
writeFileSync(configPath, JSON.stringify({
  agents: { defaults: { model: { primary: "anthropic/claude-sonnet-5-5" } } },
  browser: {
    enabled: true,
    defaultProfile: "steel",
    profiles: {
      steel: { cdpUrl: `${session.websocketUrl}&apiKey=${STEEL_API_KEY}` },
    },
  },
}));
```

`runOpenClaw` spawns the CLI with `OPENCLAW_STATE_DIR` and `OPENCLAW_CONFIG_PATH` pointing at a temp directory. That keeps the run from touching `~/.openclaw`, and `--local` runs the agent embedded in the CLI so no gateway process is needed. The temp directory and the Steel session are both cleaned up in `finally`.

## Run it

OpenClaw needs Node 24.16+ (or 26.1+).

```bash
cd examples/openclaw
cp .env.example .env          # set STEEL_API_KEY and ANTHROPIC_API_KEY
npm install
npm start
```

Keys from [app.steel.dev](https://app.steel.dev/settings/api-keys) and [console.anthropic.com](https://console.anthropic.com/). Open the printed session URL to watch the agent browse.

Your output varies. Structure looks like this:

```text
Session: https://app.steel.dev/sessions/ab12cd34…
Here are the top 3 stories on Hacker News right now:
1. … (412 points)
2. …
3. …
Session released
```

OpenClaw also prints its own log lines (model requests, agent database receipts) to stderr. A short task like this takes ~30-60 seconds.

## Using your existing OpenClaw setup

If you already run an OpenClaw gateway, add a profile to your own config instead of using a temp one:

```json5
{
  browser: {
    profiles: {
      steel: { cdpUrl: "wss://connect.steel.dev?sessionId=…&apiKey=…" },
    },
  },
}
```

Each Steel session has its own URL, so this suits long sessions (raise `sessionTimeout` when you create it). For one-off tasks, the per-run config in `index.ts` avoids stale URLs.

## Make it yours

- **Change the task.** Set `TASK` in `.env`.
- **Switch models.** Change `agents.defaults.model.primary`, for example to `anthropic/claude-opus-5-5`.
- **Get JSON back.** Add `--json` to the `spawn` args and parse stdout instead of inheriting it.

## Related

[OpenClaw remote browsers](https://docs.openclaw.ai/tools/browser/remote) · [Playwright version](../playwright-ts) · [Hermes Agent](../hermes-agent)
