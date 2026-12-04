// ===== Staff page: add / edit staff, roles, phone reset (Admin) =====
const Staff = {
  list: [],
  load() {
    show(t('loading'));
    api('staffList').then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      Staff.list = res.staff;
      $('stTable').innerHTML = '<tr><th>' + t('name') + '</th><th>' + t('email') + '</th><th>' + t('role') + '</th><th>' + t('active') + '</th><th>' + t('phone') + '</th><th></th></tr>' +
        res.staff.map((s, i) => '<tr><td><b>' + esc(s.name) + '</b></td><td>' + esc(s.email) + '</td><td>' + esc(t('role_' + s.role)) + '</td><td>' + (s.active ? '✅' : '❌') +
          '</td><td>' + (s.hasDevice ? '🔒' : '-') + '</td><td><button class="btn grey sm" onclick="Staff.edit(' + i + ')">' + esc(t('edit')) + '</button></td></tr>').join('');
    }).catch(() => { });
  },

  edit(i) {
    const s = i == null ? { name: '', email: '', role: 'staff', active: true } : Staff.list[i];
    $('stFormTitle').textContent = i == null ? t('newStaff') : t('edit') + ': ' + s.name;
    $('stOrig').value = i == null ? '' : s.email;
    $('stName').value = s.name; $('stEmail').value = s.email; $('stRole').value = s.role;
    $('stActive').checked = s.active; $('stReset').checked = false;
    $('stResetWrap').classList.toggle('hide', i == null || !s.hasDevice);
    $('stForm').classList.remove('hide');
    $('stForm').scrollIntoView({ behavior: 'smooth' });
  },

  save() {
    $('stSaveBtn').disabled = true; show(t('saving'));
    api('saveStaff', { origEmail: $('stOrig').value, name: $('stName').value, email: $('stEmail').value,
      role: $('stRole').value, active: $('stActive').checked, resetDevice: $('stReset').checked })
      .then(res => { $('stSaveBtn').disabled = false; show(res.msg, res.ok ? 'ok' : 'err'); if (res.ok) { $('stForm').classList.add('hide'); Staff.load(); } })
      .catch(() => { $('stSaveBtn').disabled = false; });
  }
};

registerPage({
  id: 'staff', order: 7, level: 3, icon: '👥', label: 'nav_staff',
  strings: {
    en: { nav_staff: 'Staff', staffTitle: 'Staff', addStaff: '+ Add staff member', newStaff: 'New staff member', gmail: 'Gmail',
          activeWorking: 'Active (currently working)', resetPhone: 'Reset phone lock (for a new phone)',
          renameNote: 'If you change a name, old attendance records keep the old name.' },
    si: { nav_staff: 'කාර්ය මණ්ඩලය', staffTitle: 'කාර්ය මණ්ඩලය', addStaff: '+ නව සේවකයෙකු එකතු කරන්න', newStaff: 'නව සේවකයා', gmail: 'Gmail',
          activeWorking: 'සක්‍රිය (දැනට සේවයේ)', resetPhone: 'දුරකථන අගුල යළි සකසන්න (නව දුරකථනයක් සඳහා)',
          renameNote: 'නම වෙනස් කළොත්, පැරණි පැමිණීම් වාර්තා පැරණි නමින්ම පවතී.' }
  },
  html: () => `
    <div class="card">
      <h2>${esc(t('staffTitle'))}</h2>
      <div class="tablewrap"><table id="stTable"></table></div>
      <button class="btn blue" style="margin-top:12px" onclick="Staff.edit(null)">${esc(t('addStaff'))}</button>
    </div>
    <div class="card hide" id="stForm">
      <h2 id="stFormTitle"></h2>
      <input type="hidden" id="stOrig">
      <label>${esc(t('name'))}</label><input id="stName">
      <label>${esc(t('gmail'))}</label><input id="stEmail" type="email">
      <label>${esc(t('role'))}</label>
      <select id="stRole">
        <option value="staff">${esc(t('role_staff'))}</option>
        <option value="manager">${esc(t('role_manager'))}</option>
        <option value="admin">${esc(t('role_admin'))}</option>
      </select>
      <label class="check"><input type="checkbox" id="stActive"> ${esc(t('activeWorking'))}</label>
      <label class="check" id="stResetWrap"><input type="checkbox" id="stReset"> ${esc(t('resetPhone'))}</label>
      <p class="muted">${esc(t('renameNote'))}</p>
      <div class="row">
        <button class="btn blue" id="stSaveBtn" onclick="Staff.save()">💾 ${esc(t('save'))}</button>
        <button class="btn grey" onclick="$('stForm').classList.add('hide')">${esc(t('cancel'))}</button>
      </div>
    </div>`,
  load: Staff.load
});
