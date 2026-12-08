// DevPulse interactive preview. Progressive enhancement: the static screenshot inside #try-app
// stays in place when JavaScript is unavailable. All data is fictional and nothing leaves the page.
(function () {
  "use strict";
  var root = document.getElementById("try-app");
  if (!root) return;

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function $(sel, el) { return (el || root).querySelector(sel); }

  var STATUS = {
    ok:   { sym: "+", label: "succeeded" },
    run:  { sym: ">", label: "running" },
    fail: { sym: "x", label: "failed" },
    wait: { sym: "?", label: "waiting" },
    skip: { sym: "-", label: "skipped" },
    cancel: { sym: "~", label: "canceled" }
  };

  // ---------- data ----------
  var STAGES = [
    { name: "Build", jobs: ["Restore and compile", "Unit tests"] },
    { name: "Test", jobs: ["Integration · linux", "Integration · macOS"] },
    { name: "Deploy · dev", jobs: ["Apply infrastructure"] }
  ];
  function run(id, who, stages, mins) { return { id: id, who: who, stages: stages, mins: mins }; }
  var PIPELINES = [
    { id: "api", name: "Platform API", runs: [
      run("20261105.3", "You", ["ok", "run", "wait"], 4),
      run("20261105.2", "Ola Nordmann", ["ok", "fail", "skip"], 38),
      run("20261105.1", "You", ["ok", "ok", "ok"], 95),
      run("20261104.7", "Sam Rivera", ["ok", "cancel", "skip"], 410),
      run("20261104.6", "You", ["ok", "ok", "ok"], 640)
    ] },
    { id: "web", name: "Web Frontend", runs: [
      run("20261105.9", "Sam Rivera", ["ok", "ok", "run"], 7),
      run("20261105.8", "You", ["ok", "ok", "ok"], 52),
      run("20261104.12", "Ola Nordmann", ["fail", "skip", "skip"], 300)
    ] },
    { id: "infra", name: "Infrastructure", runs: [
      run("20261105.2", "You", ["ok", "ok", "wait"], 21),
      run("20261103.4", "Sam Rivera", ["ok", "ok", "ok"], 1500)
    ] }
  ];

  var ITEMS = [
    { id: 4821, title: "Retry flaky integration tests", type: "Bug", state: "Active", who: "You" },
    { id: 4822, title: "Show run duration in the list", type: "User Story", state: "New", who: "Ola Nordmann" },
    { id: 4823, title: "Pin deploy stage to the widget", type: "Task", state: "Active", who: "Sam Rivera" },
    { id: 4824, title: "Log viewer drops the last line", type: "Bug", state: "Resolved", who: "You" },
    { id: 4825, title: "Upgrade the build agents", type: "Task", state: "New", who: "Unassigned" },
    { id: 4826, title: "Document the release checklist", type: "Task", state: "Closed", who: "Ola Nordmann" },
    { id: 4827, title: "Filter the board by sprint", type: "User Story", state: "Active", who: "Sam Rivera" },
    { id: 4828, title: "Timeout on large attachments", type: "Bug", state: "New", who: "Unassigned" },
    { id: 4829, title: "Rename the staging environment", type: "Task", state: "Closed", who: "You" }
  ];
  var STATES = ["New", "Active", "Resolved", "Closed"];
  var TYPES = ["Bug", "Task", "User Story"];
  var PEOPLE = ["You", "Ola Nordmann", "Sam Rivera", "Unassigned"];

  var PROFILES = [
    { name: "Platform team", org: "contoso", color: "#34d3ff" },
    { name: "Personal", org: "contoso", color: "#ff9f43" },
    { name: "Client project", org: "fabrikam", color: "#a78bfa" }
  ];
  var PALETTE = ["#3fd68c", "#ff6fa8", "#f2d14b"];

  // ---------- state ----------
  var S = {
    tab: "pipelines",
    pipeline: "api", run: "20261105.3", mine: false, view: "cards", layout: "v",
    collapsed: {}, logStage: null, logExtra: 0, names: {},
    rename: null,
    items: ITEMS.map(function (i) { return Object.assign({ rev: 7 }, i); }),
    serverRev: {}, filter: { who: "", type: "", state: "" }, q: "", edit: null, draft: null, msg: "", closedOpen: true,
    pinned: { "api:20261105.3": true, "api:20261105.2": true, "web:20261105.9": true }, age: 12,
    profile: 0, profiles: PROFILES.slice()
  };

  function pipeline() { return PIPELINES.filter(function (p) { return p.id === S.pipeline; })[0]; }
  function curRun() { var p = pipeline(); return p.runs.filter(function (r) { return r.id === S.run; })[0] || p.runs[0]; }
  function runKey(p, r) { return p.id + ":" + r.id; }
  function ago(m) { return m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago"; }
  function overall(r) {
    var s = r.stages;
    if (s.indexOf("run") > -1) return "run";
    if (s.indexOf("fail") > -1) return "fail";
    if (s.indexOf("cancel") > -1) return "cancel";
    if (s.indexOf("wait") > -1) return "wait";
    return "ok";
  }
  function jobStatuses(stageStatus, n) {
    var out = [], i;
    for (i = 0; i < n; i++) {
      if (stageStatus === "run") out.push(i < n - 1 ? "ok" : "run");
      else if (stageStatus === "fail") out.push(i < n - 1 ? "ok" : "fail");
      else if (stageStatus === "cancel") out.push(i < n - 1 ? "ok" : "cancel");
      else out.push(stageStatus);
    }
    return out;
  }
  function dot(st) { return '<span class="tr-dot ' + st + '" title="' + STATUS[st].label + '"></span>'; }
  function strip(r) {
    return '<span class="tr-strip" aria-label="Stages: ' + r.stages.map(function (s, i) { return STAGES[i].name + " " + STATUS[s].label; }).join(", ") + '">' +
      r.stages.map(function (s) { return '<i class="' + s + '">' + STATUS[s].sym + "</i>"; }).join("") + "</span>";
  }

  // ---------- pipelines ----------
  function viewPipelines() {
    var cur = pipeline(), r = curRun();
    var runs = cur.runs.filter(function (x) { return !S.mine || x.who === "You"; });
    var sidebar = '<nav class="tr-side" aria-label="Pipelines"><h3>Pipelines</h3>' +
      '<button type="button" class="tr-nav' + (S.mine ? " on" : "") + '" data-act="mine" aria-pressed="' + S.mine + '">My Runs</button>' +
      PIPELINES.map(function (p) {
        return '<button type="button" class="tr-nav' + (p.id === S.pipeline ? " on" : "") + '" data-act="pipeline" data-id="' + p.id + '" aria-pressed="' + (p.id === S.pipeline) + '">' +
          dot(overall(p.runs[0])) + esc(p.name) + "</button>";
      }).join("") + "</nav>";

    var list = '<div class="tr-runs"><h3>Recent Runs <small>' + esc(cur.name) + "</small></h3>" +
      (runs.length ? runs.map(function (x) {
        var named = S.names[runKey(cur, x)];
        var renaming = S.rename === runKey(cur, x);
        return '<div class="tr-run' + (x.id === r.id ? " on" : "") + '">' +
          '<button type="button" class="tr-run-main" data-act="run" data-id="' + x.id + '" aria-pressed="' + (x.id === r.id) + '">' +
          '<span class="tr-run-top">' + dot(overall(x)) + "<b>" + esc(x.id) + "</b>" + strip(x) + "</span>" +
          '<span class="tr-run-sub">' + esc(x.who === "You" ? "Requested for you" : "Requested for " + x.who) + " · " + ago(x.mins) + "</span>" +
          (named && !renaming ? '<span class="tr-run-name">' + esc(named) + "</span>" : "") + "</button>" +
          (renaming
            ? '<form class="tr-rename" data-form="rename"><input id="tr-rename-in" maxlength="40" value="' + esc(named || "") + '" aria-label="Run name" placeholder="Name this run"><button type="submit">Save</button></form>'
            : '<button type="button" class="tr-iconbtn" data-act="rename" data-id="' + x.id + '" aria-label="Rename run ' + esc(x.id) + '" title="Rename Run…">✎</button>') +
          "</div>";
      }).join("") : '<p class="tr-empty">No runs requested for you in this pipeline.</p>') +
      '<p class="tr-hint">Run names stay on your devices. Nothing is sent to Azure DevOps.</p></div>';

    return '<div class="tr-grid p">' + sidebar + list + '<div class="tr-main">' + graphPanel(r) + "</div></div>";
  }

  function stageHtml(r, i) {
    var st = r.stages[i], def = STAGES[i], js = jobStatuses(st, def.jobs.length), open = !S.collapsed[i];
    return { st: st, def: def, js: js, open: open };
  }

  function graphPanel(r) {
    var head = '<div class="tr-bar"><div class="tr-title"><b>Run ' + esc(r.id) + "</b>" +
      (S.names[runKey(pipeline(), r)] ? "<span>" + esc(S.names[runKey(pipeline(), r)]) + "</span>" : "") + "</div>" +
      '<div class="tr-tools">' +
      seg("view", [["cards", "Cards"], ["ascii", "ASCII"]], S.view, "Graph presentation") +
      seg("layout", [["v", "Vertical"], ["h", "Horizontal"]], S.layout, "Layout", S.view === "ascii") +
      '<button type="button" class="tr-btn" data-act="expand">Expand All</button><button type="button" class="tr-btn" data-act="collapse">Collapse All</button></div></div>';
    var body;
    if (S.view === "ascii") {
      body = '<pre class="tr-ascii" aria-label="ASCII execution graph">' + r.stages.map(function (_, i) {
        var s = stageHtml(r, i), lines = '<span class="tr-aline stage ' + s.st + '"><button type="button" class="d" data-act="fold" data-i="' + i + '" aria-expanded="' + s.open + '" aria-label="' + (s.open ? "Collapse " : "Expand ") + esc(s.def.name) + '">[' + (s.open ? "-" : "+") + ']</button> <button type="button" data-act="stage" data-i="' + i + '">S' + STATUS[s.st].sym + " " + esc(s.def.name) + "</button></span>";
        if (s.open) s.def.jobs.forEach(function (j, k) {
          lines += '<span class="tr-aline ' + s.js[k] + '"><span class="d">' + (k === s.def.jobs.length - 1 ? "`--" : "|--") + "</span> T" + STATUS[s.js[k]].sym + " " + esc(j) + "</span>";
        });
        return lines + "\n";
      }).join("") + "</pre>";
    } else {
      body = '<div class="tr-cards ' + S.layout + '">' + r.stages.map(function (_, i) {
        var s = stageHtml(r, i);
        return '<div class="tr-col"><div class="tr-stagewrap"><button type="button" class="tr-stage ' + s.st + '" data-act="stage" data-i="' + i + '"><b>' + esc(s.def.name) + "</b><small>" + dot(s.st) + STATUS[s.st].label + '</small></button><button type="button" class="tr-iconbtn" data-act="fold" data-i="' + i + '" aria-expanded="' + s.open + '" aria-label="' + (s.open ? "Collapse " : "Expand ") + esc(s.def.name) + '">' + (s.open ? "−" : "+") + "</button></div>" +
          (s.open ? s.def.jobs.map(function (j, k) { return '<div class="tr-job">' + esc(j) + "<small>" + dot(s.js[k]) + "job</small></div>"; }).join("") : "") + "</div>";
      }).join("") + "</div>";
    }
    return head + '<div class="tr-body">' + body + (S.logStage === null ? '<p class="tr-hint">Click a stage to open its log. Use the marker beside it to collapse or expand.</p>' : "") + "</div>" + (S.logStage !== null ? logPanel(r) : "");
  }

  function logLines(r, i) {
    var st = r.stages[i], name = STAGES[i].name, out = [], n;
    var verbs = ["Restoring packages", "Compiling module", "Running checks", "Linking", "Uploading artifact", "Resolving graph", "Applying plan"];
    for (n = 1; n <= 500; n++) {
      out.push(String(n).padStart(3, " ") + "  " + verbs[(n * 3 + i) % verbs.length] + " " + ((n * 7) % 97) + "/" + 97);
    }
    if (st === "fail") out[497] = "498  ##[error] Integration · macOS: 2 tests failed", out[498] = "499  ##[error] Process completed with exit code 1.";
    return out;
  }
  function logPanel(r) {
    var i = S.logStage, st = r.stages[i], all = logLines(r, i);
    if (st === "wait" || st === "skip") {
      return '<div class="tr-log"><div class="tr-logbar"><b>' + esc(STAGES[i].name) + ' · log</b><button type="button" class="tr-btn" data-act="closelog">Close</button></div><p class="tr-empty">This stage has no log yet. Only stages with an available log can be opened.</p></div>';
    }
    var extra = [], k;
    for (k = 0; k < S.logExtra; k++) extra.push(String(501 + k).padStart(3, " ") + "  Streaming output " + (k + 1));
    var shown = all.slice(-8).concat(extra).slice(-12);
    return '<div class="tr-log"><div class="tr-logbar"><b>' + esc(STAGES[i].name) + ' · log</b><span>' + (500 + S.logExtra) + ' lines loaded</span>' +
      (st === "run" ? '<button type="button" class="tr-btn" data-act="newlines">Check for New Lines</button>' : "") +
      '<button type="button" class="tr-btn" data-act="closelog">Close</button></div><pre tabindex="0" aria-label="Stage log, latest lines">' + esc(shown.join("\n")) + "</pre>" +
      '<p class="tr-hint">Lines load in chunks of 500. Check for New Lines continues from where you left off.</p></div>';
  }

  function seg(act, opts, val, label, disabled) {
    return '<div class="tr-seg' + (disabled ? " off" : "") + '" role="group" aria-label="' + label + '">' + opts.map(function (o) {
      return '<button type="button" data-act="' + act + '" data-v="' + o[0] + '" aria-pressed="' + (val === o[0]) + '"' + (disabled ? " disabled" : "") + ">" + o[1] + "</button>";
    }).join("") + "</div>";
  }

  // ---------- work items ----------
  function visibleItems() {
    var q = S.q.trim().replace(/^#/, "").toLowerCase();
    return S.items.filter(function (i) {
      return (!S.filter.who || i.who === S.filter.who) && (!S.filter.type || i.type === S.filter.type) && (!S.filter.state || i.state === S.filter.state) &&
        (!q || String(i.id).indexOf(q) > -1 || i.title.toLowerCase().indexOf(q) > -1);
    });
  }
  function select(act, label, opts, val) {
    return '<label class="tr-sel"><span>' + label + '</span><select data-sel="' + act + '"><option value="">All</option>' + opts.map(function (o) {
      return '<option' + (o === val ? " selected" : "") + ">" + esc(o) + "</option>";
    }).join("") + "</select></label>";
  }
  function viewItems() {
    var vis = visibleItems();
    var bar = '<div class="tr-bar wi"><label class="tr-search"><span class="visually-hidden">Search by title or ID</span><input id="tr-q" type="search" placeholder="Search title or ID, e.g. #4821" value="' + esc(S.q) + '"></label>' +
      select("who", "People", PEOPLE, S.filter.who) + select("type", "Types", TYPES, S.filter.type) + select("state", "States", STATES, S.filter.state) + "</div>";
    var cols = STATES.map(function (st) {
      var its = vis.filter(function (i) { return i.state === st; });
      var closed = st === "Closed";
      return '<section class="tr-bcol"><h3>' + st + " <small>" + its.length + "</small>" +
        (closed ? '<button type="button" class="tr-iconbtn" data-act="toggleClosed" aria-label="Toggle closed items" aria-expanded="' + S.closedOpen + '">' + (S.closedOpen ? "−" : "+") + "</button>" : "") + "</h3>" +
        (closed && !S.closedOpen ? "" : its.map(function (i) {
          return '<button type="button" class="tr-card ' + (S.edit === i.id ? "on" : "") + '" data-act="item" data-id="' + i.id + '"><small>' + esc(i.type) + " #" + i.id + "</small>" + esc(i.title) + "<em>" + esc(i.who) + "</em></button>";
        }).join("") || (closed ? "" : '<p class="tr-empty">No items</p>')) + "</section>";
    }).join("");
    return bar + '<div class="tr-wi ' + (S.edit ? "editing" : "") + '"><div class="tr-board">' + cols + "</div>" + editor() + "</div>";
  }
  function editor() {
    if (S.edit === null) return '<aside class="tr-edit idle"><p class="tr-empty">Select a card to open it in an editor. Saving is always explicit.</p></aside>';
    var it = S.items.filter(function (i) { return i.id === S.edit; })[0], d = S.draft;
    var dirty = d.title !== it.title || d.state !== it.state || d.who !== it.who;
    var server = S.serverRev[it.id] || it.rev;
    return '<aside class="tr-edit"><div class="tr-logbar"><b>' + esc(it.type) + " #" + it.id + '</b><span>Revision ' + it.rev + (server !== it.rev ? " · server has " + server : "") + '</span><button type="button" class="tr-btn" data-act="closeedit">Close</button></div>' +
      '<label class="tr-f"><span>Title</span><input data-f="title" value="' + esc(d.title) + '"></label>' +
      '<label class="tr-f"><span>State</span><select data-f="state">' + STATES.map(function (s) { return "<option" + (s === d.state ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>" +
      '<label class="tr-f"><span>Assigned to</span><select data-f="who">' + PEOPLE.map(function (s) { return "<option" + (s === d.who ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>" +
      '<div class="tr-actions"><button type="button" class="tr-btn primary" data-act="save"' + (dirty ? "" : " disabled") + '>Save</button><button type="button" class="tr-btn" data-act="discard"' + (dirty || server !== it.rev ? "" : " disabled") + '>Discard</button>' +
      '<button type="button" class="tr-btn ghost" data-act="teammate">Simulate a teammate\'s edit</button></div>' +
      '<p class="tr-msg ' + (S.msg.indexOf("Conflict") === 0 ? "bad" : "") + '" role="status">' + esc(S.msg || (dirty ? "Unsaved changes." : "No changes.")) + "</p></aside>";
  }

  // ---------- widgets ----------
  function viewWidgets() {
    var all = [];
    PIPELINES.forEach(function (p) { p.runs.slice(0, 3).forEach(function (r) { all.push({ p: p, r: r, k: runKey(p, r) }); }); });
    var pinned = all.filter(function (x) { return S.pinned[x.k]; });
    var count = Object.keys(S.pinned).filter(function (k) { return S.pinned[k]; }).length;
    var picker = '<div class="tr-pick"><h3>Pipeline Runs <small>' + count + " of 6 runs</small></h3>" + all.map(function (x) {
      return '<label class="tr-check"><input type="checkbox" data-pin="' + x.k + '"' + (S.pinned[x.k] ? " checked" : "") + (!S.pinned[x.k] && count >= 6 ? " disabled" : "") + ">" + dot(overall(x.r)) + esc(x.p.name) + " · " + esc(x.r.id) + "</label>";
    }).join("") + '<p class="tr-hint">Pin up to six exact runs. The widget only reads a small display cache, never credentials.</p></div>';
    var cur = PIPELINES[0].runs[0], curStage = cur.stages.indexOf("run");
    var wRuns = '<div class="tr-widget"><div class="tr-wh"><b>Pipeline Runs</b><span>Cached ' + S.age + " s ago</span></div>" + (pinned.length ? pinned.slice(0, 6).map(function (x) {
      var si = x.r.stages.indexOf("run"); if (si < 0) si = x.r.stages.indexOf("fail"); if (si < 0) si = x.r.stages.indexOf("wait");
      return '<div class="tr-wrow">' + dot(overall(x.r)) + "<span><b>" + esc(x.p.name) + "</b><small>" + esc(x.r.id) + (si > -1 ? " · " + esc(STAGES[si].name) : "") + "</small></span></div>";
    }).join("") : '<p class="tr-empty">No runs selected</p>') + "</div>";
    var wStat = '<div class="tr-widget small"><div class="tr-wh"><b>Pipeline Status</b><span>Cached ' + S.age + ' s ago</span></div><div class="tr-wrow">' + dot("run") + "<span><b>Platform API</b><small>" + esc(STAGES[curStage].name) + " · running</small></span></div></div>";
    return '<div class="tr-desk"><div class="tr-wp">' + wRuns + wStat + '<button type="button" class="tr-btn" data-act="refresh">Refresh now</button></div>' + picker + "</div>";
  }

  // ---------- profiles ----------
  function viewProfiles() {
    var p = S.profiles[S.profile];
    var menu = '<div class="tr-menu" role="menu" aria-label="Change organization"><div class="tr-lbl">Change organization</div>' + S.profiles.map(function (x, i) {
      return '<button type="button" role="menuitemradio" aria-checked="' + (i === S.profile) + '" class="tr-mi' + (i === S.profile ? " on" : "") + '" data-act="profile" data-id="' + i + '"><span class="sw" style="background:' + x.color + '"></span>' + esc(x.name) + "<small>" + esc(x.org) + "</small></button>";
    }).join("") + '<div class="tr-sep"></div><button type="button" class="tr-mi add" data-act="addprofile"' + (S.profiles.length >= 6 ? " disabled" : "") + ">Add Profile…</button></div>";
    var prev = '<div class="tr-prof"><div class="tr-ph"><span class="sw" style="background:' + p.color + '"></span><b>' + esc(p.name) + "</b><small>" + esc(p.org) + "</small></div>" +
      '<div class="tr-pc"><button type="button" class="tr-btn primary" tabindex="-1">Sign in</button><div class="tr-seg"><button type="button" aria-pressed="true" tabindex="-1">Cards</button><button type="button" aria-pressed="false" tabindex="-1">ASCII</button></div>' +
      '<span class="tr-pill">' + dot("ok") + "succeeded</span><span class=\"tr-pill\">" + dot("run") + "running</span><span class=\"tr-pill\">" + dot("fail") + "failed</span></div>" +
      '<p class="tr-hint">The accent applies to native controls across the app. Pipeline status colors keep their meaning.</p></div>';
    return '<div class="tr-profiles">' + menu + prev + "</div>";
  }

  // ---------- shell ----------
  var TABS = [["pipelines", "Pipelines"], ["items", "Work Items"], ["widgets", "Widgets"], ["profiles", "Profiles"]];
  var CAPTIONS = {
    pipelines: "Pipelines: switch pipelines, filter My Runs, rename a run, change the graph, collapse stages and open a log.",
    items: "Work Items: filter the board, search by ID, edit an item and save explicitly. A teammate's change is caught before it is overwritten.",
    widgets: "Widgets: pin up to six exact runs. The widget shows how old its cached data is. An illustration with sample data.",
    profiles: "Profiles: switch between saved organizations without signing out. Each profile has its own accent color."
  };
  function shell() {
    var body = S.tab === "pipelines" ? viewPipelines() : S.tab === "items" ? viewItems() : S.tab === "widgets" ? viewWidgets() : viewProfiles();
    var org = S.profiles[S.profile];
    root.style.setProperty("--acc", org.color);
    root.innerHTML = '<div class="tr-top"><span class="lights" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '<div class="tr-tabs" role="group" aria-label="Module">' + TABS.map(function (t) {
        return '<button type="button" data-act="tab" data-v="' + t[0] + '" aria-pressed="' + (S.tab === t[0]) + '">' + t[1] + "</button>";
      }).join("") + '</div><span class="tr-org"><span class="sw" style="background:' + org.color + '"></span>' + esc(org.name) + "</span></div>" +
      '<div class="tr-view">' + body + "</div>";
    var cap = document.getElementById("try-caption");
    if (cap) cap.textContent = CAPTIONS[S.tab];
  }

  function render(focus) {
    var q = document.activeElement && document.activeElement.id === "tr-q" ? document.activeElement.selectionStart : null;
    shell();
    if (S.rename) { var inp = $("#tr-rename-in"); if (inp) { inp.focus(); inp.select(); } }
    else if (q !== null) { var s = $("#tr-q"); if (s) { s.focus(); s.setSelectionRange(q, q); } }
    else if (focus) { var el = $(focus); if (el) el.focus(); }
  }

  // ---------- events ----------
  root.classList.add("tr-live");
  root.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b || !root.contains(b) || b.disabled) return;
    var a = b.getAttribute("data-act"), v = b.getAttribute("data-v"), id = b.getAttribute("data-id"), i = b.getAttribute("data-i"), cur = pipeline();
    var f = null;
    if (a === "tab") S.tab = v;
    else if (a === "mine") { S.mine = !S.mine; var vis = cur.runs.filter(function (r) { return !S.mine || r.who === "You"; }); if (vis.length && vis.indexOf(curRun()) < 0) S.run = vis[0].id; }
    else if (a === "pipeline") { S.pipeline = id; S.run = pipeline().runs[0].id; S.logStage = null; S.logExtra = 0; S.rename = null; }
    else if (a === "run") { S.run = id; S.logStage = null; S.logExtra = 0; S.rename = null; }
    else if (a === "view") S.view = v;
    else if (a === "layout") S.layout = v;
    else if (a === "expand") S.collapsed = {};
    else if (a === "collapse") S.collapsed = { 0: 1, 1: 1, 2: 1 };
    else if (a === "stage") {
      var n = +i;
      S.logStage = S.logStage === n ? null : n; S.logExtra = 0;
    }
    else if (a === "fold") S.collapsed[+i] = !S.collapsed[+i];
    else if (a === "closelog") { S.logStage = null; S.logExtra = 0; }
    else if (a === "newlines") { S.logExtra += 3; f = '[data-act="newlines"]'; }
    else if (a === "rename") { S.rename = runKey(cur, cur.runs.filter(function (r) { return r.id === id; })[0]); }
    else if (a === "item") {
      var it = S.items.filter(function (x) { return x.id === +id; })[0];
      S.edit = it.id; S.draft = { title: it.title, state: it.state, who: it.who }; S.msg = "";
      f = '[data-f="title"]';
    }
    else if (a === "closeedit") { S.edit = null; S.draft = null; S.msg = ""; }
    else if (a === "toggleClosed") S.closedOpen = !S.closedOpen;
    else if (a === "discard") { var o = S.items.filter(function (x) { return x.id === S.edit; })[0]; o.rev = S.serverRev[o.id] || o.rev; S.draft = { title: o.title, state: o.state, who: o.who }; S.msg = "Loaded revision " + o.rev + "."; }
    else if (a === "teammate") { var t = S.items.filter(function (x) { return x.id === S.edit; })[0]; S.serverRev[t.id] = (S.serverRev[t.id] || t.rev) + 1; S.msg = "A teammate saved a change on the server."; }
    else if (a === "save") {
      var cu = S.items.filter(function (x) { return x.id === S.edit; })[0], srv = S.serverRev[cu.id] || cu.rev;
      if (srv !== cu.rev) { S.msg = "Conflict: this item changed on the server (revision " + cu.rev + " to " + srv + "). Discard your changes to load the latest revision."; }
      else { cu.title = (S.draft.title || cu.title).trim() || cu.title; cu.state = S.draft.state; cu.who = S.draft.who; cu.rev += 1; S.serverRev[cu.id] = cu.rev; S.draft = { title: cu.title, state: cu.state, who: cu.who }; S.msg = "Saved as revision " + cu.rev + "."; }
    }
    else if (a === "refresh") S.age = 0;
    else if (a === "profile") { S.profile = +id; }
    else if (a === "addprofile") { var c = PALETTE[(S.profiles.length - 3) % PALETTE.length]; S.profiles.push({ name: "Profile " + (S.profiles.length + 1), org: "contoso", color: c }); S.profile = S.profiles.length - 1; }
    else return;
    if (a === "tab") { f = '[data-act="tab"][data-v="' + v + '"]'; }
    render(f || (b.getAttribute("data-act") && b.id ? "#" + b.id : sameBtn(b)));
  });
  function sameBtn(b) {
    var a = b.getAttribute("data-act"), s = '[data-act="' + a + '"]';
    ["data-v", "data-id", "data-i"].forEach(function (k) { if (b.getAttribute(k) !== null) s += "[" + k + '="' + b.getAttribute(k) + '"]'; });
    return s;
  }
  root.addEventListener("submit", function (e) {
    if (e.target.getAttribute("data-form") !== "rename") return;
    e.preventDefault();
    var val = $("#tr-rename-in").value.trim(), key = S.rename;
    if (val) S.names[key] = val; else delete S.names[key];
    S.rename = null;
    render();
  });
  root.addEventListener("keydown", function (e) { if (e.key === "Escape" && S.rename) { S.rename = null; render(); } });
  root.addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "tr-q") { S.q = t.value; render(); }
    else if (t.getAttribute("data-f") === "title") { S.draft.title = t.value; S.msg = ""; var s = $('[data-act="save"]'), d = $('[data-act="discard"]'); if (s) s.disabled = false; if (d) d.disabled = false; }
  });
  root.addEventListener("change", function (e) {
    var t = e.target, sel = t.getAttribute("data-sel"), f = t.getAttribute("data-f"), pin = t.getAttribute("data-pin");
    if (sel) { S.filter[sel] = t.value; render('[data-sel="' + sel + '"]'); }
    else if (f && t.tagName === "SELECT") { S.draft[f] = t.value; S.msg = ""; render('[data-f="' + f + '"]'); }
    else if (pin) { S.pinned[pin] = t.checked; render('[data-pin="' + pin + '"]'); }
  });

  // The widget shows how old its cached data is.
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.setInterval(function () {
    if (S.tab !== "widgets" || document.hidden || reduce) return;
    S.age += 1;
    root.querySelectorAll(".tr-wh span").forEach(function (el) { el.textContent = "Cached " + S.age + " s ago"; });
  }, 1000);

  render();
})();
