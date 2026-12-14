[![Documentation](https://img.shields.io/badge/doc-reference-blue)](https://docs.steel.dev)
[![Discord](https://img.shields.io/badge/Discord-5865F2?logo=discord&logoColor=fff)](https://discord.gg/steel-dev)
[![X](https://img.shields.io/twitter/follow/steel_dev.svg?style=social&label=Follow)](https://x.com/intent/follow?screen_name=steeldotdev)

# Steel Cookbook

A collection of production-ready examples demonstrating how to build powerful browser automations with Steel. From basic Playwright scripts to advanced AI agent workflows, these examples show you how to leverage Steel's cloud browser infrastructure for reliable, scalable web automation.

* **Basics:** Essential examples covering browser automation fundamentals with popular frameworks like Playwright, Puppeteer, and Selenium.

* **AI Agents:** AI-powered browser automation using computer use models (Claude, OpenAI, Gemini) and specialized agent frameworks (Browser-use, Stagehand, CrewAI).

* **Advanced Features:** Steel platform capabilities including persistent profiles, credential management, browser extensions, and session reuse.

## Example catalogs

Browse examples by your preferred language:

[![TypeScript](https://skillicons.dev/icons?i=ts)](#typescript)
[![Python](https://skillicons.dev/icons?i=python&theme=light)](#python)

Or explore the complete catalog below:

---

### Basics

Foundation examples for browser automation with Steel. Start here if you're new to Steel or want to integrate it with your preferred automation framework.

| Example Name | Languages |
|--------------|-----------|
| <a id="playwright">Playwright Integration</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/playwright-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/playwright-py) [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/playwright-go) |
| <a id="puppeteer">Puppeteer Integration</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/puppeteer-ts) |
| <a id="selenium">Selenium Integration</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/selenium) |
| <a id="chromedp">chromedp (Go)</a> | [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/chromedp) |
| <a id="rod">Rod (Go)</a> | [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/rod) |
| <a id="chromiumoxide">chromiumoxide (Rust)</a> | [<img src="https://skillicons.dev/icons?i=rust" width="24" height="24">](examples/chromiumoxide) |
| <a id="headless-chrome">headless_chrome (Rust)</a> | [<img src="https://skillicons.dev/icons?i=rust" width="24" height="24">](examples/headless-chrome) |
| <a id="temporal-browser-workflow">Temporal Browser Workflow</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/temporal-browser-workflow-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/temporal-browser-workflow-py) [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/temporal-browser-workflow-go) [<img src="https://skillicons.dev/icons?i=rust" width="24" height="24">](examples/temporal-browser-workflow-rs) |

### Steel APIs

Use Steel's direct APIs to scrape pages, drive a browser with commands, and inspect sessions without a browser library.

| Example Name | Languages |
|--------------|-----------|
| <a id="scrape">Scrape, Screenshot, and PDF</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/scrape-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/scrape-py) [<img src="https://skillicons.dev/icons?i=rust" width="24" height="24">](examples/scrape-rs) [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/scrape-go) |
| <a id="browser-commands">Browser Commands</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/browser-commands-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/browser-commands-py) |
| <a id="agent-traces">Agent Traces</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/agent-traces-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/agent-traces-py) |
| <a id="session-cost">Per-customer Session Cost</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/session-cost-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/session-cost-py) |
| <a id="session-observability">Session Logs and Recordings</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/session-observability-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/session-observability-py) |
| <a id="captcha-image">Image CAPTCHA Solving</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/captcha-image-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/captcha-image-py) |

### AI Agents

AI-powered browser automation that can understand, reason about, and interact with web pages autonomously.

#### Computer Use Models

Vision-based AI models that can control browsers by analyzing screenshots and executing actions.

| Example Name | Languages |
|--------------|-----------|
| <a id="claude-computer-use">Claude Computer Use</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/claude-computer-use-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/claude-computer-use-py) [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/claude-computer-use-go) [<img src="https://skillicons.dev/icons?i=rust" width="24" height="24">](examples/claude-computer-use-rs) |
| <a id="claude-browser-use">Claude Browser Use</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/claude-browser-use-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/claude-browser-use-py) |
| <a id="claude-mobile">Claude Computer Use (Mobile)</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/claude-computer-use-mobile) |
| <a id="openai-computer-use">OpenAI Computer Use</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/openai-computer-use-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/openai-computer-use-py) [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/openai-computer-use-go) [<img src="https://skillicons.dev/icons?i=rust" width="24" height="24">](examples/openai-computer-use-rs) |
| <a id="gemini-computer-use">Gemini Computer Use</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/gemini-computer-use-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/gemini-computer-use-py) |

