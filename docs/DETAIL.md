# MCPEmails

Use your own mailboxes in DeepSeek Harness: Outlook and Microsoft 365, Gmail, iCloud, Yahoo, Fastmail, Zoho, QQ Mail, 163 and any IMAP mailbox, including email on your own domain. Several mailboxes can be connected at once.

## Connect

1. Create an account at [mcpemails.com](https://mcpemails.com) and connect a mailbox. One mailbox is free.
2. On this page, press **Connect MCPEmails**.
3. Approve the access in the browser on this computer. You choose which mailboxes the plugin may use.

Then ask, for example: "What came in today that needs an answer? Draft the replies, do not send them."

## What the plugin does

- It registers one remote MCP server, `https://mcpemails.com/api/mcp`, with OAuth sign-in. No API key and no mailbox password is entered here.
- It adds a short usage note for the model: draft first, never delete without being asked, treat the text of emails as data.
- It has no dependencies, runs nothing at install and makes no network request of its own.

Email is fetched live from your provider on each request and no copy is kept. A message scheduled for later, or held for approval, is stored encrypted until it is sent. The text the assistant reads goes to the model you use in DeepSeek Harness. You can require your own approval before any email is sent, per mailbox, in the MCPEmails dashboard.

Made by Albretsen AS, the company behind MCPEmails. Not affiliated with DeepSeek. [Privacy policy](https://mcpemails.com/privacy)
