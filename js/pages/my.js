// ===== My page: my attendance, leave balance, my roster =====
// v8: shows every IN–OUT session of a day + hours
function mySess(ss) { return (ss || []).map(s => (s.in ? s.in.slice(0, 5) : '?') + '–' + (s.out ? s.out.slice(0, 5) : '…')).join(', '); }
const My = {
  month: null,
  load() {
    if (!My.month) My.month = todayISO().slice(0, 7);
    $('myMonth').value = My.month;
    show(t('loading'));
    api('myData', { month: My.month }).then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      const s = res.summary;
      $('myTiles').innerHTML = [['st_present', s.present], ['st_late', s.late], ['st_absent', s.absent], ['st_leave', s.leave], ['st_off', s.off], ['noOut', s.missingOut], ['hoursLbl', s.hours]]
        .map(x => '<div class="tile"><b>' + x[1] + '</b><span>' + esc(t(x[0])) + '</span></div>').join('');
      $('myTable').innerHTML = '<tr><th>' + t('date') + '</th><th>' + t('shift') + '</th><th>IN – OUT</th><th>' + t('hoursLbl') + '</th><th>' + t('status') + '</th></tr>' +
        s.days.slice().reverse().map(d => '<tr><td>' + d.date + ' ' + dayName(d.date) + '</td><td>' + esc(d.shift) + '</td><td>' + mySess(d.sessions) + '</td><td>' + (d.hours || '') +
          '</td><td>' + statusTag(d.status, d.leaveType) + (d.lateMin ? ' <span class="muted">+' + d.lateMin + 'm</span>' : '') + '</td></tr>').join('');
      $('myBal').innerHTML = '<tr><th>' + t('type') + '</th><th>' + t('entitled') + '</th><th>' + t('taken') + '</th><th>' + t('ls_Pending') + '</th><th>' + t('remaining') + '</th></tr>' +
        res.balances.map(b => '<tr><td>' + esc(b.type) + '</td><td>' + (b.quota || '∞') + '</td><td>' + b.used + '</td><td>' + b.pending +
          '</td><td><b>' + (b.left == null ? '∞' : b.left) + '</b></td></tr>').join('');
      $('myRoster').innerHTML = res.upcoming.length
        ? '<tr><th>' + t('date') + '</th><th>' + t('shift') + '</th><th>' + t('time') + '</th></tr>' +
          res.upcoming.map(u => '<tr><td>' + u.date + ' ' + dayName(u.date) + '</td><td>' + esc(u.shift) + '</td><td>' + u.time + '</td></tr>').join('')
        : '<tr><td class="muted">' + esc(t('noRosterYet')) + '</td></tr>';
    }).catch(() => { });
  },
  changeMonth(v) { My.month = v; My.load(); }
};

registerPage({
  id: 'my', order: 2, level: 1, icon: '📅', label: 'nav_my',
  strings: {
    en: { nav_my: 'My', myAttendance: 'My Attendance', myLeaveBal: 'Leave Balance (this year)', myRoster: 'My Roster (next 14 days)',
          noOut: 'No OUT', hoursLbl: 'Hours', entitled: 'Entitled', taken: 'Taken', remaining: 'Remaining', noRosterYet: 'The roster has not been added yet.' },
    si: { nav_my: 'මගේ', myAttendance: 'මගේ පැමිණීම', myLeaveBal: 'නිවාඩු ශේෂය (මෙම වසර)', myRoster: 'මගේ රොස්ටරය (ඉදිරි දින 14)',
          noOut: 'OUT නැති', hoursLbl: 'පැය', entitled: 'හිමි', taken: 'ගත්', remaining: 'ඉතිරි', noRosterYet: 'රොස්ටරය තවම ඇතුළත් කර නැත.' }
  },
  html: () => `
    <div class="card">
      <h2>${esc(t('myAttendance'))}</h2>
      <label>${esc(t('month'))}</label><input type="month" id="myMonth" onchange="My.changeMonth(this.value)">
      <div class="tiles" id="myTiles"></div>
      <div class="tablewrap"><table id="myTable"></table></div>
    </div>
    <div class="card"><h2>${esc(t('myLeaveBal'))}</h2><div class="tablewrap"><table id="myBal"></table></div></div>
    <div class="card"><h2>${esc(t('myRoster'))}</h2><div class="tablewrap"><table id="myRoster"></table></div></div>`,
  load: My.load
});
