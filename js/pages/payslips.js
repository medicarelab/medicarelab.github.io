// ===== Payslips page (NEW MODULE): view + download own payslips =====
// Payslip.render() and Payslip.download() are also used by the Payroll page.
const Payslip = {
  m(n) { return (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },

  monthName(month) {
    return new Date(month + '-15T00:00:00Z').toLocaleDateString(LANG === 'si' ? 'si-LK' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  },

  render(s) {
    const d = s.d, m = Payslip.m;
    const row = (a, b, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + esc(a) + '</td><td class="num">' + m(b) + '</td></tr>';
    let earn = d.earn.filter(e => e.amount).map(e => row(e.name, e.amount)).join('');
    if (d.ot && d.ot.amount) earn += row(t('psOT') + ' (' + d.ot.hours + 'h × ' + m(d.ot.rate) + ')', d.ot.amount);
    earn += (d.extraEarn || []).map(e => row(e.name, e.amount)).join('');
    if (d.nopay && d.nopay.amount) earn += row(t('psNoPay') + ' (' + d.nopay.days + ' ' + t('days') + ')', -d.nopay.amount, 'neg');
    let ded = row(t('psEpfEmp') + ' (' + d.rates.EPF_EMP + '%)', s.epfEmp);
    ded += d.ded.filter(x => x.amount).map(x => row(x.name, x.amount)).join('');
    ded += (d.extraDed || []).map(x => row(x.name, x.amount)).join('');
    return '<div class="slip">' +
      '<div class="slip-head row" style="align-items:center">' + (s.logo ? '<img src="' + s.logo + '" alt="" style="max-height:56px;max-width:110px">' : '') +
      '<div><b>' + esc(s.company) + '</b>' + (s.address ? '<div class="muted">' + esc(s.address) + '</div>' : '') +
      ((s.phone || s.labEmail) ? '<div class="muted">' + esc([s.phone, s.labEmail].filter(Boolean).join(' · ')) + '</div>' : '') + '</div></div>' +
      '<div class="slip-title">' + esc(t('psPayslip')) + ' — ' + esc(Payslip.monthName(s.month)) + (s.status !== 'Final' ? ' <span class="tag l-Pending">' + esc(t('psDraft')) + '</span>' : '') + '</div>' +
      '<table class="slip-info"><tr><td>' + esc(t('name')) + ': <b>' + esc(s.name) + '</b></td><td class="num">' + esc(t('st_present')) + ': ' + (d.present || 0) + '</td></tr>' +
      '<tr><td class="muted">' + esc(s.email) + '</td><td class="num">' + esc(t('psNoPayDays')) + ': ' + (d.nopay ? d.nopay.days : 0) + '</td></tr></table>' +
      '<div class="slip-sec">' + esc(t('psEarnings')) + '</div><table>' + earn + row(t('psGross'), s.gross, 'tot') + '</table>' +
      '<div class="slip-sec">' + esc(t('psDeductions')) + '</div><table>' + ded + row(t('psTotalDed'), s.ded, 'tot') + '</table>' +
      '<div class="slip-net">' + esc(t('psNet')) + ': Rs. ' + m(s.net) + '</div>' +
      '<div class="slip-sec">' + esc(t('psEmployer')) + '</div><table>' + row(t('psEpfEr') + ' (' + d.rates.EPF_ER + '%)', s.epfEr) + row('ETF (' + d.rates.ETF_ER + '%)', s.etf) + '</table>' +
      (d.note ? '<p><b>' + esc(t('psNote')) + ':</b> ' + esc(d.note) + '</p>' : '') +
      '<div class="muted" style="margin-top:8px">' + esc(t('psEpfEarnings')) + ': Rs. ' + m(d.epfLiable) + '</div>' +
      '</div>';
  },

  // Downloads the PDF made by the server
  download(month, email, btn) {
    if (btn) btn.disabled = true;
    show(t('psMakingPdf'));
    api('payslipPdf', { month: month, email: email }).then(res => {
      if (btn) btn.disabled = false;
      if (!res.ok) return show(res.msg, 'err');
      const bytes = atob(res.base64), arr = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([arr], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url; a.download = res.fileName; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      show(t('psDownloaded'), 'ok');
    }).catch(() => { if (btn) btn.disabled = false; });
  },

  print() { window.print(); },

  /* ----- My payslips page ----- */
  load() {
    show(t('loading'));
    api('myPayslips').then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      $('psList').innerHTML = res.list.length
        ? res.list.map(x => '<button class="btn grey sm ps-month" onclick="Payslip.open(\'' + x.month + '\', this)">' + esc(Payslip.monthName(x.month)) + '</button>').join(' ')
        : '<p class="muted">' + esc(t('psNone')) + '</p>';
      if (res.list.length) Payslip.open(res.list[0].month);
    }).catch(() => { });
  },

  open(month, btn) {
    document.querySelectorAll('.ps-month').forEach(b => b.classList.remove('blue'));
    if (btn) btn.classList.add('blue');
    show(t('loading'));
    api('payslip', { month: month }).then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      $('psView').innerHTML = Payslip.render(res) +
        '<div class="row noprint" style="margin-top:12px">' +
        '<button class="btn blue" onclick="Payslip.download(\'' + month + '\', null, this)">⬇️ ' + esc(t('psDownload')) + '</button>' +
        '<button class="btn grey" onclick="Payslip.print()">🖨️ ' + esc(t('psPrint')) + '</button></div>';
      $('psViewCard').classList.remove('hide');
    }).catch(() => { });
  }
};