#### Agent Frameworks

Specialized frameworks that provide high-level abstractions for building AI-powered browser automation workflows.

| Example Name | Languages |
|--------------|-----------|
| <a id="browser-use">Browser-use</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/browser-use) |
| <a id="stagehand">Stagehand</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/stagehand-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/stagehand-py) |
| <a id="browser-use-captcha">Browser-use + CAPTCHA (Auto)</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/browser-use-captcha-auto) |
| <a id="browser-use-captcha-manual">Browser-use + reCAPTCHA v2 (Manual)</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/browser-use-captcha-manual) |
| <a id="agentkit">Inngest AgentKit</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/agentkit) |
| <a id="magnitude">Magnitude AI Testing</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/magnitude) |
| <a id="mastra">Mastra</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/mastra) |
| <a id="agno">Agno</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/agno) |
| <a id="crewai">CrewAI</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/crewai) |
| <a id="notte">Notte</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/notte) |
| <a id="vercel-ai-sdk">Vercel AI SDK v7</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/vercel-ai-sdk-ts) |
| <a id="vercel-ai-sdk-nextjs">Vercel AI SDK v7 (Next.js)</a> | [<img src="https://skillicons.dev/icons?i=nextjs" width="24" height="24">](examples/vercel-ai-sdk-nextjs) |
| <a id="stripe-projects-web-agent">Stripe Projects Web Agent</a> | [<img src="https://skillicons.dev/icons?i=nextjs" width="24" height="24">](examples/stripe-projects-web-agent) |
| <a id="openai-agents">OpenAI Agents SDK</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/openai-agents-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/openai-agents-py) |
| <a id="langgraph">LangGraph</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/langgraph) |
| <a id="pydantic-ai">Pydantic AI</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/pydantic-ai) |
| <a id="microsoft-agent-framework">Microsoft Agent Framework</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/microsoft-agent-framework) |
| <a id="claude-agent-sdk">Claude Agent SDK</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/claude-agent-sdk-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/claude-agent-sdk-py) |
| <a id="deep-research">Deep Research (Claude Agent SDK subagents)</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/deep-research-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/deep-research-py) |
| <a id="genkit">Genkit (Go)</a> | [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/genkit) |
| <a id="eino">Eino (Go)</a> | [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/eino) |
| <a id="rig">rig (Rust)</a> | [<img src="https://skillicons.dev/icons?i=rust" width="24" height="24">](examples/rig) |
| <a id="swiftide">Swiftide (Rust)</a> | [<img src="https://skillicons.dev/icons?i=rust" width="24" height="24">](examples/swiftide) |
| <a id="langchaingo">LangChainGo (Go)</a> | [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/langchaingo) |
| <a id="google-adk">Google ADK</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/google-adk-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/google-adk-py) [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/google-adk-go) |
| <a id="restate-agent">Restate Durable Agent</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/restate-agent-ts) [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/restate-agent-py) [<img src="https://skillicons.dev/icons?i=go" width="24" height="24">](examples/restate-agent-go) [<img src="https://skillicons.dev/icons?i=rust" width="24" height="24">](examples/restate-agent-rs) |
| <a id="agent-browser">agent-browser CLI</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/agent-browser) |
| <a id="openclaw">OpenClaw</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/openclaw) |
| <a id="skyvern">Skyvern</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/skyvern) |
| <a id="hermes-agent">Hermes Agent</a> | [<img src="https://skillicons.dev/icons?i=python&theme=light" width="24" height="24">](examples/hermes-agent) |

### Advanced Features

Steel platform features that enhance your browser automation workflows with persistent state, credential management, and more.

| Feature | Example |
|---------|---------|
| <a id="auth-context">Auth Context Reuse</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/auth-context-ts) Reuse authentication state (cookies, local storage) across sessions |
| <a id="profiles">Persistent Profiles</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/profiles-ts) Maintain browser state across sessions with persistent profiles |
| <a id="credentials">Credential Management</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/credentials-ts) Securely store and automatically inject credentials |
| <a id="extensions">Browser Extensions</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/extensions-ts) Load and use browser extensions in cloud browsers |
| <a id="files">File Handling</a> | [<img src="https://skillicons.dev/icons?i=ts" width="24" height="24">](examples/files-ts) Upload and download files in cloud browser sessions |

---

## Language-Specific Catalogs

### TypeScript

**Basics**
- [Playwright](examples/playwright-ts) - Playwright with TypeScript and session management
- [Puppeteer](examples/puppeteer-ts) - Puppeteer with CDP connection and cloud browser automation
- [Temporal Browser Workflow](examples/temporal-browser-workflow-ts) - Durable batch capture with Temporal activities and Steel scraping

