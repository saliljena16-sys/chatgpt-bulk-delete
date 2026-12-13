chrome.action.onClicked.addListener(async tab => {
  if (!tab.id) return;
  if (!tab.url?.startsWith("https://chatgpt.com/")) {
    await chrome.tabs.create({url: "https://chatgpt.com/"});
    return;
  }

  const tabId = tab.id;
  const target = {tabId};
  try {
    await chrome.scripting.executeScript({
      target,
      files: ["core.js", "history.js", "view.js", "panel.js"]
    });
    await chrome.action.setBadgeText({tabId, text: ""});
    await chrome.action.setTitle({tabId, title: "Manage ChatGPT chats"});
  } catch {
    await chrome.action.setBadgeText({tabId, text: "!"});
    await chrome.action.setTitle({tabId, title: "Refresh ChatGPT and try again"});
  }
});
