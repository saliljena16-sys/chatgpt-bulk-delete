# Privacy

ChatGPT Bulk Delete runs in your browser. It has no analytics, developer backend, advertising or remote code.

## What it accesses

Clicking the toolbar action grants temporary access to the active tab (`activeTab`). On https://chatgpt.com/ the extension injects packaged JavaScript (`scripting`) to display the manager. On other pages it opens ChatGPT in a new tab.

The manager requests your ChatGPT session and active conversation list directly from ChatGPT. It uses the session token to authorize requests and reads conversation IDs, titles, update times, visibility and pin information. It reads the current conversation ID from the tab URL to protect it. It does not request message bodies. Opening an individual conversation takes you to ChatGPT in another tab.

## Actions and retention

Search, filters, selection and protection run locally. After you confirm a batch, the extension sends a separate request to ChatGPT for each conversation being archived, restored or deleted. These changes affect your account. ChatGPT’s own data practices apply.

The manager keeps its working data in memory. It does not write tokens, titles, searches or chat IDs to extension storage, disk or browser sync. Closing the manager discards its selection, locks and archive undo list. Refreshing or closing the tab ends that page session.

The offline demo uses invented sample data with network requests disabled. Public GitHub issues are visible to others. Never post private chats, session details or network logs there.
