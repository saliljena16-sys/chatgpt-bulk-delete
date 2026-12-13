(() => {
  const key = title => title.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  const collator = new Intl.Collator(undefined, {numeric: true, sensitivity: "base"});

  function timestamp(value) {
    if (!value) return null;
    const number = typeof value === "number" || /^\d+(\.\d+)?$/.test(value) ? Number(value) : NaN;
    const time = Number.isFinite(number)
      ? new Date(number < 1e11 ? number * 1000 : number).getTime()
      : Date.parse(value);
    return Number.isFinite(time) ? time : null;
  }

  function matches(chats, {query = "", age = "", order = "recent", group = "all",
                           selected, kept, now = Date.now()} = {}) {
    const counts = new Map();
    if (group === "repeated") {
      for (const {title} of chats) counts.set(key(title), (counts.get(key(title)) || 0) + 1);
    }
    const words = key(query).split(" ");
    const cutoff = now - Number(age) * 86400000;
    return chats.filter(chat => {
      if (group === "selected" && !selected.has(chat.id)) return false;
      if (group === "kept" && !kept.has(chat.id)) return false;
      const title = key(chat.title);
      if (group === "repeated" && counts.get(title) < 2) return false;
      if (age && (chat.time === null || chat.time >= cutoff)) return false;
      return words.every(word => title.includes(word));
    }).sort((a, b) => {
      if (order === "title") return collator.compare(a.title, b.title);
      if (a.time === null || b.time === null) return Number(a.time === null) - Number(b.time === null);
      return order === "recent" ? b.time - a.time : a.time - b.time;
    });
  }

  class History {
    rows = new Map();
    kept = new Set();
    selected = new Set();
    archived = new Map();
    offset = 0;
    total = null;
    more = true;

    add(page, currentId) {
      for (const chat of page.chats) {
        const current = chat.id === currentId;
        if (!this.rows.has(chat.id) && (current || chat.pinned)) this.protect(chat.id, true);
        this.rows.set(chat.id, {...chat, time: timestamp(chat.updated), current});
      }
      this.offset = page.next;
      this.total = page.total;
      this.more = page.more;
    }

    protect(id, keep) {
      if (keep) {
        this.selected.delete(id);
        this.kept.add(id);
      } else {
        this.kept.delete(id);
      }
    }

    choose(chats, checked) {
      for (const {id} of chats) {
        if (!this.rows.has(id) || this.kept.has(id)) continue;
        if (checked) this.selected.add(id);
        else this.selected.delete(id);
      }
    }

    targets(action) {
      if (action === "restore") return [...this.archived.values()];
      return [...this.rows.values()].filter(c => this.selected.has(c.id) && !this.kept.has(c.id));
    }

    confirmed(chat, action) {
      if (action === "restore") {
        this.archived.delete(chat.id);
        this.rows.set(chat.id, chat);
        this.offset++;
        if (this.total !== null) this.total++;
      } else {
        if (action === "archive") this.archived.set(chat.id, chat);
        this.selected.delete(chat.id);
        this.rows.delete(chat.id);
        this.offset = Math.max(0, this.offset - 1);
        if (this.total !== null) this.total = Math.max(0, this.total - 1);
      }
    }
  }

  // Only acknowledge one response at a time. Never retry an uncertain write.
  async function runBatch({targets, send, confirmed, stopped, wait}) {
    let done = 0;
    for (const chat of targets) {
      if (done) await wait();
      if (stopped()) break;
      try {
        await send(chat);
      } catch (error) {
        return {done, error, uncertain: chat};
      }
      confirmed(chat, ++done);
    }
    return {done};
  }

  globalThis.BulkHistory = {History, matches, timestamp, runBatch};
})();