const PAYSLIP_CSS = `<style>
  .slip { font-size:14px; }
  .slip table { width:100%; border-collapse:collapse; }
  .slip td { padding:6px 4px; border-bottom:1px solid #eee; white-space:normal; }
  .slip .num { text-align:right; white-space:nowrap; }
  .slip .tot td { font-weight:bold; border-top:2px solid #1a4d7a; }
  .slip .neg td { color:#c0392b; }
  .slip-head { font-size:17px; color:#1a4d7a; margin-bottom:6px; }
  .slip-title { background:#1a4d7a; color:#fff; padding:8px; border-radius:6px; font-weight:bold; margin:6px 0; }
  .slip-info td { border:none !important; padding:2px 4px; }
  .slip-sec { font-weight:bold; color:#1a4d7a; margin:14px 0 4px; border-bottom:2px solid #1a4d7a; padding-bottom:3px; }
  .slip-net { background:#e3f5ea; color:#1b5e3a; font-size:18px; font-weight:bold; padding:12px; border-radius:8px; margin-top:14px; }
  @media print {
    header, nav, #msg, .noprint, .card:not(.printme) { display:none !important; }
    body { background:#fff; } main { margin:0; max-width:none; } .card.printme { box-shadow:none; padding:0; }
  }
</style>`;

registerPage({
  id: 'payslips', order: 6.5, level: 1, icon: '💰', label: 'nav_payslips',
  strings: {
    en: { nav_payslips: 'Payslips', psTitle: 'My Payslips', psNone: 'No payslips yet. They appear here after the admin finalizes the month.',
          psPayslip: 'PAYSLIP', psDraft: 'Draft', psEarnings: 'Earnings', psDeductions: 'Deductions', psGross: 'Gross Salary', psTotalDed: 'Total Deductions',
          psNet: 'NET SALARY', psEmployer: 'Employer Contributions', psEpfEmp: 'EPF Employee', psEpfEr: 'EPF Employer', psOT: 'Overtime',
          psNoPay: 'Less: No-pay', psNoPayDays: 'No-pay days', psNote: 'Note', psEpfEarnings: 'EPF/ETF earnings',
          psDownload: 'Download PDF', psPrint: 'Print', psMakingPdf: 'Making PDF...', psDownloaded: 'Downloaded ✅ Check your Downloads folder.' },
    si: { nav_payslips: 'වැටුප් පත්‍රිකා', psTitle: 'මගේ වැටුප් පත්‍රිකා', psNone: 'තවම වැටුප් පත්‍රිකා නැත. පරිපාලක මාසය අවසන් කළ පසු මෙහි පෙන්වයි.',
          psPayslip: 'වැටුප් පත්‍රිකාව', psDraft: 'කෙටුම්පත', psEarnings: 'ඉපැයීම්', psDeductions: 'අඩු කිරීම්', psGross: 'දළ වැටුප', psTotalDed: 'මුළු අඩු කිරීම්',
          psNet: 'ශුද්ධ වැටුප', psEmployer: 'සේවා යෝජක දායකත්වය', psEpfEmp: 'EPF සේවක', psEpfEr: 'EPF සේවා යෝජක', psOT: 'අතිකාල',
          psNoPay: 'අඩු කිරීම: වැටුප් රහිත', psNoPayDays: 'වැටුප් රහිත දින', psNote: 'සටහන', psEpfEarnings: 'EPF/ETF ඉපැයීම්',
          psDownload: 'PDF බාගන්න', psPrint: 'මුද්‍රණය', psMakingPdf: 'PDF සාදමින්...', psDownloaded: 'බාගත විය ✅ Downloads ෆෝල්ඩරය බලන්න.' }
  },
  html: () => PAYSLIP_CSS + `
    <div class="card noprint">
      <h2>${esc(t('psTitle'))}</h2>
      <div id="psList" class="row"></div>
    </div>
    <div class="card printme hide" id="psViewCard"><div id="psView"></div></div>`,
  load: Payslip.load
});
