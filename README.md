# MCPEmails plugins for AI assistants

English | [中文](README.zh-CN.md)

Install [MCPEmails](https://mcpemails.com) for Kimi, WorkBuddy and CodeBuddy, DeepSeek Harness and Qwen Code.

MCPEmails connects your own mailboxes to AI assistants: Outlook and Microsoft 365, Gmail, iCloud, Yahoo, Fastmail, Zoho, QQ Mail, 163 and any IMAP mailbox. The assistant can search, read, draft and send. Several mailboxes can be connected at once, you choose which ones an assistant may use, and you can require your own approval before anything is sent.

Every package here only points at one address, `https://mcpemails.com/api/mcp`. You sign in with OAuth in the browser. There are no API keys, no dependencies and no install scripts in this repository.

**Before you start:** create an account at [mcpemails.com](https://mcpemails.com) and connect a mailbox. One mailbox is free. Do this first, because some apps close their sign-in window after a couple of minutes.

| App | Install |
|---|---|
| [Kimi Code](#kimi) | `/plugins install https://github.com/Albretsen/mcpemails-agent-plugins` |
| [Kimi on the web, Kimi Work](#kimi) | Paste a prompt into Plugin Builder |
| [CodeBuddy Code](#workbuddy-and-codebuddy) | `/plugin marketplace add Albretsen/mcpemails-agent-plugins` |
| [DeepSeek Harness](#deepseek-harness) | `dsh plugin --profile desktop add dsh-mcpemails` |
| [Qwen Code](#qwen-code) | `qwen extensions install Albretsen/mcpemails-agent-plugins` |

## Kimi

**Kimi Code**

```text
/plugins install https://github.com/Albretsen/mcpemails-agent-plugins
/reload
/mcp-config login plugin-mcpemails:mcpemails
```

Approve the access in the browser, then check the connection with `/mcp`.

**Kimi on the web and Kimi Work**

1. Open Plugins and choose **Custom plugin**. A chat with Plugin Builder opens.
2. In the model menu at the bottom right of the message box, pick **K3.2 Flash**. Instant writes the plugin but cannot publish it. Then send this:

   ```text
   Help me create a plugin. The requirement or source is: https://github.com/Albretsen/mcpemails-agent-plugins (use the kimi.plugin.json at the root of the repository and the files it points to). Add it to my personal plugins.
   ```

3. Press **Install** on the card at the end of Kimi's answer. The plugin is also listed in the last tab under Plugins: **Created by me** on the web, **Personal** in Kimi Work.
4. The MCPEmails approval page may open by itself. If it does not, press **Connect**. All your connected inboxes are selected by default: choose the ones Kimi may use, then approve within two minutes.

Full guide: [mcpemails.com/docs/kimi](https://mcpemails.com/docs/kimi)

Files: [`kimi.plugin.json`](kimi.plugin.json), [`kimi/`](kimi).

## WorkBuddy and CodeBuddy

In CodeBuddy Code:

```text
/plugin marketplace add Albretsen/mcpemails-agent-plugins
/plugin install mcpemails@mcpemails
/reload-plugins
```

Then run `/mcp`, choose the MCPEmails server and finish the sign-in in the browser.

In the WorkBuddy app, start a new task and send this:

```text
Add a remote MCP connector for me. Name: mcpemails. URL: https://mcpemails.com/api/mcp. Type: streamableHttp, OAuth sign-in, no API key. Keep my other connectors. Tell me when it is connected.
```

Press **Connect** when WorkBuddy asks for sign-in, then start a new chat. If the connector was not added, paste this as a custom connector:

```json
{"mcpServers":{"mcpemails":{"type":"streamableHttp","url":"https://mcpemails.com/api/mcp"}}}
```

Full guide: [mcpemails.com/docs/workbuddy](https://mcpemails.com/docs/workbuddy)

File: [`.codebuddy-plugin/marketplace.json`](.codebuddy-plugin/marketplace.json).

## DeepSeek Harness

Needs DeepSeek Harness 0.2.3-alpha.1 or later.

In the app: open **Plugins**, press **Add plugin**, enter `dsh-mcpemails` and install it. Turn it on, then press **Connect MCPEmails** on its page and approve the access in the browser on the same computer.

From a terminal, with the app closed:

```sh
dsh plugin --profile desktop add dsh-mcpemails
```

Use `--profile web` for the local web version. If you added an MCP server named `mcpemails` by hand earlier, remove it first: two servers cannot share the name.

This is for DeepSeek Harness. The DeepSeek chat website and phone app do not take plugins.

Full guide: [mcpemails.com/docs/deepseek](https://mcpemails.com/docs/deepseek)

Files: [`package.json`](package.json), [`index.js`](index.js), [`cordis.patch.yml`](cordis.patch.yml).

## Qwen Code

```sh
qwen extensions install Albretsen/mcpemails-agent-plugins
```

Start `qwen`, run `/mcp`, choose `mcpemails`, then **Authenticate**, and approve the access in the browser.

**QwenWork** has no plugin files of its own. Open Extensions, then Connectors, choose **+ Add**, then **Paste JSON configuration**, paste this and import it, then start a new conversation:

```json
{"mcpServers":{"mcpemails":{"type":"streamable-http","url":"https://mcpemails.com/api/mcp"}}}
```

Full guide: [mcpemails.com/docs/qwen-code](https://mcpemails.com/docs/qwen-code)

Files: [`qwen-extension.json`](qwen-extension.json), [`skills/`](skills).

## Privacy and access

- Email is fetched live from your provider on each request and no copy is kept. A message scheduled for later, or held for approval, is stored encrypted until it is sent. The text an assistant reads goes to the company that runs that assistant.
- You can revoke an assistant's access at any time in the MCPEmails dashboard.
- [Privacy policy](https://mcpemails.com/privacy) and [terms](https://mcpemails.com/terms)

## About

Made by Albretsen AS, the company behind MCPEmails. The MCPEmails source code is at [Albretsen/MCPEmails](https://github.com/Albretsen/MCPEmails). This repository is not affiliated with Moonshot AI, Tencent, DeepSeek or Alibaba.

Questions: [support@mcpemails.com](mailto:support@mcpemails.com). Licence: [MIT](LICENSE).

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.
