(() => {
  document.querySelector("button").onclick = () => location.reload();
  const sample = [
    ["Weekend in Montréal", 0], ["Review my portfolio", 1], ["Java recursion practice", 3],
    ["Quick question", 5], ["Weeknight dinners", 12], ["Running plan for a 5K", 15],
    ["Quick question", 31], ["Coffee grinder settings", 37], ["Fix a Git merge conflict", 45],
    ["Draft a cover letter", 52], ["Review my portfolio", 65], ["How to repot basil", 70],
    ["Quick question", 88], ["First apartment checklist", 113], ["Compare laptop specs", 240],
    ["Project brainstorm", 375], ["Quick question", 402], ["Calculus study guide", 428]
  ].map(([title, days], i) => ({
    id: "sample-" + i, title, update_time: new Date(Date.now() - days * 86400000).toISOString(),
    is_pinned: i === 4
  }));

  globalThis.BulkDemo = {
    currentId: sample[0].id,
    async fetch(path, options) {
      const url = new URL(path, "https://example.invalid");
      const json = body => ({ok: true, json: async () => body});
      if (url.pathname === "/api/auth/session") return json({accessToken: "sample"});
      if (url.pathname === "/backend-api/conversations") {
        const active = sample.filter(c => c.is_visible !== false && !c.is_archived);
        const start = Number(url.searchParams.get("offset"));
        return json({items: active.slice(start, start + 9), total: active.length, limit: 9});
      }
      const chat = sample.find(c => url.pathname === "/backend-api/conversation/" + c.id);
      if (chat && options.method === "PATCH") {
        Object.assign(chat, JSON.parse(options.body));
        return json({success: true});
      }
      throw new Error("Unexpected demo request");
    }
  };
})();
