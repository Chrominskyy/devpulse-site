// DevPulse interactive preview. Progressive enhancement: the static screenshot inside #try-app
// stays in place when JavaScript is unavailable. All data is fictional and nothing leaves the page.
(function () {
  "use strict";
  var root = document.getElementById("try-app");
  if (!root) return;

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function $(sel, el) { return (el || root).querySelector(sel); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var STATUS = {
    ok:   { sym: "+", label: "succeeded" },
    run:  { sym: ">", label: "running" },
    fail: { sym: "x", label: "failed" },
    wait: { sym: "?", label: "waiting" },
    skip: { sym: "-", label: "skipped" },
    cancel: { sym: "~", label: "canceled" }
  };
  var ICON = { ok: "✓", run: "◷", fail: "✕", wait: "○", skip: "–", cancel: "⊘" };

  // ---------- data ----------
  var STAGES = [
    { name: "Build", jobs: ["Restore and compile", "Unit tests"] },
    { name: "Test", jobs: ["Integration · linux", "Integration · macOS"] },
    { name: "Deploy · dev", jobs: ["Apply infrastructure"] }
  ];
  function run(id, who, stages, mins, ref, dur) { return { id: id, who: who, stages: stages, mins: mins, ref: ref, dur: dur }; }
  var PIPELINES = [
    { id: "api", name: "Platform API", folder: "Platform", pinned: true, runs: [
      run("20261105.3", "You", ["ok", "run", "wait"], 4, "main", 4),
      run("20261105.2", "Ola Nordmann", ["ok", "fail", "skip"], 38, "PR 2805", 9),
      run("20261105.1", "You", ["ok", "ok", "ok"], 95, "main", 23),
      run("20261104.7", "Sam Rivera", ["ok", "cancel", "skip"], 410, "PR 2791", 6),
      run("20261104.6", "You", ["ok", "ok", "ok"], 640, "main", 21)
    ] },
    { id: "web", name: "Web Frontend", folder: "Frontend", runs: [
      run("20261105.9", "Sam Rivera", ["ok", "ok", "run"], 7, "main", 7),
      run("20261105.8", "You", ["ok", "ok", "ok"], 52, "PR 1102", 14),
      run("20261104.12", "Ola Nordmann", ["fail", "skip", "skip"], 300, "main", 3)
    ] },
    { id: "infra", name: "Infrastructure", folder: "Infrastructure", runs: [
      run("20261105.2", "You", ["ok", "ok", "wait"], 21, "main", 12),
      run("20261103.4", "Sam Rivera", ["ok", "ok", "ok"], 1500, "main", 38)
    ] }
  ];
  var MORE = {
    api: [run("20261104.5", "Sam Rivera", ["ok", "ok", "ok"], 760, "PR 2788", 25), run("20261104.4", "You", ["ok", "fail", "skip"], 900, "main", 11)],
    web: [run("20261104.11", "You", ["ok", "ok", "ok"], 420, "main", 16), run("20261104.10", "Sam Rivera", ["ok", "ok", "ok"], 560, "PR 1098", 15)],
    infra: [run("20261103.3", "You", ["ok", "ok", "ok"], 1700, "main", 33), run("20261102.9", "Ola Nordmann", ["ok", "ok", "ok"], 2900, "PR 340", 35)]
  };

  function mk(i) {
    return Object.assign({ rev: 7, area: "Contoso\\Platform", iter: "Contoso\\Sprint 12", desc: "", links: [{ type: "Parent", id: 4800 }], atts: [] }, i);
  }
  var ITEMS = [
    { id: 4821, title: "Retry flaky integration tests", type: "Bug", state: "Active", who: "You", desc: "Integration tests fail intermittently on the macOS agent." },
    { id: 4822, title: "Show run duration in the list", type: "User Story", state: "New", who: "Ola Nordmann" },
    { id: 4823, title: "Pin deploy stage to the widget", type: "Task", state: "Active", who: "Sam Rivera" },
    { id: 4824, title: "Log viewer drops the last line", type: "Bug", state: "Review", who: "You" },
    { id: 4825, title: "Upgrade the build agents", type: "Task", state: "New", who: "Unassigned" },
    { id: 4826, title: "Document the release checklist", type: "Task", state: "Closed", who: "Ola Nordmann" },
    { id: 4827, title: "Filter the board by sprint", type: "User Story", state: "Active", who: "Sam Rivera" },
    { id: 4828, title: "Timeout on large attachments", type: "Bug", state: "New", who: "Unassigned" },
    { id: 4829, title: "Rename the staging environment", type: "Task", state: "Closed", who: "You" }
  ];
  var STATES = ["New", "Active", "Review", "Closed"];
  var TYPES = ["Bug", "Task", "User Story"];
  var PEOPLE = ["You", "Ola Nordmann", "Sam Rivera", "Unassigned"];
  var LINK_TYPES = ["Parent", "Child", "Related", "Affects"];

  var PROFILES = [
    { name: "Platform team", org: "contoso", color: "#34d3ff" },
    { name: "Personal", org: "contoso", color: "#ff9f43" },
    { name: "Client project", org: "fabrikam", color: "#a78bfa" }
  ];
  var PALETTE = ["#3fd68c", "#ff6fa8", "#f2d14b"];

  // ---------- state ----------
  function clock() { return new Date().toTimeString().slice(0, 5); }
  var S = {
    tab: "pipelines",
    pipeline: "api", run: "20261105.3", mine: false, ps: "", folders: { Platform: true }, more: {},
    view: "ascii", layout: "v", gset: false, collapsed: {}, logStage: null, logExtra: 0, names: {}, rename: null, updated: clock(),
    items: ITEMS.map(mk), serverRev: {}, filter: { who: "", type: "", state: "" }, q: "",
    sel: null, edit: null, draft: null, wtab: "details", lt: "Related", lid: "", msg: "", closedOpen: false, laneOpen: true,
    pinned: { "api:20261105.3": true, "api:20261105.2": true, "web:20261105.9": true }, age: 12,
    profile: 0, profiles: PROFILES.slice()
  };

  function pipeline() { return PIPELINES.filter(function (p) { return p.id === S.pipeline; })[0]; }
  function allRuns(p) { return p.runs.concat(S.more[p.id] ? MORE[p.id] : []); }
  function curRun() { var p = pipeline(), rs = allRuns(p); return rs.filter(function (r) { return r.id === S.run; })[0] || rs[0]; }
  function runKey(p, r) { return p.id + ":" + r.id; }
  function ago(m) { return m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago"; }
  function dur(m) { return m < 60 ? m + " min" : Math.floor(m / 60) + " hr, " + (m % 60) + " min"; }
  function initials(n) { var w = n.split(" "); return (w.length > 1 ? w[0][0] + w[1][0] : n.slice(0, 2)).toUpperCase(); }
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
  function stBadge(s) { return '<span class="tr-st ' + s + '"><i aria-hidden="true">' + ICON[s] + "</i>" + STATUS[s].label + "</span>"; }
  function stageLabel(r) { return r.stages.map(function (s, i) { return STAGES[i].name + " " + STATUS[s].label; }).join(", "); }
  function dots(r) {
    if (overall(r) === "ok") return '<span class="tr-dots" role="img" aria-label="All stages succeeded"><b class="ok"></b></span>';
    var out = [];
    r.stages.forEach(function (s, i) { jobStatuses(s, STAGES[i].jobs.length).forEach(function (j) { out.push('<b class="' + j + '"></b>'); }); });
    return '<span class="tr-dots" role="img" aria-label="Stages: ' + stageLabel(r) + '">' + out.join("") + "</span>";
  }
  var PIN = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M14 3l7 7-3 1-3 3 1 5-2 2-4-5-5 5-1-1 5-5-5-4 2-2 5 1 3-3z"/></svg>';

  function win(title, body, closeAct, cls) {
    return '<div class="tr-win ' + (cls || "") + '" role="dialog" aria-label="' + esc(title) + '"><div class="tr-wbar"><button type="button" class="tr-wclose" data-act="' + closeAct + '" aria-label="Close window"></button><i></i><i></i><b>' + esc(title) + '</b></div><div class="tr-wbody">' + body + "</div></div>";
  }

  // ---------- pipelines ----------
  function sideHtml() {
    var q = S.ps.trim().toLowerCase();
    var list = PIPELINES.filter(function (p) { return !q || p.name.toLowerCase().indexOf(q) > -1 || p.folder.toLowerCase().indexOf(q) > -1; });
    var folders = [];
    list.forEach(function (p) { if (folders.indexOf(p.folder) < 0) folders.push(p.folder); });
    function pbtn(p, nested) {
      return '<button type="button" class="tr-nav' + (nested ? " nested" : "") + (p.id === S.pipeline ? " on" : "") + '" data-act="pipeline" data-id="' + p.id + '" aria-pressed="' + (p.id === S.pipeline) + '">' + dot(overall(allRuns(p)[0])) + esc(p.name) + "</button>";
    }
    var pinned = PIPELINES.filter(function (p) { return p.pinned; });
    return '<nav class="tr-side" aria-label="Pipelines"><label class="tr-psearch"><span class="visually-hidden">Search pipelines</span><input id="tr-ps" type="search" placeholder="Search pipelines" value="' + esc(S.ps) + '"></label>' +
      '<button type="button" class="tr-chip' + (S.mine ? " on" : "") + '" data-act="mine" aria-pressed="' + S.mine + '">My Runs</button>' +
      (pinned.length ? '<h3>Pinned</h3>' + pinned.map(function (p) { return '<button type="button" class="tr-nav' + (p.id === S.pipeline ? " on" : "") + '" data-act="pipeline" data-id="' + p.id + '" aria-pressed="' + (p.id === S.pipeline) + '"><span class="tr-pin">' + PIN + "</span>" + esc(p.name) + "</button>"; }).join("") : "") +
      "<h3>Pipelines</h3>" + (folders.length ? folders.map(function (f) {
        var open = q ? true : !!S.folders[f];
        return '<button type="button" class="tr-nav folder" data-act="folder" data-id="' + esc(f) + '" aria-expanded="' + open + '"><span class="tr-chev" aria-hidden="true">' + (open ? "⌄" : "›") + "</span>" + esc(f) + "</button>" +
          (open ? list.filter(function (p) { return p.folder === f; }).map(function (p) { return pbtn(p, true); }).join("") : "");
      }).join("") : '<p class="tr-empty">No pipelines match.</p>') + "</nav>";
  }

  function viewPipelines() {
    var cur = pipeline(), r = curRun();
    var all = allRuns(cur);
    var runs = all.filter(function (x) { return !S.mine || x.who === "You"; });
    var list = '<div class="tr-runs"><h3>Recent Runs <small>' + esc(cur.name) + "</small></h3>" +
      (runs.length ? runs.map(function (x) {
        var key = runKey(cur, x), named = S.names[key], renaming = S.rename === key;
        return '<div class="tr-run' + (x.id === r.id ? " on" : "") + '">' +
          '<button type="button" class="tr-run-main" data-act="run" data-id="' + x.id + '" aria-pressed="' + (x.id === r.id) + '">' +
          '<b class="tr-rn">' + esc(cur.name) + '</b><span class="tr-rid">' + esc(x.id) + "</span>" + stBadge(overall(x)) +
          '<span class="tr-who"><i class="tr-av" aria-hidden="true">' + esc(initials(x.who)) + "</i>" + esc(x.who) + "</span>" +
          '<span class="tr-ref"><span>' + esc(x.ref) + "</span><span>" + dur(x.dur) + " · " + ago(x.mins) + "</span></span>" + dots(x) +
          (named && !renaming ? '<span class="tr-run-name">' + esc(named) + "</span>" : "") + "</button>" +
          (renaming
            ? '<form class="tr-rename" data-form="rename"><input id="tr-rename-in" maxlength="40" value="' + esc(named || "") + '" aria-label="Run name" placeholder="Name this run"><button type="submit">Save</button></form>'
            : '<button type="button" class="tr-iconbtn" data-act="rename" data-id="' + x.id + '" aria-label="Rename run ' + esc(x.id) + '" title="Rename Run…">✎</button>') +
          "</div>";
      }).join("") : '<p class="tr-empty">No runs requested for you in this pipeline.</p>') +
      (S.more[cur.id] ? "" : '<button type="button" class="tr-btn wide" data-act="loadmore">Load More Runs</button>') +
      '<p class="tr-hint">Run names stay on your devices. Nothing is sent to Azure DevOps.</p></div>';
    return '<div class="tr-grid p">' + sideHtml() + list + '<div class="tr-main">' + graphPanel(r) + "</div></div>" + (S.logStage !== null ? logWin(r) : "");
  }

  function stageHtml(r, i) {
    var st = r.stages[i], def = STAGES[i], js = jobStatuses(st, def.jobs.length), open = !S.collapsed[i];
    return { st: st, def: def, js: js, open: open };
  }

  function graphPanel(r) {
    var p = pipeline(), named = S.names[runKey(p, r)];
    var head = '<div class="tr-dhead"><div><h2 class="tr-dh">' + esc(p.name) + '</h2><p class="tr-dsub"><b>' + esc(r.id) + "</b>" + stBadge(overall(r)) + '</p><p class="tr-dref">' + esc(r.ref) + (named ? ' · <span>' + esc(named) + "</span>" : "") + '</p></div>' +
      '<div class="tr-dup"><span>Updated ' + S.updated + '</span><button type="button" class="tr-iconbtn sq" data-act="refreshrun" aria-label="Refresh run" title="Refresh">↻</button></div></div>';
    var gh = '<div class="tr-gh"><div><h3>Execution Graph</h3><p class="tr-hint">Select a stage with a log to open its logs.</p></div><button type="button" class="tr-link" data-act="gset" aria-expanded="' + S.gset + '">Graph Settings…</button></div>';
    var settings = S.gset ? '<div class="tr-gset">' + seg("view", [["cards", "Cards"], ["ascii", "ASCII"]], S.view, "Graph presentation") + seg("layout", [["v", "Vertical"], ["h", "Horizontal"]], S.layout, "Layout", S.view === "ascii") + "</div>" : "";
    var tools = '<div class="tr-gt"><button type="button" class="tr-link dim" data-act="expand">Expand All</button><button type="button" class="tr-link" data-act="collapse">Collapse All</button></div>';
    var body;
    if (S.view === "ascii") {
      body = '<pre class="tr-ascii" aria-label="ASCII execution graph">' + r.stages.map(function (_, i) {
        var s = stageHtml(r, i), lines = '<span class="tr-aline stage ' + s.st + '"><button type="button" class="d" data-act="fold" data-i="' + i + '" aria-expanded="' + s.open + '" aria-label="' + (s.open ? "Collapse " : "Expand ") + esc(s.def.name) + '">[' + (s.open ? "-" : "+") + ']</button> <button type="button" data-act="stage" data-i="' + i + '">S' + STATUS[s.st].sym + " " + esc(s.def.name) + "</button></span>";
        if (s.open) s.def.jobs.forEach(function (j, k) {
          lines += '<span class="tr-aline ' + s.js[k] + '"><span class="d">' + (k === s.def.jobs.length - 1 ? "`--" : "|--") + "</span> J" + STATUS[s.js[k]].sym + " " + esc(j) + "</span>";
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
    var legend = '<p class="tr-legend"><span><b>S</b> Stage</span><span><b>J</b> Job</span><span><b>T</b> Task</span><span><b>P</b> Phase</span><span><b>C</b> Checkpoint</span><span class="ok"><b>+</b> Succeeded</span><span class="run"><b>&gt;</b> Running</span><span class="fail"><b>x</b> Failed</span></p>';
    return head + gh + settings + tools + '<div class="tr-body">' + body + "</div>" + legend;
  }

  function logLines(r, i) {
    var st = r.stages[i], out = [], n;
    var verbs = ["Restoring packages", "Compiling module", "Running checks", "Linking", "Uploading artifact", "Resolving graph", "Applying plan"];
    for (n = 1; n <= 500; n++) {
      out.push(String(n).padStart(3, " ") + "  " + verbs[(n * 3 + i) % verbs.length] + " " + ((n * 7) % 97) + "/" + 97);
    }
    if (st === "fail") out[497] = "498  ##[error] Integration · macOS: 2 tests failed", out[498] = "499  ##[error] Process completed with exit code 1.";
    return out;
  }
  function logWin(r) {
    var i = S.logStage, st = r.stages[i], title = STAGES[i].name + " · log";
    if (st === "wait" || st === "skip") return win(title, '<p class="tr-empty">This stage has no log yet. Only stages with an available log can be opened.</p>', "closelog");
    var all = logLines(r, i), extra = [], k;
    for (k = 0; k < S.logExtra; k++) extra.push(String(501 + k).padStart(3, " ") + "  Streaming output " + (k + 1));
    var shown = all.slice(-8).concat(extra).slice(-12);
    return win(title, '<div class="tr-logbar"><span>' + (500 + S.logExtra) + " lines loaded</span>" +
      (st === "run" ? '<button type="button" class="tr-btn" data-act="newlines">Check for New Lines</button>' : "") + '</div><pre class="tr-logpre" tabindex="0" aria-label="Stage log, latest lines">' + esc(shown.join("\n")) + '</pre><p class="tr-hint">Lines load in chunks of 500. Check for New Lines continues from where you left off.</p>', "closelog");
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
  function itemById(id) { return S.items.filter(function (i) { return i.id === id; })[0]; }
  function core(it) { return { title: it.title, state: it.state, who: it.who, desc: it.desc, links: it.links, atts: it.atts }; }
  function isDirty() { var it = itemById(S.edit); return !!it && JSON.stringify(S.draft) !== JSON.stringify(core(it)); }

  function viewItems() {
    var vis = visibleItems();
    var bar = '<div class="tr-bar wi"><label class="tr-search"><span class="visually-hidden">Search by title or ID</span><input id="tr-q" type="search" placeholder="Search title or ID, e.g. #4821" value="' + esc(S.q) + '"></label>' +
      select("who", "People", PEOPLE, S.filter.who) + select("type", "Types", TYPES, S.filter.type) + select("state", "States", STATES, S.filter.state) + "</div>";
    var heads = STATES.map(function (st) { return '<h3 class="tr-bh">' + st + "</h3>"; }).join("");
    var lane = '<button type="button" class="tr-lane" data-act="lane" aria-expanded="' + S.laneOpen + '"><span aria-hidden="true">' + (S.laneOpen ? "⌄" : "›") + "</span> Default swimlane</button>";
    var cols = !S.laneOpen ? "" : STATES.map(function (st) {
      var its = vis.filter(function (i) { return i.state === st; });
      var closed = st === "Closed";
      var cards = its.map(function (i) {
        return '<button type="button" class="tr-card ' + (S.sel === i.id ? "on" : "") + '" data-act="item" data-id="' + i.id + '" aria-pressed="' + (S.sel === i.id) + '"><span class="tr-chead"><small>#' + i.id + '</small><span class="tr-badge t-' + i.type.replace(/\s/g, "").toLowerCase() + '">' + esc(i.type) + "</span></span><strong>" + esc(i.title) + "</strong><small>" + esc(i.state) + "</small><em>" + esc(i.who) + "</em></button>";
      }).join("");
      var inner;
      if (closed && !S.closedOpen) inner = its.length ? '<button type="button" class="tr-closedcard" data-act="toggleClosed" aria-expanded="false"><span aria-hidden="true">✓</span> Closed (' + its.length + ")</button>" : "";
      else inner = cards + (closed && its.length ? '<button type="button" class="tr-closedcard" data-act="toggleClosed" aria-expanded="true">Hide closed items</button>' : "");
      return '<section class="tr-bcol" aria-label="' + st + '"><h3 class="tr-bname">' + st + '</h3><p class="tr-loaded">' + its.length + " loaded</p>" + inner + "</section>";
    }).join("");
    return bar + '<div class="tr-wi"><div class="tr-board">' + heads + lane + cols + "</div>" + inspector() + "</div>" + (S.edit !== null ? itemWin() : "");
  }

  function inspector() {
    var it = S.sel === null ? null : itemById(S.sel);
    if (!it) return '<aside class="tr-insp idle"><p class="tr-empty">Select a card to see its details. Double-click it to open it in its own window.</p></aside>';
    function row(k, v) { return '<div class="tr-irow"><span>' + k + "</span><b>" + esc(v) + "</b></div>"; }
    return '<aside class="tr-insp" aria-label="Item details"><h3>' + esc(it.title) + '</h3><div class="tr-icard">' + row("ID", it.id) + row("Revision", it.rev) + row("Type", it.type) + row("State", it.state) + row("Assignee", it.who) + row("Area", it.area) + row("Iteration", it.iter) +
      '</div><div class="tr-icard"><h4>Board position</h4>' + row("Column", it.state) + row("Swimlane", "Default swimlane") + row("Done", it.state === "Closed" ? "Yes" : "No") +
      '</div><button type="button" class="tr-btn primary" data-act="openwin" data-id="' + it.id + '">Open in Window</button></aside>';
  }

  function itemWin() {
    var it = itemById(S.edit), d = S.draft, dirty = isDirty(), server = S.serverRev[it.id] || it.rev, body;
    var tabs = seg("wtab", [["details", "Details"], ["attachments", "Attachments"], ["links", "Links"]], S.wtab, "Section");
    if (S.wtab === "details") {
      body = '<h4 class="tr-sech">Read-only Fields</h4><div class="tr-icard">' +
        [["ID", it.id], ["Revision", it.rev + (server !== it.rev ? " · server has " + server : "")], ["Type", it.type], ["Project", "Contoso"]].map(function (r) { return '<div class="tr-irow"><span>' + r[0] + "</span><b>" + esc(r[1]) + "</b></div>"; }).join("") + "</div>" +
        '<h4 class="tr-sech">Editable Fields</h4><div class="tr-icard form">' +
        '<label class="tr-f"><span>Title</span><input data-f="title" value="' + esc(d.title) + '"></label>' +
        '<label class="tr-f"><span>State</span><select data-f="state">' + STATES.map(function (s) { return "<option" + (s === d.state ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>" +
        '<div class="tr-f"><span>Assigned To</span><div class="tr-inline"><input data-f="who" value="' + esc(d.who === "Unassigned" ? "" : d.who) + '" aria-label="Assigned to" placeholder="Unassigned"><button type="button" class="tr-btn" data-act="unassign">Unassign</button></div><small>Use an account or email address.</small></div>' +
        '<label class="tr-f"><span>Description</span><textarea data-f="desc" rows="3">' + esc(d.desc) + "</textarea></label></div>";
    } else if (S.wtab === "attachments") {
      body = '<div class="tr-inline"><button type="button" class="tr-btn" data-act="upload">Upload</button><small>Up to 40 MB each. Nothing is uploaded in this preview.</small></div>' +
        (d.atts.length ? '<div class="tr-icard">' + d.atts.map(function (a, i) { return '<div class="tr-irow"><span>' + esc(a.name) + " · " + esc(a.size) + '</span><button type="button" class="tr-btn" data-act="rmatt" data-i="' + i + '">Remove</button></div>'; }).join("") + "</div>" : '<p class="tr-empty">No attachments.</p>');
    } else {
      body = '<div class="tr-inline"><label class="tr-f row"><span class="visually-hidden">Link type</span><select data-f="lt">' + LINK_TYPES.map(function (t) { return "<option" + (t === S.lt ? " selected" : "") + ">" + t + "</option>"; }).join("") + '</select></label>' +
        '<input class="grow" data-f="lid" placeholder="ID" aria-label="Work item ID" value="' + esc(S.lid) + '"><button type="button" class="tr-btn" data-act="addlink">Add</button></div>' +
        (d.links.length ? '<div class="tr-icard">' + d.links.map(function (l, i) { return '<div class="tr-irow"><span>' + esc(l.type) + " #" + l.id + '</span><span class="tr-inline"><button type="button" class="tr-btn" data-act="openlink" data-id="' + l.id + '">Open</button><button type="button" class="tr-btn" data-act="rmlink" data-i="' + i + '">Remove</button></span></div>'; }).join("") + "</div>" : '<p class="tr-empty">No links.</p>');
    }
    var foot = '<p class="tr-msg ' + (S.msg.indexOf("Conflict") === 0 ? "bad" : "") + '" role="status">' + esc(S.msg || (dirty ? "Unsaved changes. Attachments and link changes are staged until you save." : "No changes.")) + "</p>" +
      '<div class="tr-actions"><button type="button" class="tr-btn ghost" data-act="teammate">Simulate a teammate\'s edit</button><span class="grow"></span>' +
      '<button type="button" class="tr-btn primary" data-act="save"' + (dirty ? "" : " disabled") + '>Save</button><button type="button" class="tr-btn" data-act="reload">Reload</button><button type="button" class="tr-btn" data-act="browser">Browser</button></div>';
    return win("Work Item #" + it.id, '<h2 class="tr-wt">' + esc(d.title) + '</h2><p class="tr-wsub"><span>Type/ID</span> ' + esc(it.type) + " " + it.id + '</p><div class="tr-wtabs">' + tabs + "</div>" + body + foot, "closewin", "item");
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
    pipelines: "Pipelines: search the folders, filter My Runs, rename a run, open Graph Settings, collapse stages and open a stage log in its own window.",
    items: "Work Items: filter the board, search by ID, click a card for details and double-click it for its own window. Saving is explicit, and a teammate's change is caught before it is overwritten.",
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
    var ae = document.activeElement;
    var keep = ae && (ae.id === "tr-q" || ae.id === "tr-ps") ? { id: ae.id, pos: ae.selectionStart } : null;
    shell();
    if (S.rename) { var inp = $("#tr-rename-in"); if (inp) { inp.focus(); inp.select(); } }
    else if (keep) { var s = $("#" + keep.id); if (s) { s.focus(); try { s.setSelectionRange(keep.pos, keep.pos); } catch (err) {} } }
    else if (focus) { var el = $(focus); if (el) el.focus(); }
  }

  function openWin(id) {
    var it = itemById(id);
    S.sel = id; S.edit = id; S.draft = clone(core(it)); S.wtab = "details"; S.msg = ""; S.lid = "";
  }
  function closeWin() { S.edit = null; S.draft = null; S.msg = ""; }
  function syncSave() {
    var s = $('[data-act="save"]');
    if (s) s.disabled = !isDirty();
    var m = $(".tr-win .tr-msg");
    if (m && !S.msg) m.textContent = isDirty() ? "Unsaved changes. Attachments and link changes are staged until you save." : "No changes.";
  }

  // ---------- events ----------
  root.classList.add("tr-live");
  root.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b || !root.contains(b) || b.disabled) return;
    var a = b.getAttribute("data-act"), v = b.getAttribute("data-v"), id = b.getAttribute("data-id"), i = b.getAttribute("data-i"), cur = pipeline();
    var f = null, it;
    if (a === "tab") { S.tab = v; f = '[data-act="tab"][data-v="' + v + '"]'; }
    else if (a === "mine") { S.mine = !S.mine; var vis = allRuns(cur).filter(function (r) { return !S.mine || r.who === "You"; }); if (vis.length && vis.indexOf(curRun()) < 0) S.run = vis[0].id; }
    else if (a === "folder") S.folders[id] = !S.folders[id];
    else if (a === "pipeline") { S.pipeline = id; S.run = allRuns(pipeline())[0].id; S.logStage = null; S.logExtra = 0; S.rename = null; }
    else if (a === "run") { S.run = id; S.logStage = null; S.logExtra = 0; S.rename = null; }
    else if (a === "loadmore") { S.more[cur.id] = true; f = ".tr-runs .tr-run:nth-of-type(" + (cur.runs.length + 1) + ") .tr-run-main"; }
    else if (a === "refreshrun") S.updated = clock();
    else if (a === "gset") S.gset = !S.gset;
    else if (a === "view") S.view = v;
    else if (a === "layout") S.layout = v;
    else if (a === "expand") S.collapsed = {};
    else if (a === "collapse") S.collapsed = { 0: 1, 1: 1, 2: 1 };
    else if (a === "stage") { var n = +i; S.logStage = S.logStage === n ? null : n; S.logExtra = 0; f = ".tr-win .tr-wclose"; }
    else if (a === "fold") S.collapsed[+i] = !S.collapsed[+i];
    else if (a === "closelog") { S.logStage = null; S.logExtra = 0; f = '[data-act="stage"]'; }
    else if (a === "newlines") { S.logExtra += 3; f = '[data-act="newlines"]'; }
    else if (a === "rename") { S.rename = runKey(cur, allRuns(cur).filter(function (r) { return r.id === id; })[0]); }
    else if (a === "lane") S.laneOpen = !S.laneOpen;
    else if (a === "toggleClosed") S.closedOpen = !S.closedOpen;
    else if (a === "item") { S.sel = +id; }
    else if (a === "openwin") { openWin(+id); f = ".tr-win .tr-wclose"; }
    else if (a === "closewin") { var back = S.edit; closeWin(); f = '[data-act="item"][data-id="' + back + '"]'; }
    else if (a === "wtab") { S.wtab = v; S.msg = ""; }
    else if (a === "unassign") { S.draft.who = "Unassigned"; S.msg = ""; f = '[data-f="who"]'; }
    else if (a === "upload") { S.draft.atts.push({ name: "capture-" + (S.draft.atts.length + 1) + ".png", size: (120 + S.draft.atts.length * 37) + " KB" }); S.msg = ""; }
    else if (a === "rmatt") { S.draft.atts.splice(+i, 1); S.msg = ""; }
    else if (a === "addlink") {
      var lid = parseInt(String(S.lid).replace("#", ""), 10);
      if (!lid) S.msg = "Enter a work item ID, for example 4823.";
      else { S.draft.links.push({ type: S.lt, id: lid }); S.lid = ""; S.msg = ""; f = '[data-f="lid"]'; }
    }
    else if (a === "rmlink") { S.draft.links.splice(+i, 1); S.msg = ""; }
    else if (a === "openlink") {
      var tgt = itemById(+id);
      if (tgt) { if (isDirty()) S.msg = "Save or reload this item before opening another."; else { openWin(tgt.id); f = ".tr-win .tr-wclose"; } }
      else S.msg = "Item #" + id + " is outside this sample board.";
    }
    else if (a === "reload") { it = itemById(S.edit); it.rev = S.serverRev[it.id] || it.rev; S.draft = clone(core(it)); S.msg = "Loaded revision " + it.rev + "."; }
    else if (a === "browser") S.msg = "This opens the item in Azure DevOps. It is not available in the preview.";
    else if (a === "teammate") { it = itemById(S.edit); S.serverRev[it.id] = (S.serverRev[it.id] || it.rev) + 1; S.msg = "A teammate saved a change on the server."; }
    else if (a === "save") {
      it = itemById(S.edit);
      var srv = S.serverRev[it.id] || it.rev;
      if (srv !== it.rev) S.msg = "Conflict: this item changed on the server (revision " + it.rev + " to " + srv + "). Reload to get the latest revision.";
      else {
        var d = S.draft;
        it.title = (d.title || "").trim() || it.title; it.state = d.state; it.who = (d.who || "").trim() || "Unassigned"; it.desc = d.desc; it.links = clone(d.links); it.atts = clone(d.atts);
        it.rev += 1; S.serverRev[it.id] = it.rev; S.draft = clone(core(it)); S.msg = "Saved as revision " + it.rev + ".";
      }
    }
    else if (a === "refresh") S.age = 0;
    else if (a === "profile") { S.profile = +id; }
    else if (a === "addprofile") { var c = PALETTE[(S.profiles.length - 3) % PALETTE.length]; S.profiles.push({ name: "Profile " + (S.profiles.length + 1), org: "contoso", color: c }); S.profile = S.profiles.length - 1; }
    else return;
    render(f || sameBtn(b));
  });
  function sameBtn(b) {
    var a = b.getAttribute("data-act"), s = '[data-act="' + a + '"]';
    ["data-v", "data-id", "data-i"].forEach(function (k) { if (b.getAttribute(k) !== null) s += "[" + k + '="' + b.getAttribute(k) + '"]'; });
    return s;
  }
  root.addEventListener("dblclick", function (e) {
    var b = e.target.closest('[data-act="item"]');
    if (!b || !root.contains(b)) return;
    openWin(+b.getAttribute("data-id"));
    render(".tr-win .tr-wclose");
  });
  root.addEventListener("submit", function (e) {
    if (e.target.getAttribute("data-form") !== "rename") return;
    e.preventDefault();
    var val = $("#tr-rename-in").value.trim(), key = S.rename;
    if (val) S.names[key] = val; else delete S.names[key];
    S.rename = null;
    render();
  });
  root.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (S.rename) { S.rename = null; render(); }
    else if (S.edit !== null) { var back = S.edit; closeWin(); render('[data-act="item"][data-id="' + back + '"]'); }
    else if (S.logStage !== null) { S.logStage = null; S.logExtra = 0; render('[data-act="stage"]'); }
  });
  root.addEventListener("input", function (e) {
    var t = e.target, f = t.getAttribute("data-f");
    if (t.id === "tr-q") { S.q = t.value; render(); }
    else if (t.id === "tr-ps") { S.ps = t.value; render(); }
    else if (f === "title" || f === "desc") { S.draft[f] = t.value; S.msg = ""; syncSave(); }
    else if (f === "who") { S.draft.who = t.value.trim() || "Unassigned"; S.msg = ""; syncSave(); }
    else if (f === "lid") S.lid = t.value;
  });
  root.addEventListener("change", function (e) {
    var t = e.target, sel = t.getAttribute("data-sel"), f = t.getAttribute("data-f"), pin = t.getAttribute("data-pin");
    if (sel) { S.filter[sel] = t.value; render('[data-sel="' + sel + '"]'); }
    else if (f === "state") { S.draft.state = t.value; S.msg = ""; render('[data-f="state"]'); }
    else if (f === "lt") S.lt = t.value;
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
