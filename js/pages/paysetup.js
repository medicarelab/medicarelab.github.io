// ===== Pay Setup page (NEW MODULE): salaries, pay components, payroll rates (Admin) =====
const PaySetup = {
  data: null,

  load() {
    show(t('loading'));
    api('payConfig').then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      PaySetup.data = res;
      PaySetup.renderStaff();
      $('pcTable').innerHTML = '<tr><th>' + t('pcCode') + '</th><th>' + t('name') + '</th><th>' + t('type') + '</th><th>EPF</th><th>' + t('pcDefault') + '</th><th></th></tr>';
      res.components.forEach(c => PaySetup.addComp(c));
      const s = res.settings;
      ['EPF_EMP', 'EPF_ER', 'ETF_ER', 'OT_MULTIPLIER', 'OT_DIVISOR', 'NOPAY_DIVISOR', 'NOPAY_TYPES']
        .forEach(k => { $('pr_' + k).value = s[k]; });
      $('pr_ABSENT_AS_NOPAY').checked = !!s.ABSENT_AS_NOPAY;
    }).catch(() => { });
  },

  /* ----- staff salaries ----- */
  renderStaff() {
    const r = PaySetup.data;
    $('spSelect').innerHTML = r.staff.map((s, i) => '<option value="' + i + '">' + esc(s.name) + '</option>').join('');
    PaySetup.showStaff(0);
  },
  showStaff(i) {
    const r = PaySetup.data, s = r.staff[i];
    if (!s) { $('spForm').innerHTML = ''; return; }
    $('spSelect').value = i;
    let h = '';
    ['EARN', 'DED'].forEach(type => {
      h += '<h3>' + esc(type === 'EARN' ? t('pcEarnings') : t('pcDeductions')) + '</h3><div class="grid2">';
      r.components.filter(c => c.type === type).forEach(c => {
        const v = c.code in s.amounts ? s.amounts[c.code] : '';
        h += '<div><label>' + esc(c.name) + (c.epf ? ' <span class="tag s-present">EPF</span>' : '') + '</label>' +
          '<input type="number" step="0.01" class="sp-amt" data-code="' + esc(c.code) + '" value="' + v + '" placeholder="' + c.def + '"></div>';
      });
      h += '</div>';
    });
    h += '<h3>' + esc(t('spOtRate')) + '</h3><input type="number" step="0.01" class="sp-amt" data-code="_OTRATE" value="' + (s.amounts._OTRATE || '') + '" placeholder="' + esc(t('spOtAuto')) + '">';
    $('spForm').innerHTML = h;
  },
  saveStaff() {
    const r = PaySetup.data, s = r.staff[Number($('spSelect').value)];
    const amounts = {};
    document.querySelectorAll('.sp-amt').forEach(inp => { if (inp.value !== '') amounts[inp.dataset.code] = inp.value; });
    $('spSave').disabled = true; show(t('saving'));
    api('saveStaffPay', { email: s.email, amounts: amounts }).then(res => {
      $('spSave').disabled = false; show(res.msg, res.ok ? 'ok' : 'err');
      if (res.ok) s.amounts = Object.fromEntries(Object.entries(amounts).map(([k, v]) => [k, Number(v)]));
    }).catch(() => { $('spSave').disabled = false; });
  },

  /* ----- components ----- */
  addComp(c) {
    c = c || { code: '', name: '', type: 'EARN', epf: false, def: 0 };
    const tr = document.createElement('tr');
    tr.innerHTML = '<td><input class="pc-code" value="' + esc(c.code) + '" style="width:90px;text-transform:uppercase"' + (c.code === 'BASIC' ? ' readonly' : '') + '></td>' +
      '<td><input class="pc-name" value="' + esc(c.name) + '" style="min-width:170px"></td>' +
      '<td><select class="pc-type"><option value="EARN"' + (c.type === 'EARN' ? ' selected' : '') + '>' + esc(t('pcEarn')) + '</option><option value="DED"' + (c.type === 'DED' ? ' selected' : '') + '>' + esc(t('pcDed')) + '</option></select></td>' +
      '<td><input type="checkbox" class="pc-epf"' + (c.epf ? ' checked' : '') + ' style="width:auto"></td>' +
      '<td><input type="number" class="pc-def" value="' + (c.def || 0) + '" style="width:100px"></td>' +
      '<td>' + (c.code === 'BASIC' ? '' : '<button class="btn red sm" onclick="this.closest(\'tr\').remove()">✖</button>') + '</td>';
    $('pcTable').appendChild(tr);
  },
  saveComps() {
    const comps = Array.from(document.querySelectorAll('#pcTable tr')).filter(tr => tr.querySelector('.pc-code')).map(tr => ({
      code: tr.querySelector('.pc-code').value, name: tr.querySelector('.pc-name').value, type: tr.querySelector('.pc-type').value,
      epf: tr.querySelector('.pc-epf').checked, def: tr.querySelector('.pc-def').value
    }));
    $('pcSave').disabled = true; show(t('saving'));
    api('savePayComponents', { components: comps }).then(res => {
      $('pcSave').disabled = false; show(res.msg, res.ok ? 'ok' : 'err'); if (res.ok) PaySetup.load();
    }).catch(() => { $('pcSave').disabled = false; });
  },

  /* ----- rates ----- */
  saveRates() {
    const s = {};
    ['EPF_EMP', 'EPF_ER', 'ETF_ER', 'OT_MULTIPLIER', 'OT_DIVISOR', 'NOPAY_DIVISOR', 'NOPAY_TYPES']
      .forEach(k => { s[k] = $('pr_' + k).value; });
    s.ABSENT_AS_NOPAY = $('pr_ABSENT_AS_NOPAY').checked;
    $('rtSave').disabled = true; show(t('saving'));
    api('savePayRates', { settings: s }).then(res => { $('rtSave').disabled = false; show(res.msg, res.ok ? 'ok' : 'err'); })
      .catch(() => { $('rtSave').disabled = false; });
  }
};

