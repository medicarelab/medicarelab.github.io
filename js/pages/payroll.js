// ===== Payroll page (NEW MODULE): monthly payroll for all staff (Manager+, finalize: Admin) =====
const Payroll = {
  month: null, data: null, editing: null,

  lastMonth() {
    const d = new Date(todayISO().slice(0, 7) + '-01T00:00:00Z');
    d.setUTCMonth(d.getUTCMonth() - 1);
    return d.toISOString().slice(0, 7);
  },

  load() {
    if (!Payroll.month) Payroll.month = Payroll.lastMonth();
    $('prMonth').value = Payroll.month;
    $('prEdit').classList.add('hide');
    $('prSlipCard').classList.add('hide');
    show(t('loading'));
    api('payrollList', { month: Payroll.month }).then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      Payroll.data = res;
      const m = Payslip.m;
      $('prNote').innerHTML =
        (!res.monthEnded ? '<div class="item warn">⏳ ' + esc(t('prMonthOpen')) + '</div>' : '') +
        (res.missing.length ? '<div class="item warn">⚠️ ' + esc(t('prMissing')) + ' ' + esc(res.missing.join(', ')) + '</div>' : '') +
        (res.final ? '<div class="item okbox">🔒 ' + esc(t('prFinalNote')) + '</div>' : '');
      $('prCalc').disabled = !res.monthEnded || res.final;
      $('prFinal').classList.toggle('hide', !res.isAdmin || !res.rows.length || res.final);
      $('prReopen').classList.toggle('hide', !res.isAdmin || !res.final);

      const tot = { gross: 0, ded: 0, net: 0, epfEmp: 0, epfEr: 0, etf: 0 };
      res.rows.forEach(r => Object.keys(tot).forEach(k => tot[k] += r[k]));
      $('prTable').innerHTML = res.rows.length
        ? '<tr><th>' + t('name') + '</th><th>' + t('psGross') + '</th><th>' + t('psTotalDed') + '</th><th>' + t('psNet') + '</th><th>' + t('status') + '</th><th></th></tr>' +
          res.rows.map((r, i) => '<tr><td><b>' + esc(r.name) + '</b>' + (r.d.note ? '<div class="muted">📝 ' + esc(r.d.note) + '</div>' : '') + '</td>' +
            '<td class="num">' + m(r.gross) + '</td><td class="num">' + m(r.ded) + '</td><td class="num"><b>' + m(r.net) + '</b></td>' +
            '<td>' + (r.status === 'Final' ? '<span class="tag l-Approved">' + esc(t('prFinal')) + '</span>' : '<span class="tag l-Pending">' + esc(t('psDraft')) + '</span>') + '</td>' +
            '<td class="row"><button class="btn grey sm" onclick="Payroll.view(' + i + ')">👁️</button>' +
            (r.status !== 'Final' ? '<button class="btn blue sm" onclick="Payroll.edit(' + i + ')">' + esc(t('edit')) + '</button>' : '') + '</td></tr>').join('') +
          '<tr class="totrow"><td>' + esc(t('prTotal')) + '</td><td class="num">' + m(tot.gross) + '</td><td class="num">' + m(tot.ded) + '</td><td class="num">' + m(tot.net) + '</td><td colspan="2"></td></tr>'
        : '<tr><td class="muted">' + esc(t('prEmpty')) + '</td></tr>';
      $('prRemit').innerHTML = res.rows.length
        ? '<b>' + esc(t('prRemitTitle')) + '</b><br>EPF (' + esc(t('prEmpShare')) + ' + ' + esc(t('prErShare')) + '): Rs. ' + m(tot.epfEmp + tot.epfEr) +
          ' &nbsp;·&nbsp; ETF: Rs. ' + m(tot.etf)
        : '';
    }).catch(() => { });
  },

  changeMonth(v) { if (v) { Payroll.month = v; Payroll.load(); } },

  calculate() {
    $('prCalc').disabled = true; show(t('prCalculating'));
    api('generatePayroll', { month: Payroll.month }).then(res => { show(res.msg, res.ok ? 'ok' : 'err'); Payroll.load(); })
      .catch(() => { $('prCalc').disabled = false; });
  },

  finalize() {
    if (!confirmBox(t('prConfirmFinal'))) return;
    api('finalizePayroll', { month: Payroll.month }).then(res => { show(res.msg, res.ok ? 'ok' : 'err'); Payroll.load(); }).catch(() => { });
  },
  reopen() {
    api('reopenPayroll', { month: Payroll.month }).then(res => { show(res.msg, res.ok ? 'ok' : 'err'); Payroll.load(); }).catch(() => { });
  },

  view(i) {
    const r = Payroll.data.rows[i];
    show(t('loading'));
    api('payslip', { month: Payroll.month, email: r.email }).then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      $('prSlip').innerHTML = Payslip.render(res) +
        '<div class="row noprint" style="margin-top:12px"><button class="btn blue" onclick="Payslip.download(\'' + Payroll.month + '\', \'' + esc(r.email) + '\', this)">⬇️ ' + esc(t('psDownload')) + '</button>' +
        '<button class="btn grey" onclick="Payslip.print()">🖨️ ' + esc(t('psPrint')) + '</button></div>';
      $('prSlipCard').classList.remove('hide');
      $('prSlipCard').scrollIntoView({ behavior: 'smooth' });
    }).catch(() => { });
  },

  /* ----- edit one person's month ----- */
  edit(i) {
    const r = Payroll.data.rows[i];
    Payroll.editing = r;
    $('prEditTitle').textContent = t('edit') + ': ' + r.name;
    const np = r.d.nopay || { auto: { leaveDays: 0, absentDays: 0, days: 0 } };
    $('prNpInfo').textContent = t('prNpAuto', { leave: np.auto.leaveDays, absent: np.auto.absentDays, days: np.auto.days });
    $('prNp').value = r.d.noPayOverride === '' || r.d.noPayOverride == null ? '' : r.d.noPayOverride;
    $('prDed').innerHTML = r.d.ded.map(x => '<label>' + esc(x.name) + '</label><input type="number" step="0.01" class="pr-ded" data-code="' + esc(x.code) + '" value="' + x.amount + '">').join('');
    $('prEarnX').innerHTML = ''; (r.d.extraEarn || []).forEach(x => Payroll.addLine('prEarnX', x, true));
    $('prDedX').innerHTML = ''; (r.d.extraDed || []).forEach(x => Payroll.addLine('prDedX', x, false));
    $('prNoteIn').value = r.d.note || '';
    $('prEdit').classList.remove('hide');
    $('prEdit').scrollIntoView({ behavior: 'smooth' });
  },

  addLine(box, x, withEpf) {
    x = x || { name: '', amount: '', epf: false };
    const div = document.createElement('div');
    div.className = 'row xline';
    div.innerHTML = '<input class="x-name" placeholder="' + esc(t('prItem')) + '" value="' + esc(x.name) + '" style="flex:2">' +
      '<input class="x-amt" type="number" step="0.01" placeholder="Rs." value="' + esc(x.amount) + '" style="flex:1">' +
      (withEpf ? '<label class="check" style="margin:0"><input type="checkbox" class="x-epf"' + (x.epf ? ' checked' : '') + '> EPF</label>' : '') +
      '<button class="btn red sm" onclick="this.parentNode.remove()">✖</button>';
    $(box).appendChild(div);
  },

  lines(box) {
    return Array.from($(box).querySelectorAll('.xline')).map(d => ({
      name: d.querySelector('.x-name').value, amount: d.querySelector('.x-amt').value,
      epf: d.querySelector('.x-epf') ? d.querySelector('.x-epf').checked : false
    })).filter(x => x.name && Number(x.amount));
  },

  saveEdit() {
    const r = Payroll.editing;
    const dedOverride = {};
    document.querySelectorAll('.pr-ded').forEach(inp => dedOverride[inp.dataset.code] = inp.value);
    $('prSaveEdit').disabled = true; show(t('saving'));
    api('savePayAdjust', { month: Payroll.month, email: r.email, noPayOverride: $('prNp').value, dedOverride: dedOverride,
      extraEarn: Payroll.lines('prEarnX'), extraDed: Payroll.lines('prDedX'), note: $('prNoteIn').value })
      .then(res => { $('prSaveEdit').disabled = false; show(res.msg, res.ok ? 'ok' : 'err'); if (res.ok) Payroll.load(); })
      .catch(() => { $('prSaveEdit').disabled = false; });
  }
};

