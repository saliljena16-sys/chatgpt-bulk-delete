(() => {
  const shapes = {
    close: "M6 6l12 12M6 18 18 6",
    search: "M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0",
    down: "m7 10 5 5 5-5",
    date: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 3v4m8-4v4M3 10h18",
    sort: "M8 4v16m-4-4 4 4 4-4m4 4V4l4 4m-4-4-4 4",
    repeat: "M9 9h11v11H9zM5 15H4V4h11v1",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v1",
    unlock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8-1m-4 9v1",
    link: "M14 4h6v6m0-6L10 14m0-9H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5",
    archive: "M3 4h18v5H3zM5 9v11h14V9m-9 4h4",
    delete: "M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7",
    back: "M20 12H4m7-7-7 7 7 7",
    check: "m5 12 5 5L20 6",
    theme: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 3v18a9 9 0 0 0 0-18",
    help: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 9a3 3 0 1 1 5 2.2Q12 12.5 12 14m0 3h.01"
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${shapes[name]}"/></svg>`;
  const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">
  <rect width="40" height="40" rx="11" fill="#08695b"/>
  <path fill="#87e4c0" d="M12 8h17a4 4 0 0 1 4 4v11l-4-4H16a4 4 0 0 1-4-4z"/>
  <path fill="#fff" stroke="#08695b" stroke-width="2" d="M6 17a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5H13l-7 5z"/>
  <path stroke="#08695b" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="none" d="m12.5 20.5 3 3 6-6"/>
</svg>`;
  const layout = `
    <dialog aria-labelledby="heading" dir="ltr">
      <header>
        <div class="mark">${mark}</div>
        <div class="grow">
          <h1 id="heading">Manage chats</h1>
          <div id="count">Loading chats…</div>
        </div>
        <button class="flat square" id="help" aria-label="Show tips" aria-expanded="false" title="How to use">${icon("help")}</button>
        <button class="flat square" id="theme" aria-label="Switch theme" title="Switch theme">${icon("theme")}</button>
        <button class="flat square" id="close" aria-label="Close" title="Close (Esc)">${icon("close")}</button>
      </header>
      <div id="tips" class="message" hidden>
        <b>Shift-click</b> to select a range. Press <b>/</b> to search and <b>Esc</b> to go back.
        Lock chats to exclude them until you close this window. Only loaded titles are searched.
        No message bodies are fetched.
      </div>
      <div id="filters">
        <div class="tools">
          <label class="search grow">${icon("search")}
            <input type="search" aria-label="Search titles" placeholder="Search titles…" autocomplete="off" autofocus>
            <kbd>/</kbd>
          </label>
          <div class="picker">${icon("date")}
            <select aria-label="Last updated" id="age">
              <option value="">Any time</option>
              <option value="7">Older than 7 days</option>
              <option value="30">Older than 30 days</option>
              <option value="90">Older than 90 days</option>
              <option value="180">Older than 180 days</option>
              <option value="365">Older than a year</option>
            </select>${icon("down")}
          </div>
        </div>
        <nav aria-label="Filter chats">
          <button data-group="all" aria-pressed="true">All chats</button>
          <button data-group="repeated" aria-pressed="false">Repeated titles</button>
          <button data-group="kept" aria-pressed="false">Protected</button>
          <button data-group="selected" aria-pressed="false">Selected <span id="badge">0</span></button>
        </nav>
      </div>
      <div id="notice" class="message" role="status" hidden></div>
      <label id="safety" hidden>Type DELETE to confirm <input aria-label="Type DELETE to confirm" autocomplete="off" spellcheck="false"></label>
      <div id="bar">
        <label class="grow"><input type="checkbox" id="all"><span id="matches"></span></label>
        <div class="picker">${icon("sort")}
          <select id="order" aria-label="Sort chats">
            <option value="recent">Newest first</option>
            <option value="old">Oldest first</option>
            <option value="title">Title A-Z</option>
          </select>${icon("down")}
        </div>
      </div>
      <section id="list" aria-label="Chats" tabindex="0"></section>
      <section id="progress" hidden>
        <h2 id="operation" role="status"></h2>
        <progress></progress>
        <p>Keep this tab open until the batch finishes.</p>
        <button id="stop">Stop after current chat</button>
      </section>
      <div id="paging">
        <button id="more" class="flat">Load more</button>
        <button id="loadAll" class="flat">Load all</button>
      </div>
      <div id="undoBar" hidden>
        <span class="grow" id="undoCount"></span>
        <button class="flat" id="undo">Undo archive</button>
      </div>
      <footer>
        <div id="selection" class="grow" aria-live="polite"></div>
        <button id="clear" class="flat">Clear</button>
        <button id="archive" class="primary">${icon("archive")} Archive</button>
        <button id="delete" class="danger">${icon("delete")} Delete</button>
        <button id="back" hidden>${icon("back")} Back</button>
        <button id="confirm" hidden></button>
      </footer>
    </dialog>`;

  const css = `
    :host { all:initial; }
    * { box-sizing:border-box; }
    [hidden] { display:none!important; }
    dialog {
      --bg:#fff; --text:#182529; --muted:#59686e; --faint:#768389;
      --line:#e2e7e8; --border:#cfd7d8; --surface:#f6f8f8; --hover:#f2f5f5;
      --accent:#076b5b; --solid:#076b5b; --mint:#e6f6ef; --soft:#f1faf6;
      --red:#b32e39; --rose:#fff1f0; --outline:#edc4c6;
      color-scheme:light; color:var(--text); background:var(--bg);
      font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
      border:none; border-radius:21px; padding:0; width:min(740px,96vw);
      max-width:none; max-height:none; height:min(770px,94dvh); margin:auto;
      box-shadow:0 20px 80px #03191333,0 1px 6px #00150f14;
      overflow:hidden; --pad:24px;
    }
    dialog[open] { display:flex; flex-direction:column; }
    dialog::backdrop { background:#08161975; backdrop-filter:blur(4px); }
    dialog.dark {
      color-scheme:dark; --bg:#191e21; --text:#eff5f6; --muted:#adbdc2; --faint:#98a9ae;
      --line:#30393e; --border:#425057; --surface:#20282c; --hover:#283136;
      --accent:#83e2c3; --solid:#0c7865; --mint:#20423a; --soft:#1b302d;
      --red:#ff9a9d; --rose:#3b2429; --outline:#744045;
    }
    header,footer,nav,.tools,.search,.picker,.item,#bar,#paging,#undoBar,label,button {
      display:flex; align-items:center; gap:9px;
    }
    .grow { flex:1; min-width:0; }
    svg { width:17px; height:17px; stroke:currentColor; stroke-width:1.8; fill:none;
      stroke-linecap:round; stroke-linejoin:round; flex:none; pointer-events:none; }
    header { padding:21px var(--pad) 18px; gap:6px; }
    .mark svg { width:43px; height:43px; stroke:none; display:block; margin-right:7px; }
    h1,h2 { font-size:21px; font-weight:650; line-height:1.28; letter-spacing:-.55px; margin:0; }
    #count { color:var(--muted); margin-top:2px; font-size:13px; }
    button,select,input { font:inherit; color:inherit; margin:0; cursor:pointer; }
    button { border:1px solid var(--border); background:var(--bg); justify-content:center;
      padding:9px 15px; border-radius:10px; font-weight:600; gap:7px; white-space:nowrap; }
    button:disabled,select:disabled,input:disabled { cursor:default; }
    button:disabled { opacity:.5; }
    button:enabled:hover { background:var(--hover); }
    .flat,nav button { border:0; background:transparent; color:var(--muted); }
    .square { width:34px; height:34px; padding:0; border-radius:8px; flex:none; }
    header .square svg { width:20px; height:20px; }
    .primary,.confirmDelete { color:#fff; background:var(--solid); border-color:transparent; }
    .danger { color:var(--red); border-color:var(--outline); }
    .danger:enabled:hover { background:var(--rose); }
    .confirmDelete { background:#b12631; }
    .primary:enabled:hover { background:#055346; }
    .confirmDelete:enabled:hover { background:#971e26; }
    :focus-visible,.tools .picker:focus-within,.search:focus-within {
      outline:2px solid var(--accent); outline-offset:1px;
    }
    #filters { padding:0 var(--pad); }
    .search,.tools .picker { height:41px; border:1px solid var(--border); border-radius:10px; }
    .search { padding:0 12px; color:var(--muted); cursor:text; }
    input[type=search] { width:100%; min-width:0; outline:0; border:0; background:none;
      cursor:text; color:var(--text); padding:0; }
    input::placeholder { color:var(--faint); }
    kbd { padding:0 6px; border:1px solid var(--line); border-radius:5px; font-size:13px; line-height:19px; }
    .search:focus-within kbd,.search:has(input:not(:placeholder-shown)) kbd { display:none; }
    .picker { position:relative; }
    select { appearance:none; background:transparent; border:none; padding:8px 30px 8px 37px;
      font-weight:500; field-sizing:content; }
    option { color:var(--text); background:var(--bg); }
    .tools select { outline:0; }
    .picker svg { position:absolute; left:12px; color:var(--muted); }
    .picker svg:last-child { left:auto; right:9px; }
    nav { gap:24px; padding-top:9px; overflow-x:auto; }
    nav button { border-radius:0; font-size:13.5px; padding:12px 0 13px; position:relative; }
    nav button[aria-pressed=true],nav button:enabled:hover { background:none; color:var(--accent); }
    nav button[aria-pressed=true]::after { content:""; height:3px; background:currentColor;
      position:absolute; inset:auto 0 0; border-radius:4px 4px 0 0; }
    #badge,.tag { border-radius:6px; font-size:12px; padding:1px 7px;
      background:var(--mint); color:var(--accent); font-weight:600; }
    #safety { padding:9px var(--pad); font-size:13px; color:var(--red); }
    #safety input { border:1px solid var(--outline); border-radius:7px; background:var(--bg);
      padding:5px 8px; width:92px; cursor:text; }
    #bar,#undoBar { background:var(--surface); padding:5px var(--pad); font-size:13px;
      color:var(--muted); border-block:1px solid var(--line); }
    #bar label { cursor:pointer; font-weight:600; }
    #bar select { padding:6px 22px 6px 23px; }
    #bar .picker svg { left:0; width:15px; }
    #bar .picker svg:last-child { left:auto; right:0; }
    input[type=checkbox] { width:17px; height:17px; flex:none; accent-color:var(--solid); }
    #list { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; scrollbar-width:thin; }
    #list:focus-visible { outline-offset:-2px; }
    .item { position:relative; gap:10px; padding:0 var(--pad); min-height:53px; }
    .item + .item:before { content:""; position:absolute; top:0; inset-inline:var(--pad);
      border-top:1px solid var(--line); }
    .item.chosen { background:var(--soft); }
    .item:hover { background:var(--hover); }
    .item.chosen:hover { background:var(--mint); }
    .item label,#bar label { gap:13px; }
    .item label { user-select:none; align-self:stretch; cursor:pointer; padding:10px 0; font-weight:500; }
    .item .title { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }
    .item time { color:var(--muted); font-size:12.5px; font-variant-numeric:tabular-nums; }
    .item a { text-decoration:none; display:flex; align-items:center; justify-content:center; opacity:0; }
    .item a:hover { background:var(--bg); color:var(--accent); }
    .item:hover a,.item:focus-within a,.item.review a { opacity:1; }
    .item button { color:var(--faint); }
    .item button[aria-pressed=true] { color:var(--accent); background:var(--mint); }
    .item.review .title { overflow-wrap:anywhere; white-space:normal; padding-block:12px; }
    .item.review svg { color:var(--accent); }
    .message { font-size:13px; padding:12px var(--pad); background:var(--soft); color:var(--accent); }
    #tips { margin-bottom:12px; }
    #notice.warn { color:var(--red); background:var(--rose); }
    #progress,.empty { text-align:center; padding:26px; color:var(--muted); }
    #progress { flex:1; overflow:auto; align-content:center; }
    progress { margin:20px auto 0; width:min(320px,95%); accent-color:var(--solid); }
    #progress button,.empty button,#paging button,.moreRows { font-size:13px; margin:8px auto; }
    .empty h2,#progress h2 { color:var(--text); font-size:17px; }
    .empty { margin:auto; padding-top:8%; }
    .empty svg { width:28px; height:28px; margin-bottom:10px; }
    #paging { justify-content:center; border-top:1px solid var(--line); }
    #paging button,#undo { color:var(--accent); margin:3px 0; padding:8px 12px; }
    #undoBar { background:var(--mint); color:var(--accent); padding-block:0; border:none; }
    footer { padding:16px var(--pad); border-top:1px solid var(--line); }
    #selection { font-weight:600; font-size:14px; }
    #selection small { display:block; color:var(--muted); font-weight:400; }
    #selection small.hiddenCount { color:var(--red); }
    @media(max-width:570px) {
      dialog { --pad:14px; border-radius:16px; height:96dvh; }
      header { gap:1px; padding-block:14px; }
      h1 { font-size:18px; }
      .mark svg { width:34px; height:34px; }
      nav { justify-content:space-between; gap:10px; }
      nav button { font-size:12px; gap:4px; }
      .tools .picker svg:first-child,.item:not(.review) a,kbd { display:none; }
      .tools select { font-size:12px; padding-left:8px; max-width:42vw; }
      .item,.item label,#bar label { gap:8px; }
      .tag { display:none; }
      footer { flex-wrap:wrap; padding-block:12px; gap:6px; }
      footer button { padding:8px 10px; font-size:13px; }
      #selection { flex-basis:68%; font-size:13px; }
      #clear { padding:3px 7px; }
      footer button:not(.flat) { flex:1; }
      .item time { font-size:11px; }
      #count { font-size:11px; }
      .item.review a { display:flex; }
    }
    @media(max-height:550px) {
      header,footer { padding-block:6px; }
      nav { padding:0; }
      nav button { padding-block:6px; }
      dialog { overflow:auto; }
      #list { flex:1 0 100px; }
    }
  `;
  globalThis.BulkView = {layout, css, icon};
})();
