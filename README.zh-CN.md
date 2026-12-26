# MCPEmails AI 助手插件

[English](README.md) | 简体中文

把邮件 MCP 服务器 [MCPEmails](https://mcpemails.com/zh) 安装到 Kimi、WorkBuddy、CodeBuddy、DeepSeek Harness 和 Qwen Code。

MCPEmails 把你自己的邮箱连接到 AI 助手：支持 QQ邮箱、网易163邮箱、Outlook 和 Microsoft 365、Gmail、iCloud、Yahoo、Fastmail、Zoho，以及其他支持 IMAP 的邮箱。助手可以搜索、读取、起草和发送邮件。可以同时连接多个邮箱，选定助手可以使用哪些邮箱，也可以要求每封邮件发出前先由你批准。

这里的每个安装包都只指向一个地址：`https://mcpemails.com/api/mcp`。登录用 OAuth，在浏览器中完成并批准。仓库里没有 API 密钥，没有依赖，也没有安装脚本。

**开始之前：** 在 [mcpemails.com](https://mcpemails.com/zh) 注册账户并连接邮箱。连接 1 个邮箱免费。QQ邮箱和网易163邮箱需要先在邮箱设置中开启 IMAP/SMTP 服务并生成授权码。有些应用的登录窗口有时间限制，建议先完成这一步。

| 应用 | 安装方式 |
|---|---|
| [Kimi Code](#kimi) | `/plugins install https://github.com/Albretsen/mcpemails-agent-plugins` |
| [Kimi 网页版、Kimi Work](#kimi) | 把一段提示词发给插件构建器 |
| [CodeBuddy Code](#workbuddy-和-codebuddy) | `/plugin marketplace add Albretsen/mcpemails-agent-plugins` |
| [DeepSeek Harness](#deepseek-harness) | `dsh plugin --profile desktop add dsh-mcpemails` |
| [Qwen Code](#qwen-code) | `qwen extensions install Albretsen/mcpemails-agent-plugins` |

## Kimi

**Kimi Code**

```text
/plugins install https://github.com/Albretsen/mcpemails-agent-plugins
/reload
/mcp-config login plugin-mcpemails:mcpemails
```

在浏览器中批准，然后用 `/mcp` 查看连接状态。

**Kimi 网页版和 Kimi Work**

1. 打开“插件”，选择“自定义插件”，会打开一个使用插件构建器的对话。
2. 在输入框右下角的模型菜单里选 K3.2 Flash（选 Instant 的话，Kimi 能写出插件却发布不了），然后发送以下内容：

   ```text
   请帮我创建插件，需求或来源是：https://github.com/Albretsen/mcpemails-agent-plugins（请使用仓库根目录的 kimi.plugin.json 和它引用的文件）。请登记到我的个人插件。
   ```

3. 点击 Kimi 回复末尾卡片上的“安装”。这个插件也列在“插件”的最后一个页签里：网页版是“自定义”，Kimi Work 是“个人”。
4. MCPEmails 的授权页面可能会自己打开，没有打开时点击“连接”。页面默认选中所有已连接的邮箱：选好 Kimi 可以使用的邮箱，在 2 分钟内批准。

完整教程：[mcpemails.com/zh/docs/kimi](https://mcpemails.com/zh/docs/kimi)

文件：[`kimi.plugin.json`](kimi.plugin.json)、[`kimi/`](kimi)。

## WorkBuddy 和 CodeBuddy

在 CodeBuddy Code 中：

```text
/plugin marketplace add Albretsen/mcpemails-agent-plugins
/plugin install mcpemails@mcpemails
/reload-plugins
```

然后运行 `/mcp`，选择 MCPEmails 服务器，在浏览器中登录并批准。

在 WorkBuddy 应用中，新建一个任务，发送以下内容：

```text
请帮我添加一个远程 MCP 连接器。名称：mcpemails。地址：https://mcpemails.com/api/mcp。类型：streamableHttp，用 OAuth 登录授权，不需要 API Key。请保留我已有的其他连接器配置，不要覆盖。完成后告诉我是否连接成功。
```

连接器显示“需要认证”时，点击“连接”，完成后新建一个对话。如果没有添加成功，请在“自定义连接器”中粘贴：

```json
{"mcpServers":{"mcpemails":{"type":"streamableHttp","url":"https://mcpemails.com/api/mcp"}}}
```

完整教程：[mcpemails.com/zh/docs/workbuddy](https://mcpemails.com/zh/docs/workbuddy)

文件：[`.codebuddy-plugin/marketplace.json`](.codebuddy-plugin/marketplace.json)。

## DeepSeek Harness

需要 DeepSeek Harness 0.2.3-alpha.1 或更高版本。

在应用中：打开“插件”，点击“添加插件”，输入 `dsh-mcpemails` 并安装。开启插件后，在插件页面点击“连接 MCPEmails”，然后在同一台电脑的浏览器中批准。

也可以先关闭应用，再在终端中运行：

```sh
dsh plugin --profile desktop add dsh-mcpemails
```

本地网页版请使用 `--profile web`。如果你之前手动添加过名为 `mcpemails` 的 MCP 服务器，请先删除它，因为两个服务器不能同名。

这个插件只用于 DeepSeek Harness。DeepSeek 的对话网页和手机 App 不能添加插件。

完整教程：[mcpemails.com/zh/docs/deepseek](https://mcpemails.com/zh/docs/deepseek)

文件：[`package.json`](package.json)、[`index.js`](index.js)、[`cordis.patch.yml`](cordis.patch.yml)。

## Qwen Code

```sh
qwen extensions install Albretsen/mcpemails-agent-plugins
```

启动 `qwen`，运行 `/mcp`，选择 `mcpemails`，再选择“Authenticate”，然后在浏览器中批准。

**千问办公（QwenWork）** 没有自己的插件文件格式。打开“扩展” → “连接器” → “+ 添加” → “粘贴 JSON 配置”，粘贴下面的内容后点击“导入”，然后新建对话：

```json
{"mcpServers":{"mcpemails":{"type":"streamable-http","url":"https://mcpemails.com/api/mcp"}}}
```

完整教程：[mcpemails.com/zh/docs/qwen-code](https://mcpemails.com/zh/docs/qwen-code)

文件：[`qwen-extension.json`](qwen-extension.json)、[`skills/`](skills)。

## 隐私与权限

- 邮件在每次请求时从你的邮箱服务商实时读取，MCPEmails 不保存副本。定时发送和待审批的邮件会加密暂存。助手读到的内容会发送给提供这个助手的公司。
- 你可以随时在 MCPEmails 控制台中撤销某个助手的访问权限。
- [隐私政策](https://mcpemails.com/zh/privacy)和[服务条款](https://mcpemails.com/zh/terms)

## 关于

这个仓库由开发 MCPEmails 的公司 Albretsen AS 维护。MCPEmails 的源代码在 [Albretsen/MCPEmails](https://github.com/Albretsen/MCPEmails)。本仓库与月之暗面、腾讯、深度求索和阿里巴巴没有关联。

问题反馈：[support@mcpemails.com](mailto:support@mcpemails.com)。许可证：[MIT](LICENSE)。

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
