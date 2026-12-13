# ChatGPT Bulk Delete

Clean up old ChatGPT conversations without deleting the ones you want to keep. Search titles, protect favorites and review a batch before you archive or permanently delete it.

**[Download ZIP](https://github.com/saliljena16-sys/chatgpt-bulk-delete/archive/refs/heads/main.zip)** · [Try the offline demo](#try-it-without-an-account) · [Install](#install-in-chrome-or-edge) · [Report a problem](https://github.com/saliljena16-sys/chatgpt-bulk-delete/issues/new/choose)

![The chat manager with three sample chats selected, one current chat and one pinned chat protected](demo/preview.png)

## Try it without an account

Extract the ZIP and open **demo/index.html** in Chrome or Edge. The demo uses sample conversations, runs offline and resets on reload. Try selecting **Repeated titles**, locking a chat, then archiving the rest. Click **Undo archive** to bring them back.

## Install in Chrome or Edge

1. Extract the [download](https://github.com/saliljena16-sys/chatgpt-bulk-delete/archive/refs/heads/main.zip) somewhere you can keep it.
2. Open `chrome://extensions` or `edge://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder containing `manifest.json`.
4. Open [ChatGPT](https://chatgpt.com/), sign in and click **ChatGPT Bulk Delete** in the extensions menu. Pin it for easier access.

To update, replace the files in the same folder, click **Reload** on the extensions page and refresh ChatGPT.

## A first cleanup

1. Choose **Load all** to include older history. Search and filters only cover loaded conversations. Set **Older than 90 days** to find chats by their last update.
2. Use the lock to protect a chat for this session. The conversation open when you launch the manager and chats marked as pinned by ChatGPT start locked. Check the list because pin information may be missing.
3. Click a title, then **Shift-click** another to select a range. **Select all** includes every unlocked match, even rows below the fold. Switching filters keeps your selection. **Selected** shows the whole batch.
4. Choose **Archive** first if you might want anything back. The review lists every selected chat. After confirmation, keep the tab open. **Stop** lets the current request finish and skips the rest.
5. Refresh ChatGPT to update the sidebar. **Undo archive** restores all chats archived in this window. Once you close it, manage archived chats in ChatGPT settings.

**Permanent deletion cannot be undone.** Every deletion requires review. For 10 or more chats, type `DELETE` as well. A repeated title does not mean the messages are identical. Open a chat in a new tab using the arrow on its row if you need to check.

Press **/** to search or **Esc** to leave review or close the manager. The half-circle button switches between light and dark mode.

## Privacy and limitations

- Uses `activeTab` and `scripting` when you click the extension. No persistent site access, tracking, third-party servers or extension storage. [How data is handled](PRIVACY.md).
- The manager uses ChatGPT’s web endpoints, which can change. It only shows the active chats returned by that list. Older, archived or workspace-specific chats may be missing. Avoid changing history in another tab during a batch.
- If a request fails, the batch stops. A change may have gone through even without a response. Refresh and check your history before retrying. The manager never retries writes automatically.
- Version 2 was tested with simulated responses. Start with one disposable chat. This independent project is unaffiliated with OpenAI.

## Contribute

[Development and testing](CONTRIBUTING.md) · [MIT license](LICENSE)

Found a bug? Include your browser version and steps to reproduce it in the offline demo if possible. Please keep chat titles, IDs, account details and tokens out of reports.