registerPage({
  id: 'paysetup', order: 7.5, level: 3, icon: '💼', label: 'nav_paysetup',
  strings: {
    en: { nav_paysetup: 'Pay Setup', spTitle: '👤 Staff salaries', spPick: 'Staff member', spSave: '💾 Save salary',
          spOtRate: 'Own OT rate per hour (optional)', spOtAuto: 'Empty = automatic',
          spHelp: 'Enter this person\'s monthly amounts. Empty boxes use the default amount of that component.',
          pcTitle: '🧩 Pay components', pcHelp: 'Add allowances and deductions used in your lab. EPF = counted for EPF/ETF.',
          pcCode: 'Code', pcDefault: 'Default (Rs.)', pcEarn: 'Earning', pcDed: 'Deduction', pcEarnings: 'Earnings', pcDeductions: 'Deductions',
          pcAdd: '+ Add component', pcSave: '💾 Save components',
          rtTitle: '⚙️ Payroll rules', rtEpfEmp: 'EPF – employee %', rtEpfEr: 'EPF – employer %', rtEtf: 'ETF – employer %',
          rtOtMul: 'OT multiplier (e.g. 1.5)', rtOtDiv: 'OT rate = EPF salary ÷ this × multiplier', rtNpDiv: 'One no-pay day = EPF salary ÷ this',
          rtAbsent: 'Count absent days (rostered, no check-in, no leave) as no-pay', rtNpTypes: 'Unpaid leave types (comma separated)',
          rtCompany: 'Lab name (on payslip)', rtAddress: 'Address (on payslip)', rtSave: '💾 Save rules', rtBrandNote: 'Lab name, logo and address on the payslip come from Settings > Lab details.',
          rtWarn: 'Please confirm these rules with your accountant before the first payroll.' },
    si: { nav_paysetup: 'වැටුප් සැකසුම', spTitle: '👤 සේවක වැටුප්', spPick: 'සේවකයා', spSave: '💾 වැටුප සුරකින්න',
          spOtRate: 'පුද්ගලික පැයකට OT අනුපාතය (අවශ්‍ය නම්)', spOtAuto: 'හිස් = ස්වයංක්‍රීය',
          spHelp: 'මෙම සේවකයාගේ මාසික මුදල් ඇතුළත් කරන්න. හිස් කොටු සඳහා පෙරනිමි මුදල යොදයි.',
          pcTitle: '🧩 වැටුප් කොටස්', pcHelp: 'ඔබේ විද්‍යාගාරයේ දීමනා සහ අඩු කිරීම් එකතු කරන්න. EPF = EPF/ETF සඳහා ගණන් ගැනේ.',
          pcCode: 'කේතය', pcDefault: 'පෙරනිමි (රු.)', pcEarn: 'ඉපැයීම', pcDed: 'අඩු කිරීම', pcEarnings: 'ඉපැයීම්', pcDeductions: 'අඩු කිරීම්',
          pcAdd: '+ කොටසක් එකතු කරන්න', pcSave: '💾 කොටස් සුරකින්න',
          rtTitle: '⚙️ වැටුප් නීති', rtEpfEmp: 'EPF – සේවක %', rtEpfEr: 'EPF – සේවා යෝජක %', rtEtf: 'ETF – සේවා යෝජක %',
          rtOtMul: 'OT ගුණකය (උදා: 1.5)', rtOtDiv: 'OT අනුපාතය = EPF වැටුප ÷ මෙය × ගුණකය', rtNpDiv: 'එක් වැටුප් රහිත දිනයක් = EPF වැටුප ÷ මෙය',
          rtAbsent: 'නොපැමිණි දින (රොස්ටරයේ ඇති, IN නැති, නිවාඩු නැති) වැටුප් රහිත ලෙස ගණන් කරන්න', rtNpTypes: 'වැටුප් රහිත නිවාඩු වර්ග (කොමාවෙන් වෙන් කර)',
          rtCompany: 'විද්‍යාගාරයේ නම (පත්‍රිකාවේ)', rtAddress: 'ලිපිනය (පත්‍රිකාවේ)', rtSave: '💾 නීති සුරකින්න', rtBrandNote: 'වැටුප් පත්‍රිකාවේ විද්‍යාගාර නම, ලාංඡනය සහ ලිපිනය සැකසුම් > විද්‍යාගාර විස්තර වෙතින් ලැබේ.',
          rtWarn: 'පළමු වැටුප් ලේඛනයට පෙර මෙම නීති ඔබගේ ගණකාධිකාරී සමඟ තහවුරු කරගන්න.' }
  },
  html: () => `
    <div class="card">
      <h2>${esc(t('spTitle'))}</h2>
      <label>${esc(t('spPick'))}</label><select id="spSelect" onchange="PaySetup.showStaff(Number(this.value))"></select>
      <p class="muted">${esc(t('spHelp'))}</p>
      <div id="spForm"></div>
      <button class="btn blue full" id="spSave" onclick="PaySetup.saveStaff()">${esc(t('spSave'))}</button>
    </div>
    <div class="card">
      <h2>${esc(t('pcTitle'))}</h2>
      <p class="muted">${esc(t('pcHelp'))}</p>
      <div class="tablewrap"><table id="pcTable"></table></div>
      <button class="btn grey sm" style="margin-top:8px" onclick="PaySetup.addComp()">${esc(t('pcAdd'))}</button>
      <button class="btn blue full" id="pcSave" onclick="PaySetup.saveComps()">${esc(t('pcSave'))}</button>
    </div>
    <div class="card">
      <h2>${esc(t('rtTitle'))}</h2>
      <div class="item warn" style="background:#fff4d6">⚠️ ${esc(t('rtWarn'))}</div>
      <div class="grid2">
        <div><label>${esc(t('rtEpfEmp'))}</label><input type="number" step="0.01" id="pr_EPF_EMP"></div>
        <div><label>${esc(t('rtEpfEr'))}</label><input type="number" step="0.01" id="pr_EPF_ER"></div>
        <div><label>${esc(t('rtEtf'))}</label><input type="number" step="0.01" id="pr_ETF_ER"></div>
        <div><label>${esc(t('rtOtMul'))}</label><input type="number" step="0.05" id="pr_OT_MULTIPLIER"></div>
        <div><label>${esc(t('rtOtDiv'))}</label><input type="number" id="pr_OT_DIVISOR"></div>
        <div><label>${esc(t('rtNpDiv'))}</label><input type="number" id="pr_NOPAY_DIVISOR"></div>
      </div>
      <label class="check"><input type="checkbox" id="pr_ABSENT_AS_NOPAY"> ${esc(t('rtAbsent'))}</label>
      <label>${esc(t('rtNpTypes'))}</label><input id="pr_NOPAY_TYPES">
      <p class="muted">${esc(t('rtBrandNote'))}</p>
      <button class="btn blue full" id="rtSave" onclick="PaySetup.saveRates()">${esc(t('rtSave'))}</button>
    </div>`,
  load: PaySetup.load
});
