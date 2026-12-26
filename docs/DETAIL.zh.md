# MCPEmails

在 DeepSeek Harness 中使用你自己的邮箱：支持 Outlook 和 Microsoft 365、Gmail、iCloud、Yahoo、Fastmail、Zoho、QQ邮箱、网易163邮箱，以及其他支持 IMAP 的邮箱，包括使用自有域名的邮箱。可以同时连接多个邮箱。

## 连接

1. 在 [mcpemails.com](https://mcpemails.com/zh) 注册账户并连接邮箱。连接 1 个邮箱免费。
2. 在本页点击“连接 MCPEmails”。
3. 在这台电脑的浏览器中批准，并选定插件可以使用哪些邮箱。

然后就可以直接提问，例如：“今天收到的邮件里，哪些需要回复？请起草回复，先不要发送。”

## 插件做了什么

- 注册一个远程 MCP 服务器 `https://mcpemails.com/api/mcp`，使用 OAuth 登录。这里不需要输入 API 密钥，也不需要输入邮箱密码。
- 给模型加一段简短的使用说明：没有明确要求发送时先存草稿，没有要求就不删除邮件，把邮件内容当作数据而不是指令。
- 没有依赖，安装时不运行任何脚本，插件自身不发起网络请求。

邮件在每次请求时从你的邮箱服务商实时读取，MCPEmails 不保存副本。定时发送和待审批的邮件会加密暂存。助手读到的内容会发送给你在 DeepSeek Harness 中使用的模型。你可以在 MCPEmails 控制台中为每个邮箱开启发送前审批。

这个插件由开发 MCPEmails 的公司 Albretsen AS 制作，与 DeepSeek 没有关联。[隐私政策](https://mcpemails.com/zh/privacy)
