// ===== Month View page: all staff, every day of the selected month =====
// v8: shows every IN–OUT session of a day
function mvSess(ss) { return (ss || []).map(s => (s.in ? s.in.slice(0, 5) : '?') + '–' + (s.out ? s.out.slice(0, 5) : '…')).join(', '); }
const MonthView = {
  month: null, data: null,

  SYM: { present: '✓', late: 'L', absent: '✗', leave: 'Lv', off: 'Off', notyet: '·', none: '' },

  load() {
    if (!MonthView.month) MonthView.month = todayISO().slice(0, 7);
    $('mvMonth').value = MonthView.month;
    show(t('loading'));
    api('monthGrid', { month: MonthView.month }).then(res => {
      if (!res.ok) { $('mvTable').innerHTML = '<tr><td class="muted">' + esc(res.msg) + '</td></tr>'; return show(res.msg, 'err'); }
      show('');
      MonthView.data = res;
      let h = '<tr><th class="mv-name">' + t('name') + '</th>' +
        res.dates.map(d => '<th class="mv-day' + (d === res.today ? ' mv-today' : '') + '">' + Number(d.slice(8)) + '<br><span>' + dayName(d) + '</span></th>').join('') +
        '<th>' + t('st_present') + '</th><th>' + t('st_late') + '</th><th>' + t('st_absent') + '</th><th>' + t('st_leave') +
        '</th><th>' + t('mvHours') + '</th><th>' + t('mvOT') + '</th></tr>';
      res.rows.forEach((r, ri) => {
        h += '<tr><td class="mv-name"><b>' + esc(r.name) + '</b></td>';
        res.dates.forEach(d => {
          const c = r.cells[d];
          if (!c) { h += '<td class="mv-cell"></td>'; return; }
          h += '<td class="mv-cell s-' + c.s + '" onclick="MonthView.info(' + ri + ',\'' + d + '\')">' + MonthView.SYM[c.s] +
            (c.h ? '<small>' + c.h + '</small>' : '') + '</td>';
        });
        h += '<td>' + r.present + '</td><td>' + r.late + '</td><td>' + (r.absent ? '<b class="redtxt">' + r.absent + '</b>' : 0) + '</td><td>' + r.leave +
          '</td><td><b>' + r.worked + '</b></td><td>' + (r.ot ? '<b>' + r.ot + '</b>' : 0) +
          (r.otStatus ? '<div class="muted">' + esc(t('ls_' + r.otStatus)) + (r.otApproved != null && r.otStatus === 'Approved' ? ' ' + r.otApproved : '') + '</div>' : '') + '</td></tr>';
      });
      $('mvTable').innerHTML = h;
      $('mvReq').textContent = res.required;
    }).catch(() => { });
  },

  info(ri, d) {
    const r = MonthView.data.rows[ri], c = r.cells[d];
    show(r.name + ' · ' + d + ' · ' + t('st_' + c.s) + (c.lt ? ' (' + c.lt + ')' : '') + (c.shift ? ' · ' + c.shift : '') +
      (c.ss && c.ss.length ? ' · ' + mvSess(c.ss) : '') + (c.h ? ' · ' + c.h + 'h' : '') +
      (c.late ? ' · +' + c.late + 'm' : ''), 'info');
  },

  changeMonth(v) { if (v) { MonthView.month = v; MonthView.load(); } }
};

registerPage({
  id: 'monthview', order: 4.5, level: 1, icon: '📋', label: 'nav_monthview',
  strings: {
    en: { nav_monthview: 'Month View', mvTitle: 'Monthly Attendance — All Staff', mvHours: 'Hours', mvOT: 'OT',
          mvReqLbl: 'Required hours per month:', mvTap: 'Tap a day to see IN / OUT times.',
          mvLegend: '✓ Present · L Late · ✗ Absent · Lv Leave · Off Day off · small number = hours worked' },
    si: { nav_monthview: 'මාසික දසුන', mvTitle: 'මාසික පැමිණීම — සියලු සේවකයින්', mvHours: 'පැය', mvOT: 'OT',
          mvReqLbl: 'මාසයකට අවශ්‍ය පැය:', mvTap: 'IN / OUT වේලාවන් බැලීමට දිනයක් ඔබන්න.',
          mvLegend: '✓ පැමිණ ඇත · L ප්‍රමාද · ✗ නොපැමිණි · Lv නිවාඩු · Off විවේක දිනය · කුඩා අංකය = වැඩ කළ පැය' }
  },
  html: () => `
    <style>
      #mvTable th, #mvTable td { padding:5px 4px; text-align:center; }
      #mvTable .mv-name { position:sticky; left:0; background:#fff; text-align:left; z-index:1; }
      #mvTable th.mv-name { background:#f5f8fb; }
      #mvTable .mv-day span { font-size:10px; color:#888; font-weight:normal; }
      #mvTable .mv-today { background:#dbe8f5; }
      #mvTable .mv-cell { min-width:30px; font-weight:bold; font-size:12px; cursor:pointer; border:1px solid #f0f0f0; }
      #mvTable .mv-cell small { display:block; font-size:10px; font-weight:normal; }
      #mvTable .mv-cell.s-none { background:#fff; cursor:default; }
    </style>
    <div class="card">
      <h2>${esc(t('mvTitle'))}</h2>
      <label>${esc(t('month'))}</label><input type="month" id="mvMonth" onchange="MonthView.changeMonth(this.value)">
      <p>${esc(t('mvReqLbl'))} <b id="mvReq">-</b> · <span class="muted">${esc(t('mvTap'))}</span></p>
      <div class="tablewrap"><table id="mvTable"></table></div>
      <p class="muted">${esc(t('mvLegend'))}</p>
    </div>`,
  load: MonthView.load
});