**AI Computer Use**
- [Claude Computer Use](examples/claude-computer-use-ts) - Autonomous web interactions with Claude
- [Claude Browser Use](examples/claude-browser-use-ts) - Claude's browser toolset on a Steel session
- [Claude Computer Use (Mobile)](examples/claude-computer-use-mobile) - Claude for mobile viewports
- [OpenAI Computer Use](examples/openai-computer-use-ts) - OpenAI vision-based browser control
- [Gemini Computer Use](examples/gemini-computer-use-ts) - Google Gemini computer use model

**Agent Frameworks**
- [Stagehand](examples/stagehand-ts) - AI-powered browser automation with natural language
- [Inngest AgentKit](examples/agentkit) - Multi-agent networks and web scraping
- [Magnitude](examples/magnitude) - AI-powered testing framework
- [Mastra](examples/mastra) - Typed agents with the Mastra Model Router and Studio playground
- [Vercel AI SDK v7](examples/vercel-ai-sdk-ts) - ToolLoopAgent with typed tools and structured output
- [Vercel AI SDK v7 (Next.js)](examples/vercel-ai-sdk-nextjs) - Next.js chat app with streamText, useChat, and an embedded Live View
- [Stripe Projects Web Agent](examples/stripe-projects-web-agent) - Stripe Projects provisions Steel, OpenRouter, and Vercel for a bounded Next.js browser agent with embedded Live View
- [OpenAI Agents SDK](examples/openai-agents-ts) - Agent with tool() + Zod outputType for structured final answers
- [Claude Agent SDK](examples/claude-agent-sdk-ts) - Anthropic's first-party agent loop with Steel exposed as in-process MCP tools
- [Deep Research](examples/deep-research-ts) - Lead orchestrator dispatches parallel researcher subagents on Claude Agent SDK, each driving its own Steel session
- [Restate Durable Agent](examples/restate-agent-ts) - Durable browser research session with Restate state and Steel scraping
- [agent-browser](examples/agent-browser) - Attach the agent-browser CLI to a Steel session over CDP
- [OpenClaw](examples/openclaw) - OpenClaw agent with a remote browser profile pointed at Steel

**Advanced Features**
- [Auth Context](examples/auth-context-ts) - Reuse authentication across sessions
- [Profiles](examples/profiles-ts) - Persistent browser profiles
- [Credentials](examples/credentials-ts) - Credential management and injection
- [Credential Vaults](examples/credential-vaults-ts) - Group logins in a Vault and bind it to a session
- [Multi-user credentials](examples/credential-multi-user-ts) - Select a Vault per user
- [Credentials with profiles](examples/credential-profiles-ts) - Resume per-user logins and fill again when needed
- [Secret Connections](examples/secret-connections-ts) - Connect 1Password or HashiCorp Vault and test the connection
- [Extensions](examples/extensions-ts) - Browser extension support
- [Files API](examples/files-ts) - File upload and download handling
- [Browser Commands](examples/browser-commands-ts) - Snapshot, click, and fill with sessions.commands(), no Playwright
- [Agent Traces](examples/agent-traces-ts) - Read the semantic trace of clicks, typing, and navigations
- [Per-customer Session Cost](examples/session-cost-ts) - Tag sessions per customer and total their cost
- [Session Logs and Recordings](examples/session-observability-ts) - Pull browser logs and the session recording after a run
- [Image CAPTCHA Solving](examples/captcha-image-ts) - Solve an image CAPTCHA by XPath with captchas.solveImage()

### Python

**Basics**
- [Playwright](examples/playwright-py) - Playwright with Python
- [Selenium](examples/selenium) - Selenium WebDriver integration
- [Temporal Browser Workflow](examples/temporal-browser-workflow-py) - Durable batch capture with Temporal activities and Steel scraping

**AI Computer Use**
- [Claude Computer Use](examples/claude-computer-use-py) - Autonomous browser control with Claude
- [Claude Browser Use](examples/claude-browser-use-py) - Claude's browser toolset on a Steel session
- [OpenAI Computer Use](examples/openai-computer-use-py) - OpenAI computer use agent
- [Gemini Computer Use](examples/gemini-computer-use-py) - Google Gemini integration

