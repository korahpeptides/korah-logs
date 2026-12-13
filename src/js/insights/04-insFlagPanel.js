
function insFlagPanel(flags, notes) {
  var by = {};
  (notes || []).forEach(function (n) {
    if (n && n.id) by[String(n.id).trim().toUpperCase()] = n.explanation;
  });
  if (!flags.length)
    return htmlEl(
      '<div class="panel"><h2>Flagged</h2><div class="pbody"><p class="muted" style="margin:0">Nothing flagged: labs in range, no rising home readings, no off-schedule doses.</p></div></div>',
    );
  return htmlEl(
    '<div class="panel"><h2>Flagged<span class="tiny muted">picked by the app from your data, explained by Claude</span></h2><div class="pbody stack" style="gap:12px">' +
      flags
        .map(function (f) {
          var x = f.note || by[f.id],
            s = INS_SEV[f.sev] || INS_SEV.low;
          return (
            '<div class="ins-rec" data-p="' +
            (f.sev === "high" ? "high" : f.sev === "low" ? "low" : "medium") +
            '"><div class="spread"><b>' +
            esc(f.text) +
            '</b><span class="pill ' +
            s[1] +
            '">' +
            s[0] +
            "</span></div>" +
            (x
              ? '<p class="muted" style="margin:4px 0 0">' + esc(x) + "</p>"
              : '<p class="tiny" style="margin:4px 0 0;color:var(--due)">Claude did not explain this one. Press Write again.</p>') +
            "</div>"
          );
        })
        .join("") +
      "</div></div>",
  );
}
function insDetail(rep) {
  try {
    return insDetail0(rep);
  } catch (e) {
    console.error(e);
    var el = htmlEl(
      '<div class="stack"><div class="head"><div><button class="btn ghost sm" id="ind-back">‹ All reports</button><h1>Could not show this report</h1>' +
        "<p>" +
        esc(e.message || String(e)) +
        '</p></div></div><div class="panel"><div class="pbody"><p class="tiny muted" style="margin:0 0 8px">What Claude sent:</p>' +
        '<pre style="white-space:pre-wrap;font-size:12px;margin:0">' +
        esc(JSON.stringify(rep.ai, null, 2)) +
        "</pre></div></div></div>",
    );
    el.querySelector("#ind-back").addEventListener("click", function () {
      ui.insOpen = null;
      redrawPage();
    });
    return el;
  }
}
function insDetail0(rep) {
  var a = insFix(rep.ai),
    el = htmlEl('<div class="stack ins-detail"></div>');
  el.appendChild(
    htmlEl(
      '<div class="head"><div><button class="btn ghost sm" id="ind-back" style="margin-bottom:8px">‹ All reports</button>' +
        "<h1>" +
        esc(rep.kind === "lab" ? "Labs: draw of " + fullDate(rep.end) : insRange(rep.start, rep.end)) +
        "</h1>" +
        "<p>Written " +
        esc(fullDate(isoDate(new Date(rep.created)))) +
        (rep.model ? " by " + esc(rep.model) : "") +
        "</p></div>" +
        '<div class="row"><button class="btn ghost" id="ind-again">Write again</button><button class="btn danger" id="ind-del">Delete</button></div></div>',
    ),
  );
  el.querySelector("#ind-back").addEventListener("click", function () {
    ui.insOpen = null;
    redrawPage();
  });
  el.querySelector("#ind-again").addEventListener("click", function () {
    rep.kind === "lab" ? insLabForm(rep) : insProtoForm(rep);
  });
  var del = el.querySelector("#ind-del");
  del.addEventListener("click", function () {
    if (del.dataset.sure !== "1") {
      del.dataset.sure = "1";
      del.textContent = "Press again to delete";
      return;
    }
    appData.insights = appData.insights.filter(function (x) {
      return x.id !== rep.id;
    });
    ui.insOpen = null;
    saveData();
    redrawPage();
    toast("Report deleted.");
  });
  el.appendChild(
    htmlEl(
      '<div class="panel"><div class="pbody"><div class="spread" style="align-items:flex-start;margin-bottom:8px"><b class="ins-head">' +
        esc(a.headline || "") +
        "</b>" +
        insPill(rep.rating || a.rating, INS_RATING) +
        "</div>" +
        '<p style="margin:0">' +
        esc(a.summary || "") +
        "</p>" +
        (rep.kind === "protocol" && rep.stats.pct !== null
          ? '<div style="margin-top:14px"><div class="big-read">' +
            rep.stats.pct +
            "%<small> of scheduled doses logged · " +
            rep.stats.taken +
            " of " +
            rep.stats.sched +
            "</small></div>" +
            '<div class="bar ' +
            insBarCls(rep.stats.pct) +
            '" style="margin-top:8px"><i style="width:' +
            rep.stats.pct +
            '%"></i></div></div>'
          : "") +
        (rep.kind === "lab"
          ? '<p class="tiny muted" style="margin:10px 0 0">' +
            rep.stats.markers +
            " markers on this draw · " +
            rep.stats.flagged +
            " flagged · compared with " +
            (rep.stats.draws - 1) +
            " earlier draw" +
            (rep.stats.draws === 2 ? "" : "s") +
            "</p>"
          : "") +
        (rep.ratingWhy
          ? '<p class="tiny muted" style="margin:10px 0 0">Rating set by the app: ' +
            esc(rep.ratingWhy) +
            "</p>"
          : "") +
        "</div></div>",
    ),
  );
  if (rep.flags) el.appendChild(insFlagPanel(rep.flags, a.flag_notes));

  if (rep.kind === "protocol") {
    var byName = {};
    (rep.stats.rows || []).forEach(function (x) {
      byName[x.name.toLowerCase()] = x;
    });
    var grid = htmlEl('<div class="grid2"></div>');
    (rep.guides || a.compounds || []).forEach(function (cmp) {
      var st0 = byName[String(cmp.name).toLowerCase()] || null;
      grid.appendChild(
        htmlEl(
          '<div class="panel"><div class="pbody">' +
            '<div class="spread" style="margin-bottom:2px"><b style="font-size:17px">' +
            esc(cmp.name) +
            '</b><span class="pill ins-st-' +
            esc(cmp.stage) +
            '">' +
            esc(INS_STAGE[cmp.stage] || cmp.stage) +
            "</span></div>" +
            (st0
              ? '<div class="tiny muted" style="margin-bottom:10px">' +
                (st0.week ? "Week " + st0.week + " · " : "") +
                esc(st0.dose) +
                " · " +
                esc(st0.schedule) +
                "</div>" +
                (st0.sched
                  ? '<div class="spread tiny" style="margin-bottom:4px"><span class="muted">Logged</span><b class="mono">' +
                    st0.taken +
                    " of " +
                    st0.sched +
                    " · " +
                    st0.pct +
                    '%</b></div><div class="bar ' +
                    insBarCls(st0.pct) +
                    '" style="margin-bottom:12px"><i style="width:' +
                    st0.pct +
                    '%"></i></div>'
                  : "")
              : "") +
            (cmp.expect
              ? '<p style="margin:0 0 10px">' + esc(cmp.expect) + "</p>"
              : '<p class="tiny" style="margin:0 0 10px;color:var(--due)">No write-up for this compound yet. Press Write again.</p>') +
            ((cmp.watch || []).length
              ? '<div class="eyebrow" style="margin:0 0 6px">Watch for</div><div class="ins-watch">' +
                cmp.watch
                  .map(function (w) {
                    return '<span class="pill">' + esc(w) + "</span>";
                  })
                  .join("") +
                "</div>"
              : "") +
            (cmp.tip ? '<div class="ins-tip"><span>✦</span><span>' + esc(cmp.tip) + "</span></div>" : "") +
            "</div></div>",
        ),
      );
    });
    if (grid.children.length) {
      el.appendChild(htmlEl('<div class="eyebrow" style="margin:4px 0 -6px">Each compound</div>'));
      el.appendChild(grid);
    }
    if ((a.interactions || []).length) el.appendChild(htmlEl(insNotes("Overlaps in the stack", a.interactions)));
    if ((a.lab_notes || []).length) el.appendChild(htmlEl(insNotes("Your labs and this stack", a.lab_notes)));
    if ((a.recommendations || []).length) el.appendChild(htmlEl(insRecs(a.recommendations)));
  } else {
    if ((a.findings || []).length)
      el.appendChild(
        htmlEl(
          '<div class="panel"><h2>Findings</h2><div class="pbody stack" style="gap:12px">' +
            a.findings
              .map(function (f) {
                return (
                  '<div><div class="spread"><b>' +
                  esc(f.test) +
                  "</b>" +
                  insPill(f.status, INS_STATUS) +
                  '</div><p class="muted" style="margin:3px 0 0">' +
                  esc(f.detail) +
                  "</p></div>"
                );
              })
              .join("") +
            "</div></div>",
        ),
      );
    if ((a.observations || []).length) el.appendChild(htmlEl(insNotes("Observations", a.observations)));
    if ((a.recommendations || []).length) el.appendChild(htmlEl(insRecs(a.recommendations)));
    if ((a.clinician_questions || []).length)
      el.appendChild(
        htmlEl(
          '<div class="panel"><h2>Questions for your clinician</h2><div class="pbody"><ol style="margin:0;padding-left:20px">' +
            a.clinician_questions
              .map(function (q) {
                return '<li style="padding:3px 0">' + esc(q) + "</li>";
              })
              .join("") +
            "</ol></div></div>",
        ),
      );
  }
  el.appendChild(
    htmlEl(
      '<p class="tiny muted" style="margin:0">Written by AI from your own log. It can misread or miss things, so check anything surprising against your records. A log, not medical advice.</p>',
    ),
  );
  return el;
}
