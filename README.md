# ai-site-check

**Free launch check for sites built with Lovable, Bolt, v0, Replit, Framer AI, Webflow AI or Cursor. Finds the dead backend, the form that sends nothing and the leaked API key before your customers do.**

[![npm](https://img.shields.io/npm/v/ai-site-check)](https://www.npmjs.com/package/ai-site-check) [![license: MIT](https://img.shields.io/npm/l/ai-site-check)](LICENSE) [![GitHub stars](https://img.shields.io/github/stars/kenblack322/ai-site-check?style=flat)](https://github.com/kenblack322/ai-site-check/stargazers) [![Glama](https://glama.ai/mcp/servers/kenblack322/ai-site-check/badges/score.svg)](https://glama.ai/mcp/servers/kenblack322/ai-site-check) [![mcptry](https://mcptry.com/badge/dev.misharin/ai-site-check)](https://mcptry.com/servers/dev.misharin/ai-site-check)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-kenblack322-ai-site-check-5f3d69dd/badge.svg)](https://www.tensorblock.co/mcp/servers/github-kenblack322-ai-site-check-5f3d69dd)


![ai-site-check quick check on a test site with planted problems](docs/demo.gif)

CLI and MCP server. Full list of automated checks: https://misharin.dev/tools/checks

## Install

| Where | Command |
| --- | --- |
| CLI (npx) | `npx ai-site-check yoursite.com` |
| Claude Code plugin | `/plugin install site-check --marketplace kenblack322/ai-site-check` |
| Claude Code MCP (local) | `claude mcp add site-check -- npx -y ai-site-check mcp` |
| Remote MCP, no install | `https://misharin.dev/mcp` |
| Web, nothing to install | https://misharin.dev/tools/site-check |

## Install in your AI

The remote server `https://misharin.dev/mcp` is free, read-only, needs no API key and no sign-in (Streamable HTTP, 11 tools).

[![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=ai-site-check&config=eyJ1cmwiOiJodHRwczovL21pc2hhcmluLmRldi9tY3AifQ%3D%3D) [![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_Server-0098FF)](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522ai-site-check%2522%252C%2522type%2522%253A%2522http%2522%252C%2522url%2522%253A%2522https%253A%252F%252Fmisharin.dev%252Fmcp%2522%257D)

| Client | Command or setting |
| --- | --- |
| Claude (claude.ai, Desktop) | Settings, Connectors, Add custom connector, paste `https://misharin.dev/mcp`, sign-in: none |
| Claude Code | `claude mcp add --transport http ai-site-check https://misharin.dev/mcp` |
| VS Code | `code --add-mcp '{"name":"ai-site-check","type":"http","url":"https://misharin.dev/mcp"}'` |
| Cursor | `~/.cursor/mcp.json`: `{"mcpServers":{"ai-site-check":{"url":"https://misharin.dev/mcp"}}}` |
| Gemini CLI | `gemini mcp add --transport http --scope user ai-site-check https://misharin.dev/mcp`, or `gemini extensions install https://github.com/kenblack322/ai-site-check` |
| Codex CLI | `codex mcp add ai-site-check --url https://misharin.dev/mcp` |
| Cline | `{"mcpServers":{"ai-site-check":{"type":"streamableHttp","url":"https://misharin.dev/mcp"}}}` |
| Any client, local | `npx -y ai-site-check mcp` |

Steps for ChatGPT, Windsurf, Zed, Goose, LM Studio, Continue, JetBrains and more: https://misharin.dev/tools/install-mcp

## What it finds

What makes an AI-built site lose customers or look unfinished:

- **Backend offline**: the Supabase project behind the site is paused or deleted, so sign-ups and forms fail while the site still opens.
- **Forms that send nothing**: the form shows "Thanks, we'll be in touch" but the site has no code that sends data anywhere.
- **Exposed secret keys**: Stripe, OpenAI, Anthropic, Resend, Supabase service_role and more, shipped to the browser.
- **Builder leftovers**: default title, favicon, social image and X handle left by the builder, placeholder text, noindex, missing meta and sitemap.
- **Consent and analytics**: trackers without a cookie banner, tracking that fires before consent (tested in a real browser, Google Consent Mode aware), Google Analytics installed twice, GTM without a dataLayer.
- **Structured data**: invalid JSON-LD, missing fields Google requires per type, non ISO dates, FAQ schema that is not visible on the page.
- **Images**: heavy files, JPG/PNG that should be WebP, images far larger than shown, no srcset, no lazy loading, a lazy hero image.
- **Accessibility and markup**: keyboard traps and invisible focus (tested by pressing Tab), duplicate ids, render-blocking scripts, default Webflow form messages.
- **AI visibility**: AI search bots blocked in robots.txt, missing or broken llms.txt, hidden instructions aimed at AI assistants (prompt injection), articles without date or author, no sameAs profiles, blog without RSS, keyword stuffing.
- **Full scan only**: all pages in a real browser, mobile layout at 375px, broken links and buttons, accessibility (axe), speed.

Every issue comes with a prompt you can paste into your builder. Read-only: nothing is ever submitted to the site, robots.txt is respected.

## Use

```bash
npx ai-site-check yoursite.com            # full browser scan, HTML report saved locally
npx ai-site-check yoursite.com --quick    # quick check, no browser
npx ai-site-check yoursite.com --json
```

The full scan needs a headless browser once: `npx playwright install chromium-headless-shell`. Without it you get the quick check.

## Use with Claude

**Claude Code plugin** (MCP servers plus a skill that checks your site and fixes the issues in your code):

```
/plugin install site-check --marketplace kenblack322/ai-site-check
```

Then just ask: *"check mysite.com before launch"*, *"why do my Lovable form submissions not arrive?"*, *"audit the SEO and schema of this page and fix it"*.

**Claude Desktop extension**: download `ai-site-check-<version>.mcpb` from the [latest release](https://github.com/kenblack322/ai-site-check/releases/latest) and double-click it. No config files.

**Claude.ai and other MCP clients**: add the remote server `https://misharin.dev/mcp`.

## MCP

Remote, no install (Claude Code):

```bash
claude mcp add --transport http site-check https://misharin.dev/mcp
```

Local (Claude Code, Cursor, Claude Desktop):

```json
{ "mcpServers": { "site-check": { "command": "npx", "args": ["-y", "ai-site-check", "mcp"] } } }
```

Tools: `check_site` (quick) and `scan_site_full` (browser, local only).

## Online

- Web: https://misharin.dev/tools/site-check
- Plain text for AI assistants: https://misharin.dev/check/yoursite.com

## Privacy

Runs on your machine. The scan is passive: it loads public pages like a visitor, respects robots.txt and never submits forms.

If it saved you a bad launch, a star helps others find it.

MIT. Made by [Iurii Misharin](https://misharin.dev/).

## Development

```bash
npm install
npx playwright install chromium-headless-shell
npm test   # quick check + full scanner against local fixture sites
```

Active form tests run only against the local fixture (`fixture/server.mjs`); on real sites the scanner is passive and never submits forms.

## GitHub Action

Run the check in CI, get the score in the job summary and fail the build on high severity issues.

```yaml
- uses: kenblack322/ai-site-check@v1
  with:
    url: https://your-preview-or-prod-url.com
    # mode: quick            quick (default) or full (headless browser, slower)
    # fail-on: high          none | high | medium
    # comment: 'true'        sticky PR comment, needs permissions: pull-requests: write
```

Outputs: `score`, `issues-count`, `high-count`, `report-path` (full mode). To keep the HTML report from a full scan, add a follow-up step:

```yaml
- id: check
  uses: kenblack322/ai-site-check@v1
  with: { url: https://your-site.com, mode: full }
- uses: actions/upload-artifact@v4
  if: always() && steps.check.outputs.report-path != ''
  with: { name: site-check-report, path: '${{ steps.check.outputs.report-path }}' }
```

More in [examples/](examples/): check a Vercel or Netlify preview, weekly production check.