**Steel APIs**
- [Browser Commands](examples/browser-commands-py) - Snapshot, click, and fill with sessions.commands(), no Playwright
- [Agent Traces](examples/agent-traces-py) - Read the semantic trace of clicks, typing, and navigations
- [Per-customer Session Cost](examples/session-cost-py) - Tag sessions per customer and total their cost
- [Session Logs and Recordings](examples/session-observability-py) - Pull browser logs and the session recording after a run
- [Image CAPTCHA Solving](examples/captcha-image-py) - Solve an image CAPTCHA by XPath with captchas.solveImage()

**Agent Frameworks**
- [Stagehand](examples/stagehand-py) - Stagehand with Python
- [Browser-use](examples/browser-use) - Browser-use agent framework
- [Browser-use + CAPTCHA (Auto)](examples/browser-use-captcha-auto) - Browser-use with automatic CAPTCHA solving
- [Browser-use + reCAPTCHA v2 (Manual)](examples/browser-use-captcha-manual) - Manual reCAPTCHA v2 workflow
- [Agno](examples/agno) - Agno toolkit-based automation
- [CrewAI](examples/crewai) - Multi-agent collaboration framework
- [Notte](examples/notte) - Step-by-step act and scrape calls with Notte sessions
- [OpenAI Agents SDK](examples/openai-agents-py) - Agent with @function_tool + Pydantic output_type
- [LangGraph](examples/langgraph) - Explicit state-machine agent loop with structured-output formatter
- [Pydantic AI](examples/pydantic-ai) - Provider-agnostic typed agent with deps_type and output_type
- [Microsoft Agent Framework](examples/microsoft-agent-framework) - 1.0 successor to AutoGen and Semantic Kernel, plain-function `@tool` decorator
- [Claude Agent SDK](examples/claude-agent-sdk-py) - Anthropic's first-party agent loop with Steel exposed as in-process MCP tools
- [Deep Research](examples/deep-research-py) - Lead orchestrator dispatches parallel researcher subagents on Claude Agent SDK, each driving its own Steel session
- [Restate Durable Agent](examples/restate-agent-py) - Durable browser research session with Restate state and Steel scraping
- [Skyvern](examples/skyvern) - Embedded Skyvern task with JSON-schema output on a Steel browser
- [Hermes Agent](examples/hermes-agent) - Hermes browser toolset pointed at Steel with BROWSER_CDP_URL

---

## Running the Examples

Each example contains a comprehensive README with setup instructions. Here's the general workflow:

The [Stripe Projects Web Agent](examples/stripe-projects-web-agent) uses the environment contract generated by `stripe projects build`. Its README documents that single setup path instead of manual provider keys.

### 1. Clone and Navigate

```bash
git clone https://github.com/steel-dev/steel-cookbook.git
cd steel-cookbook/examples/<example-name>
```

### 2. Install Dependencies

**TypeScript:**
```bash
npm install
# or
yarn install
# or
pnpm install
```

**Python:** ([install `uv`](https://docs.astral.sh/uv/getting-started/installation/) first)
```bash
uv sync
```

### 3. Configure Environment

Copy the `.env.example` to `.env` and add your Steel API key:

```bash
cp .env.example .env
```

Get your API key from the [Steel Dashboard](https://app.steel.dev).

### 4. Run the Example

**TypeScript:**
```bash
npm start
# or
npx tsx index.ts
```

**Python:**
```bash
uv run main.py
```

Refer to each example's README for specific requirements and advanced configuration options.

---

## Getting Steel API Access

All examples require a Steel API key. Steel provides cloud browser infrastructure with:

- **Managed browser sessions** - No infrastructure setup or maintenance
- **Built-in CAPTCHA solving** - Automatic CAPTCHA resolution
- **Proxy support** - Residential and datacenter proxy integration
- **Session persistence** - Maintain state across multiple sessions
- **Extension support** - Load browser extensions in cloud browsers

[Sign up for Steel](https://app.steel.dev) to get your API key and start building.

---

## Joining the Community

Stay connected with the Steel community:

- **[Discord](https://discord.gg/steel-dev)** - Get help, share feedback, and connect with other developers
- **[Documentation](https://docs.steel.dev)** - Comprehensive guides and API reference
- **[X/Twitter](https://x.com/steeldotdev)** - Stay updated with the latest news and features

This is the perfect place to ask questions, share your automations, and learn from the community!

---

## Contributing

We welcome contributions! See the [Contributing Guide](CONTRIBUTING.md) for:

- Adding new examples
- Improving existing examples
- Reporting issues
- Suggesting new integrations

---

## Support

- **[Documentation](https://docs.steel.dev)** - Complete guides and tutorials
- **[API Reference](https://docs.steel.dev/api-reference)** - Detailed API documentation
- **[Discord Community](https://discord.gg/steel-dev)** - Live help and discussion
