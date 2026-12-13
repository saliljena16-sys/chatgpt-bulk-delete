(() => {
  const idPattern = /^[a-zA-Z0-9_-]{1,128}$/;
  const validId = id => typeof id === "string" && idPattern.test(id);
  const pageSize = 100;

  async function request(fetcher, path, options = {}) {
    let response;
    try {
      response = await fetcher(path, {
        credentials: "same-origin", redirect: "error", cache: "no-store",
        signal: AbortSignal.timeout(20000), ...options
      });
    } catch {
      throw new Error("Connection interrupted. Check your network and refresh ChatGPT.");
    }
    if (!response.ok) {
      let help = "Try again later.";
      if ([401, 403].includes(response.status)) help = "Please sign in or refresh ChatGPT.";
      if (response.status === 429) help = "Too many requests. Wait a few minutes before trying again.";
      throw new Error(`Request failed (${response.status}). ${help}`);
    }
    try {
      return await response.json();
    } catch {
      throw new Error("Could not verify ChatGPT’s response. Refresh and check your history.");
    }
  }

  async function getToken(fetcher) {
    const session = await request(fetcher, "/api/auth/session");
    if (typeof session?.accessToken !== "string" || !session.accessToken.trim()) {
      throw new Error("No ChatGPT session found. Sign in and refresh the page.");
    }
    return session.accessToken;
  }

  function normalize(item) {
    if (!validId(item?.id)) throw new Error("ChatGPT returned an invalid chat ID.");
    return {
      id: item.id,
      title: typeof item.title === "string" && item.title.trim() ? item.title : "Untitled chat",
      updated: item.update_time || "",
      ...(item.is_pinned || item.pinned_time || item.pinned_at ? {pinned: true} : {})
    };
  }

  async function readPage(fetcher, token, offset, limit = pageSize) {
    const path = `/backend-api/conversations?offset=${offset}&limit=${limit}&order=updated&is_archived=false`;
    const data = await request(fetcher, path, {headers: {Authorization: `Bearer ${token}`}});
    if (!Array.isArray(data?.items)) throw new Error("ChatGPT returned an unexpected chat list.");
    const count = data.items.length;
    const total = Number.isInteger(data.total) && data.total >= 0 ? data.total : null;
    const next = offset + count;
    return {
      chats: data.items.filter(item => !item?.is_archived && item?.is_visible !== false).map(normalize),
      next, total,
      more: count > 0 && (total === null ? count >= (data.limit || limit) : next < total)
    };
  }

  async function changeChat(fetcher, token, id, action) {
    if (!validId(id)) throw new Error("Invalid chat ID. Stopped.");
    if (!["archive", "restore", "delete"].includes(action)) throw new Error("Unknown action.");
    const patch = action === "delete" ? {is_visible: false} : {is_archived: action === "archive"};
    const data = await request(fetcher, `/backend-api/conversation/${id}`, {
      method: "PATCH",
      headers: {Authorization: `Bearer ${token}`, "Content-Type": "application/json"},
      body: JSON.stringify(patch)
    });
    if (data?.success !== true) throw new Error("ChatGPT did not confirm the change.");
  }

  globalThis.BulkChatCore = {
    getToken, readPage, changeChat,
    listPage: async (...args) => (await readPage(...args)).chats,
    deleteChat: (fetcher, token, id) => changeChat(fetcher, token, id, "delete")
  };
})();
