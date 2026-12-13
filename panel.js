(() => {
  // The demo is a local file with a fake transport. Never substitute it on ChatGPT.
  const live = location.origin === "https://chatgpt.com";
  const demo = !live && location.protocol === "file:" && globalThis.BulkDemo;
  if (!live && !demo) return;
  if (globalThis.closeBulkChat) return globalThis.closeBulkChat();

  const {getToken, readPage, changeChat} = BulkChatCore;
  const {History, matches, runBatch} = BulkHistory;
  const {icon, layout, css} = BulkView;
  const fetcher = live ? (path, options) => fetch("https://chatgpt.com" + path, options) : demo.fetch;
  const currentId = live ? location.pathname.match(/\/c\/([^/]+)/)?.[1] : demo.currentId;
  const host = document.createElement("div");
  const root = host.attachShadow({mode: live ? "closed" : "open"});
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  root.adoptedStyleSheets = [sheet];
  // Only the bundled static template goes through the HTML parser.
  root.innerHTML = layout;
  document.documentElement.append(host);
  const $ = selector => root.querySelector(selector);
  const dialog = $("dialog");
  const search = $("input[type=search]");
  const list = $("#list");
  const tabs = [...root.querySelectorAll("[data-group]")];
  const history = new History();
  const uncertainIds = new Set();
  const safety = $("#safety input");
  const needsPhrase = () => action === "delete" && targets.length >= 10;
  safety.oninput = () => { $("#confirm").disabled = safety.value !== "DELETE"; };
  const dayFormat = new Intl.DateTimeFormat(undefined, {month: "short", day: "numeric", year: "numeric"});
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const plural = n => n === 1 ? "1 chat" : n.toLocaleString() + " chats";
  const names = {delete: "Delete", archive: "Archive", restore: "Restore"};
  const past = {delete: "Deleted", archive: "Archived", restore: "Restored"};
  let phase = "browse", token, group = "all", anchorId, action, targets;
  let shown = [], limit = 100, stop = false, failed = false;
  let message = "";

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function showMessage(text = "", warn = false) {
    message = text;
    $("#notice").textContent = text;
    $("#notice").hidden = !text;
    $("#notice").classList.toggle("warn", warn);
  }

  function close() {
    if (phase === "running") return;
    stop = true;
    dialog.close();
    host.remove();
    delete globalThis.closeBulkChat;
    token = undefined;
  }

  globalThis.closeBulkChat = close;
  $("#close").onclick = close;
  dialog.oncancel = e => {
    e.preventDefault();
    if (phase === "review") back();
    else if (!$("#tips").hidden) $("#help").click();
    else close();
  };
  dialog.onkeydown = e => {
    if (e.key === "/" && e.target !== search && phase === "browse" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      search.focus();
      search.select();
    }
    e.stopPropagation();
  };
  dialog.classList.toggle("dark", matchMedia("(prefers-color-scheme: dark)").matches);
  $("#theme").onclick = () => dialog.classList.toggle("dark");
  $("#help").onclick = () => {
    $("#tips").hidden = !$("#tips").hidden;
    $("#help").setAttribute("aria-expanded", String(!$("#tips").hidden));
  };

  function filters() {
    return matches([...history.rows.values()], {
      query: search.value, age: $("#age").value, order: $("#order").value,
      group, selected: history.selected, kept: history.kept
    });
  }

  function sync() {
    const {rows, selected, kept, archived, total, more} = history;
    const loading = phase === "loading";
    const review = phase === "review";
    const running = phase === "running";
    const browsing = !review && !running;
    $("#heading").textContent = browsing ? "Manage chats" : names[action] + " " + plural(targets.length) + (review ? "?" : "");
    const count = rows.size.toLocaleString() + (more && total !== null ? " of " + total.toLocaleString() : "");
    $("#count").textContent = (demo ? "Demo · " : "") +
      (loading && !rows.size ? "Loading chats…" : count + " loaded" + (kept.size ? " · " + kept.size + " protected" : ""));
    $("#close").disabled = running;
    $("#help").hidden = !browsing;
    if (!browsing) {
      $("#tips").hidden = true;
      $("#help").setAttribute("aria-expanded", "false");
    }
    $("#filters").hidden = $("#bar").hidden = !browsing;
    list.hidden = running;
    $("#progress").hidden = !running;
    $("footer").hidden = running;
    $("#paging").hidden = !browsing || (!more && !failed);
    $("#more").textContent = loading ? "Stop loading" : failed ? "Try again" : "Load more";
    $("#loadAll").hidden = loading || failed || !rows.size;
    $("#undoBar").hidden = !browsing || !archived.size;
    $("#undoCount").textContent = plural(archived.size) + " archived this session";
    $("#undo").disabled = loading;
    $("#safety").hidden = !review || !needsPhrase();
    $("#back").hidden = $("#confirm").hidden = !review;
    for (const id of ["archive", "delete", "clear"]) {
      $("#" + id).disabled = phase !== "browse" || !selected.size;
      $("#" + id).hidden = !browsing || (id === "clear" && !selected.size);
    }
    if (!browsing) return;
    const selectable = shown.filter(c => !kept.has(c.id));
    const checked = selectable.filter(c => selected.has(c.id)).length;
    $("#all").disabled = loading || !selectable.length;
    $("#all").checked = checked > 0 && checked === selectable.length;
    $("#all").indeterminate = checked > 0 && checked < selectable.length;
    $("#matches").textContent = group === "kept" ? plural(shown.length) + " protected" :
      ($("#all").checked ? "Deselect" : "Select") + " all (" + selectable.length + ")";
    $("#badge").textContent = selected.size;
    for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.group === group));
    const hidden = selected.size - checked;
    $("#selection").replaceChildren(
      selected.size + " selected",
      element("small", hidden ? "hiddenCount" : "", hidden ? hidden + " outside this view" : "Shift-click to select a range")
    );
  }

  function row(chat, review) {
    const {id, title, time, pinned, current} = chat;
    const locked = history.kept.has(id);
    const item = element("div", review ? "item review" : "item");
    const name = element("bdi", "title", title);
    name.title = title;
    if (review) {
      item.innerHTML = icon("check");
      name.classList.add("grow");
      item.append(name);
    } else {
      const label = element("label", "grow");
      const box = element("input");
      box.type = "checkbox";
      box.checked = history.selected.has(id);
      box.disabled = locked || phase === "loading";
      item.classList.toggle("chosen", box.checked);
      label.append(box, name);
      if (current || pinned) label.append(element("span", "tag", current ? "Current" : "Pinned"));
      item.append(label);
      box.onclick = e => {
        const start = shown.findIndex(c => c.id === anchorId);
        const end = shown.indexOf(chat);
        const range = e.shiftKey && start !== -1;
        history.choose(range ? shown.slice(Math.min(start, end), Math.max(start, end) + 1) : [chat], box.checked);
        anchorId = id;
        if (range || group === "selected") render(false, id);
        else {
          item.classList.toggle("chosen", box.checked);
          sync();
        }
      };
    }
    if (live) {
      const open = element("a", "flat square");
      open.innerHTML = icon("link");
      open.href = "https://chatgpt.com/c/" + id;
      open.target = "_blank";
      open.rel = "noopener noreferrer";
      open.title = "Open in a new tab";
      open.setAttribute("aria-label", "Open " + title);
      item.append(open);
    }
    const date = element("time", "", time === null ? "No date" : dayFormat.format(time));
    if (time !== null) date.title = new Date(time).toLocaleString();
    item.append(date);
    if (!review) {
      const lock = element("button", "square flat");
      lock.innerHTML = icon(locked ? "lock" : "unlock");
      lock.disabled = phase === "loading" || uncertainIds.has(id);
      lock.title = uncertainIds.has(id) ? "Reopen to verify this chat" : locked ? "Remove protection" : "Protect for this session";
      lock.setAttribute("aria-label", lock.title + " - " + title);
      lock.setAttribute("aria-pressed", String(locked));
      lock.onclick = () => {
        history.protect(id, !locked);
        render(false, id, "button");
      };
      item.append(lock);
    }
    return item;
  }

  function reset() {
    group = "all";
    search.value = $("#age").value = "";
    render();
    search.focus();
  }

  function emptyState() {
    const empty = element("div", "empty");
    empty.innerHTML = icon("search");
    const filtered = search.value || $("#age").value || group !== "all";
    const title = phase === "loading" ? "Loading chats…" : failed && !history.rows.size ? "Couldn't load chats"
      : filtered ? "No matching chats" : "No chats to show";
    empty.append(element("h2", "", title));
    if (filtered) {
      const clear = element("button", "", "Reset filters");
      clear.onclick = reset;
      empty.append(clear);
    }
    if (history.more && !failed && phase !== "loading") empty.append(element("p", "", "Load more to check older chats."));
    return empty;
  }

  function render(resetScroll = true, focusId, control = "input") {
    if (resetScroll) {
      list.scrollTop = 0;
      limit = 100;
      anchorId = undefined;
    }
    const review = phase === "review";
    shown = review ? targets : filters();
    const fragment = document.createDocumentFragment();
    let focus;
    for (const chat of shown.slice(0, limit)) {
      const node = row(chat, review);
      if (chat.id === focusId) focus = node.querySelector(control);
      fragment.append(node);
    }
    if (shown.length > limit) {
      const next = element("button", "moreRows", "Show more (" + (shown.length - limit) + " remaining)");
      next.onclick = () => {
        const first = shown[limit].id;
        limit += 100;
        render(false, first);
      };
      fragment.append(next);
    }
    if (!shown.length) fragment.append(emptyState());
    list.replaceChildren(fragment);
    focus?.focus({preventScroll: true});
    if (!review && !message) {
      const repeated = group === "repeated";
      $("#notice").hidden = !repeated;
      $("#notice").textContent = repeated ? "These loaded chats share a title. Their messages may be different." : "";
    }
    sync();
  }

  for (const tab of tabs) tab.onclick = () => {
    group = tab.dataset.group;
    // Selected and Protected are inspection views. Show everything in them.
    if (group === "selected" || group === "kept") search.value = $("#age").value = "";
    if (group === "repeated") $("#order").value = "title";
    render();
  };
  search.oninput = $("#age").onchange = $("#order").onchange = () => render();
  $("#all").onchange = () => {
    history.choose(shown, $("#all").checked);
    anchorId = undefined;
    render(false);
  };
  $("#clear").onclick = () => {
    history.selected.clear();
    if (group === "selected") group = "all";
    render();
  };

  async function load(all) {
    if (phase !== "browse") return;
    phase = "loading";
    stop = failed = false;
    showMessage();
    render(false);
    try {
      if (!token) token = await getToken(fetcher);
      while (history.more && !stop) {
        const page = await readPage(fetcher, token, history.offset);
        if (!host.isConnected || stop) break;
        const before = history.rows.size;
        history.add(page, currentId);
        if (page.more && before === history.rows.size && page.chats.length) {
          history.more = false;
          showMessage("ChatGPT repeated a page. Reopen the manager to refresh your list.", true);
          break;
        }
        if (!all || !history.more) break;
        render(false);
        await pause(400);
      }
    } catch (error) {
      failed = true;
      showMessage(error.message, true);
    } finally {
      phase = "browse";
      if (host.isConnected) render(false);
    }
  }

  $("#more").onclick = () => {
    if (phase === "loading") {
      stop = true;
      $("#more").textContent = "Stopping…";
    } else load(false);
  };
  $("#loadAll").onclick = () => load(true);

  function review(kind) {
    if (phase !== "browse") return;
    targets = history.targets(kind);
    if (!targets.length) return;
    action = kind;
    phase = "review";
    const descriptions = {
      delete: "Permanent deletion can't be undone. Check every title below, including chats outside your filters.",
      archive: "You can restore these chats here until you close this window, or later in ChatGPT settings.",
      restore: "These chats will return to your ChatGPT history."
    };
    showMessage(descriptions[action], action === "delete");
    $("#selection").textContent = plural(targets.length) + " to " + action;
    safety.value = "";
    $("#confirm").disabled = needsPhrase();
    $("#confirm").className = action === "delete" ? "confirmDelete" : "primary";
    $("#confirm").textContent = action === "delete" ? "Delete permanently" : names[action] + " " + plural(targets.length);
    render();
    $("#back").focus();
  }

  function back() {
    if (phase !== "review") return;
    phase = "browse";
    showMessage();
    render();
    $(action === "restore" ? "#undo" : "#" + action).focus();
    targets = undefined;
  }

  $("#archive").onclick = () => review("archive");
  $("#delete").onclick = () => review("delete");
  $("#undo").onclick = () => review("restore");
  $("#back").onclick = back;
  $("#stop").onclick = () => {
    stop = true;
    $("#stop").disabled = true;
    $("#stop").textContent = "Stopping…";
  };
  $("#confirm").onclick = async () => {
    if (phase !== "review" || (needsPhrase() && safety.value !== "DELETE")) return;
    phase = "running";
    stop = false;
    showMessage();
    sync();
    list.replaceChildren();
    $("#stop").textContent = "Stop after current chat";
    $("#stop").disabled = false;
    $("#stop").focus();
    $("progress").max = targets.length;
    function progress(n) {
      $("progress").value = n;
      $("#operation").textContent = past[action] + " " + n + " of " + targets.length;
    }
    progress(0);
    const result = await runBatch({
      targets,
      send: chat => changeChat(fetcher, token, chat.id, action),
      confirmed(chat, done) {
        history.confirmed(chat, action);
        progress(done);
      },
      stopped: () => stop || !host.isConnected,
      wait: () => pause(350)
    });
    const {done, error, uncertain} = result;
    const summary = past[action] + " " + done + " of " + plural(targets.length) + ". ";
    if (error) {
      // Never leave the uncertain item queued. Require a fresh list to act on it again.
      uncertainIds.add(uncertain.id);
      if (history.rows.has(uncertain.id)) history.protect(uncertain.id, true);
      history.archived.delete(uncertain.id);
      showMessage(summary + error.message + " One change is unverified. Refresh ChatGPT and check your history before retrying.", true);
    } else {
      showMessage(summary + (done < targets.length ? "Stopped. " : "") + "Refresh ChatGPT to update the sidebar.");
    }
    phase = "browse";
    targets = undefined;
    if (group === "selected" && !history.selected.size) group = "all";
    render();
    search.focus();
  };

  dialog.showModal();
  load(false);
})();