function confirmBox(text) { try { return window.confirm(text); } catch (e) { return true; } }

registerPage({
  id: 'payroll', order: 6.6, level: 2, icon: '🧾', label: 'nav_payroll',
  strings: {
    en: { nav_payroll: 'Payroll', prTitle: 'Monthly Payroll', prCalc: '🔄 Calculate / Recalculate', prCalculating: 'Calculating...',
          prFinalize: '🔒 Finalize month', prReopenBtn: '🔓 Reopen month', prFinal: 'Final', prTotal: 'TOTAL',
          prMonthOpen: 'This month is not finished yet. Payroll can be calculated after the month ends.',
          prMissing: 'Not included (salary not set in Pay Setup):', prFinalNote: 'This month is finalized. Staff can see their payslips.',
          prEmpty: 'No payroll yet. Press "Calculate".', prRemitTitle: 'To pay this month:', prEmpShare: '8% staff', prErShare: '12% employer',
          prConfirmFinal: 'Finalize this month? Staff will be able to see their payslips and get an email.',
          prHelp: 'Recalculate any time before finalizing. Your manual changes below are kept when you recalculate.',
          prNoPayLbl: 'No-pay days (leave empty = automatic)', prNpAuto: 'Automatic: {leave} no-pay leave + {absent} absent = {days} days',
          prDedLbl: 'Deductions this month', prExtraEarn: 'Extra earnings (bonus, etc.)', prExtraDed: 'Extra deductions',
          prAddLine: '+ Add', prItem: 'Description', prNoteLbl: 'Note (shown on payslip)', prSaveEdit: '💾 Save & recalculate',
          prEpfHint: 'Tick EPF only if the extra earning is EPF-liable (bonus and overtime are not).' },
    si: { nav_payroll: 'වැටුප් ලේඛනය', prTitle: 'මාසික වැටුප් ලේඛනය', prCalc: '🔄 ගණනය / නැවත ගණනය', prCalculating: 'ගණනය කරමින්...',
          prFinalize: '🔒 මාසය අවසන් කරන්න', prReopenBtn: '🔓 මාසය නැවත විවෘත කරන්න', prFinal: 'අවසන්', prTotal: 'එකතුව',
          prMonthOpen: 'මෙම මාසය තවම අවසන් නැත. මාසය අවසන් වූ පසු වැටුප් ගණනය කළ හැක.',
          prMissing: 'ඇතුළත් නොවූ (Pay Setup හි වැටුප සකසා නැත):', prFinalNote: 'මෙම මාසය අවසන් කර ඇත. සේවකයින්ට වැටුප් පත්‍රිකා බැලිය හැක.',
          prEmpty: 'තවම වැටුප් ලේඛනයක් නැත. "ගණනය" ඔබන්න.', prRemitTitle: 'මෙම මාසයේ ගෙවිය යුතු:', prEmpShare: '8% සේවක', prErShare: '12% සේවා යෝජක',
          prConfirmFinal: 'මෙම මාසය අවසන් කරන්නද? සේවකයින්ට වැටුප් පත්‍රිකා බැලිය හැකි වන අතර ඊමේල් පණිවිඩයක් ලැබේ.',
          prHelp: 'අවසන් කිරීමට පෙර ඕනෑම වේලාවක නැවත ගණනය කළ හැක. ඔබ අතින් කළ වෙනස්කම් රැකේ.',
          prNoPayLbl: 'වැටුප් රහිත දින (හිස් = ස්වයංක්‍රීය)', prNpAuto: 'ස්වයංක්‍රීය: වැටුප් රහිත නිවාඩු {leave} + නොපැමිණි {absent} = දින {days}',
          prDedLbl: 'මෙම මාසයේ අඩු කිරීම්', prExtraEarn: 'අමතර ඉපැයීම් (බෝනස් ආදිය)', prExtraDed: 'අමතර අඩු කිරීම්',
          prAddLine: '+ එකතු කරන්න', prItem: 'විස්තරය', prNoteLbl: 'සටහන (වැටුප් පත්‍රිකාවේ පෙන්වයි)', prSaveEdit: '💾 සුරකින්න සහ නැවත ගණනය',
          prEpfHint: 'අමතර ඉපැයීම EPF වලට යටත් නම් පමණක් EPF සලකුණු කරන්න (බෝනස් සහ අතිකාල යටත් නොවේ).' }
  },
  html: () => PAYSLIP_CSS + `
    <style>.warn{background:#fff4d6;border-color:#f0d58a}.okbox{background:#e3f5ea;border-color:#b6e2c6}
      #prTable td.num,#prTable th{text-align:right}#prTable th:first-child{text-align:left}.totrow td{font-weight:bold;border-top:2px solid #1a4d7a}</style>
    <div class="card noprint">
      <h2>${esc(t('prTitle'))}</h2>
      <label>${esc(t('month'))}</label><input type="month" id="prMonth" onchange="Payroll.changeMonth(this.value)">
      <div id="prNote" style="margin-top:10px"></div>
      <div class="row" style="margin:10px 0">
        <button class="btn blue" id="prCalc" onclick="Payroll.calculate()">${esc(t('prCalc'))}</button>
        <button class="btn green hide" id="prFinal" onclick="Payroll.finalize()">${esc(t('prFinalize'))}</button>
        <button class="btn grey hide" id="prReopen" onclick="Payroll.reopen()">${esc(t('prReopenBtn'))}</button>
      </div>
      <div class="tablewrap"><table id="prTable"></table></div>
      <p id="prRemit" style="margin-top:10px"></p>
      <p class="muted">${esc(t('prHelp'))}</p>
    </div>
    <div class="card noprint hide" id="prEdit">
      <h2 id="prEditTitle"></h2>
      <label>${esc(t('prNoPayLbl'))}</label><input type="number" id="prNp" min="0" step="0.5">
      <div class="muted" id="prNpInfo"></div>
      <h3>${esc(t('prDedLbl'))}</h3><div id="prDed"></div>
      <h3>${esc(t('prExtraEarn'))}</h3><div id="prEarnX"></div>
      <button class="btn grey sm" onclick="Payroll.addLine('prEarnX', null, true)">${esc(t('prAddLine'))}</button>
      <div class="muted">${esc(t('prEpfHint'))}</div>
      <h3>${esc(t('prExtraDed'))}</h3><div id="prDedX"></div>
      <button class="btn grey sm" onclick="Payroll.addLine('prDedX', null, false)">${esc(t('prAddLine'))}</button>
      <label>${esc(t('prNoteLbl'))}</label><input id="prNoteIn" maxlength="300">
      <div class="row" style="margin-top:12px">
        <button class="btn blue" id="prSaveEdit" onclick="Payroll.saveEdit()">${esc(t('prSaveEdit'))}</button>
        <button class="btn grey" onclick="$('prEdit').classList.add('hide')">${esc(t('cancel'))}</button>
      </div>
    </div>
    <div class="card printme hide" id="prSlipCard"><div id="prSlip"></div></div>`,
  load: Payroll.load
});
