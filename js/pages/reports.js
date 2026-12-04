// ===== Reports page: monthly attendance summary (Manager+) =====
// v8: shows every IN–OUT session of a day + hours
function rpSess(ss) { return (ss || []).map(s => (s.in ? s.in.slice(0, 5) : '?') + '–' + (s.out ? s.out.slice(0, 5) : '…')).join(', '); }
const Reports = {
  month: null, data: null,
  load() {
    if (!Reports.month) Reports.month = todayISO().slice(0, 7);
    $('rpMonth').value = Reports.month;
    show(t('loading'));
    api('report', { month: Reports.month }).then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      Reports.data = res;
      $('rpTable').innerHTML = '<tr><th>' + t('name') + '</th><th>' + t('st_present') + '</th><th>' + t('st_late') + '</th><th>' + t('st_absent') +
        '</th><th>' + t('st_leave') + '</th><th>' + t('st_off') + '</th><th>' + t('noOut') + '</th><th>' + t('hoursLbl') + '</th></tr>' +
        res.rows.map((r, i) => '<tr class="clickrow" onclick="Reports.detail(' + i + ')"><td><b>' + esc(r.name) + '</b></td><td>' + r.present + '</td><td>' + r.late +
          '</td><td>' + (r.absent ? '<b class="redtxt">' + r.absent + '</b>' : 0) + '</td><td>' + r.leave + '</td><td>' + r.off + '</td><td>' + r.missingOut + '</td><td><b>' + (r.hours || 0) + '</b></td></tr>').join('');
    }).catch(() => { });
  },
  changeMonth(v) { Reports.month = v; Reports.load(); },
  detail(i) {
    const r = Reports.data.rows[i];
    $('rpDetailTitle').textContent = r.name + ' — ' + Reports.data.month;
    $('rpDetail').innerHTML = '<tr><th>' + t('date') + '</th><th>' + t('shift') + '</th><th>IN – OUT</th><th>' + t('hoursLbl') + '</th><th>' + t('status') + '</th></tr>' +
      r.days.map(d => '<tr><td>' + d.date + ' ' + dayName(d.date) + '</td><td>' + esc(d.shift) + '</td><td>' + rpSess(d.sessions) + '</td><td>' + (d.hours || '') + '</td><td>' +
        statusTag(d.status, d.leaveType) + (d.lateMin ? ' <span class="muted">+' + d.lateMin + 'm</span>' : '') + '</td></tr>').join('');
    $('rpDetailCard').classList.remove('hide');
    $('rpDetailCard').scrollIntoView({ behavior: 'smooth' });
  }
};

registerPage({
  id: 'report', order: 6, level: 2, icon: '📊', label: 'nav_report',
  strings: {
    en: { nav_report: 'Reports', attReport: 'Attendance Report', clickForDetail: 'Tap a name to see day-by-day details.', noOut: 'No OUT', hoursLbl: 'Hours' },
    si: { nav_report: 'වාර්තා', attReport: 'පැමිණීම් වාර්තාව', clickForDetail: 'දිනෙන් දින විස්තර බැලීමට නමක් ඔබන්න.', noOut: 'OUT නැති', hoursLbl: 'පැය' }
  },
  html: () => `
    <div class="card">
      <h2>${esc(t('attReport'))}</h2>
      <label>${esc(t('month'))}</label><input type="month" id="rpMonth" onchange="Reports.changeMonth(this.value)">
      <p class="muted">${esc(t('clickForDetail'))}</p>
      <div class="tablewrap"><table id="rpTable"></table></div>
    </div>
    <div class="card hide" id="rpDetailCard"><h2 id="rpDetailTitle"></h2><div class="tablewrap"><table id="rpDetail"></table></div></div>`,
  load: Reports.load
});
