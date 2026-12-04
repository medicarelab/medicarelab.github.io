// ===== Overtime page (NEW MODULE) =====
// Staff: see own worked hours + overtime. Manager: approve / reject everyone's overtime. Admin: monthly hours setting.
const Overtime = {
  month: null, data: null,

  fmtH(h) {
    if (h == null || h === '') return '-';
    const m = Math.round(Number(h) * 60);
    return Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '');
  },

  defaultMonth() { // last month, because overtime is approved after the month ends
    const d = new Date(todayISO().slice(0, 7) + '-01T00:00:00Z');
    d.setUTCMonth(d.getUTCMonth() - 1);
    return d.toISOString().slice(0, 7);
  },

  load() {
    if (!Overtime.month) Overtime.month = Overtime.defaultMonth();
    $('otMonth').value = Overtime.month;
    show(t('loading'));
    api('otData', { month: Overtime.month }).then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      Overtime.data = res;
      $('otNote').innerHTML = res.monthEnded ? '' : '<div class="item warn">⏳ ' + esc(t('otInProgress')) + '</div>';
      const r0 = res.rows[0];
      $('otRequired').textContent = r0 ? Overtime.fmtH(r0.required) : '-';
      let h = '<tr><th>' + t('name') + '</th><th>' + t('otWorked') + '</th><th>' + t('otOT') + '</th><th>' + t('otApprovedH') + '</th><th>' + t('status') + '</th>' +
        (res.isManager ? '<th></th>' : '') + '</tr>';
      res.rows.forEach((r, i) => {
        h += '<tr><td><b>' + esc(r.name) + '</b>' + (r.missingOut ? '<div class="muted">⚠️ ' + esc(t('otMissingOut', { n: r.missingOut })) + '</div>' : '') + '</td>' +
          '<td>' + Overtime.fmtH(r.worked) + '</td><td><b>' + Overtime.fmtH(r.calc) + '</b></td>' +
          '<td>' + (r.approved != null ? Overtime.fmtH(r.approved) : '-') + '</td>' +
          '<td>' + Overtime.statusTag(r.status) + (r.decidedBy ? '<div class="muted">' + esc(r.decidedBy) + '</div>' : '') + '</td>';
        if (res.isManager) {
          h += '<td>' + (r.canDecide
            ? '<div class="row"><input type="number" id="otH' + i + '" min="0" max="' + r.calc + '" step="0.25" value="' + (r.approved != null ? r.approved : r.calc) + '" style="width:80px">' +
              '<button class="btn green sm" onclick="Overtime.decide(' + i + ',\'Approved\',this)">✔</button>' +
              '<button class="btn red sm" onclick="Overtime.decide(' + i + ',\'Rejected\',this)">✖</button></div>'
            : '') + '</td>';
        }
        h += '</tr>';
      });
      $('otTable').innerHTML = h;
      if (res.settings) {
        $('otAdmin').classList.remove('hide');
        $('otHours').value = res.settings.MONTHLY_HOURS;
        $('otSeeAll').checked = !!res.settings.STAFF_SEE_ALL;
      }
    }).catch(() => { });
  },

  statusTag(s) {
    const cls = { Approved: 'l-Approved', Rejected: 'l-Rejected', Pending: 'l-Pending', None: 's-none' }[s] || 's-none';
    return '<span class="tag ' + cls + '">' + esc(s === 'None' ? t('otNone') : t('ls_' + s)) + '</span>';
  },

  changeMonth(v) { if (v) { Overtime.month = v; Overtime.load(); } },

  decide(i, decision, btn) {
    const r = Overtime.data.rows[i];
    btn.disabled = true; show(t('saving'));
    api('decideOT', { month: Overtime.month, email: r.email, decision: decision, hours: $('otH' + i).value })
      .then(res => { show(res.msg, res.ok ? 'ok' : 'err'); Overtime.load(); })
      .catch(() => { btn.disabled = false; });
  },

  saveConfig() {
    $('otCfgSave').disabled = true; show(t('saving'));
    api('saveOTConfig', { monthlyHours: $('otHours').value, staffSeeAll: $('otSeeAll').checked })
      .then(res => { $('otCfgSave').disabled = false; show(res.msg, res.ok ? 'ok' : 'err'); if (res.ok) Overtime.load(); })
      .catch(() => { $('otCfgSave').disabled = false; });
  }
};

registerPage({
  id: 'overtime', order: 5.5, level: 1, icon: '⏱️', label: 'nav_overtime',
  strings: {
    en: { nav_overtime: 'Overtime', otTitle: 'Overtime', otRequiredLbl: 'Required hours per month:', otWorked: 'Worked', otOT: 'Overtime',
          otApprovedH: 'Approved', otNone: 'No OT', otMissingOut: '{n} day(s) without OUT (0 hours counted)',
          otInProgress: 'This month is not finished yet. Overtime can be approved after the month ends.',
          otHelp: 'Worked hours = OUT time − IN time for each day. Overtime = worked hours − required hours.',
          otSettings: '⚙️ Overtime settings (Admin)', otHoursLbl: 'Required working hours per month',
          otSeeAllLbl: 'All staff can see the Month View (everyone’s attendance)', otSaveCfg: '💾 Save' },
    si: { nav_overtime: 'අතිකාල', otTitle: 'අතිකාල (OT)', otRequiredLbl: 'මාසයකට අවශ්‍ය පැය:', otWorked: 'වැඩ කළ', otOT: 'අතිකාල',
          otApprovedH: 'අනුමත', otNone: 'OT නැත', otMissingOut: 'OUT නැති දින {n} (පැය 0 ලෙස ගණන් කෙරේ)',
          otInProgress: 'මෙම මාසය තවම අවසන් නැත. මාසය අවසන් වූ පසු අතිකාලය අනුමත කළ හැක.',
          otHelp: 'වැඩ කළ පැය = එක් එක් දිනයේ OUT වේලාව − IN වේලාව. අතිකාල = වැඩ කළ පැය − අවශ්‍ය පැය.',
          otSettings: '⚙️ අතිකාල සැකසුම් (පරිපාලක)', otHoursLbl: 'මාසයකට අවශ්‍ය වැඩ පැය',
          otSeeAllLbl: 'සියලු සේවකයින්ට මාසික දසුන (සියල්ලන්ගේ පැමිණීම) බැලිය හැක', otSaveCfg: '💾 සුරකින්න' }
  },
  html: () => `
    <style>.warn{background:#fff4d6;border-color:#f0d58a}</style>
    <div class="card">
      <h2>${esc(t('otTitle'))}</h2>
      <label>${esc(t('month'))}</label><input type="month" id="otMonth" onchange="Overtime.changeMonth(this.value)">
      <p>${esc(t('otRequiredLbl'))} <b id="otRequired">-</b></p>
      <div id="otNote"></div>
      <div class="tablewrap"><table id="otTable"></table></div>
      <p class="muted">${esc(t('otHelp'))}</p>
    </div>
    <div class="card hide" id="otAdmin">
      <h2>${esc(t('otSettings'))}</h2>
      <label>${esc(t('otHoursLbl'))}</label><input type="number" id="otHours" min="1" max="400">
      <label class="check"><input type="checkbox" id="otSeeAll"> ${esc(t('otSeeAllLbl'))}</label>
      <button class="btn blue full" id="otCfgSave" onclick="Overtime.saveConfig()">${esc(t('otSaveCfg'))}</button>
    </div>`,
  load: Overtime.load
});
