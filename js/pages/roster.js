// ===== Roster page: weekly roster (edit: Manager+) =====
const Roster = {
  start: null, data: null,

  weekStart(d) { const wd = (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7; return addDaysISO(d, -wd); },

  load() {
    if (!Roster.start) Roster.start = Roster.weekStart(todayISO());
    $('rsStart').value = Roster.start;
    show(t('loading'));
    api('roster', { start: Roster.start }).then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      Roster.data = res;
      Roster.render(res.cells);
      $('rsEdit').classList.toggle('hide', !res.canEdit);
    }).catch(() => { });
  },

  move(n) { Roster.start = addDaysISO(Roster.start, n); Roster.load(); },
  setStart(v) { if (v) { Roster.start = v; Roster.load(); } },

  render(cells) {
    const r = Roster.data;
    let h = '<tr><th>' + t('name') + '</th>' + r.dates.map(d => '<th>' + dayName(d) + '<br><span class="muted">' + d.slice(5) + '</span></th>').join('') + '</tr>';
    r.staff.forEach(s => {
      h += '<tr><td><b>' + esc(s.name) + '</b></td>';
      r.dates.forEach(d => {
        const v = cells[d + '|' + s.email] || '';
        if (r.canEdit) {
          h += '<td><select data-date="' + d + '" data-email="' + esc(s.email) + '"><option value=""></option>' +
            r.shifts.map(x => '<option' + (x === v ? ' selected' : '') + ' value="' + esc(x) + '">' + esc(x) + '</option>').join('') + '</select></td>';
        } else {
          h += '<td' + (s.email === me.email ? ' class="mine"' : '') + '>' + esc(v) + '</td>';
        }
      });
      h += '</tr>';
    });
    $('rsTable').innerHTML = h;
  },

  save() {
    const entries = Array.from(document.querySelectorAll('#rsTable select'))
      .map(s => ({ date: s.dataset.date, email: s.dataset.email, shift: s.value }));
    $('rsSave').disabled = true; show(t('saving'));
    api('saveRoster', { entries: entries }).then(res => { $('rsSave').disabled = false; show(res.msg, res.ok ? 'ok' : 'err'); })
      .catch(() => { $('rsSave').disabled = false; });
  },

  copyPrev() {
    show(t('loading'));
    api('roster', { start: addDaysISO(Roster.start, -7) }).then(res => {
      if (!res.ok) return show(res.msg, 'err');
      const cells = {};
      Object.keys(res.cells).forEach(k => { const p = k.split('|'); cells[addDaysISO(p[0], 7) + '|' + p[1]] = res.cells[k]; });
      Roster.render(cells);
      show(t('copiedPressSave'), 'ok');
    }).catch(() => { });
  }
};

registerPage({
  id: 'roster', order: 4, level: 1, icon: '🗓️', label: 'nav_roster',
  strings: {
    en: { nav_roster: 'Roster', roster: 'Roster', prevWeek: '◀ Previous week', nextWeek: 'Next week ▶', saveRoster: '💾 Save roster',
          copyPrev: '↻ Copy last week', copiedPressSave: 'Copied. Press "Save roster" if it looks right.' },
    si: { nav_roster: 'රොස්ටරය', roster: 'රොස්ටරය', prevWeek: '◀ පෙර සතිය', nextWeek: 'ඊළඟ සතිය ▶', saveRoster: '💾 රොස්ටරය සුරකින්න',
          copyPrev: '↻ පෙර සතිය පිටපත් කරන්න', copiedPressSave: 'පිටපත් කළා. නිවැරදි නම් "රොස්ටරය සුරකින්න" ඔබන්න.' }
  },
  html: () => `
    <div class="card">
      <h2>${esc(t('roster'))}</h2>
      <div class="row">
        <button class="btn grey sm" onclick="Roster.move(-7)">${esc(t('prevWeek'))}</button>
        <input type="date" id="rsStart" style="width:auto" onchange="Roster.setStart(this.value)">
        <button class="btn grey sm" onclick="Roster.move(7)">${esc(t('nextWeek'))}</button>
      </div>
      <div class="tablewrap" style="margin-top:12px"><table id="rsTable"></table></div>
      <div id="rsEdit" class="hide">
        <button class="btn blue full" id="rsSave" onclick="Roster.save()">${esc(t('saveRoster'))}</button>
        <button class="btn grey sm" style="margin-top:8px" onclick="Roster.copyPrev()">${esc(t('copyPrev'))}</button>
      </div>
    </div>`,
  load: Roster.load
});
