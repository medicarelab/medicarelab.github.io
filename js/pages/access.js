// ===== Access page (NEW MODULE, Admin): which tabs each role / person sees, and which emails are sent =====
const Access = {
  data: null, users: {},

  EMAILS: ['ATT_MARK', 'LEAVE_REQUEST', 'LEAVE_DECISION', 'OT_DECISION', 'PAYSLIP_READY'],
  ROLES: ['staff', 'manager', 'admin'],

  pageName(id) {
    const p = PAGES.find(x => x.id === id);
    return p ? p.icon + ' ' + t(p.label) : id;
  },

  load() {
    show(t('loading'));
    api('accessConfig').then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      Access.data = res;
      Access.users = JSON.parse(JSON.stringify(res.users || {}));

      // Emails
      $('acEmails').innerHTML = Access.EMAILS.map(k =>
        '<label class="check acrow"><input type="checkbox" class="ac-email" data-key="' + k + '"' + (res.emails[k] ? ' checked' : '') + '>' +
        '<span><b>' + esc(t('em_' + k)) + '</b><br><span class="muted">' + esc(t('emd_' + k)) + '</span></span></label>').join('');

      // Role matrix
      let h = '<tr><th>' + t('acTab') + '</th>' + Access.ROLES.map(r => '<th class="c">' + esc(t('role_' + r)) + '</th>').join('') + '</tr>';
      res.pages.forEach(p => {
        h += '<tr><td>' + esc(Access.pageName(p.id)) + '</td>';
        Access.ROLES.forEach(r => {
          const fixed = res.always.indexOf(p.id) >= 0 || (r === 'admin' && res.adminAlways.indexOf(p.id) >= 0);
          const on = fixed || res.roles[r].indexOf(p.id) >= 0;
          h += '<td class="c"><input type="checkbox" class="ac-role" data-role="' + r + '" data-page="' + p.id + '"' + (on ? ' checked' : '') + (fixed ? ' disabled' : '') + '></td>';
        });
        h += '</tr>';
      });
      $('acRoles').innerHTML = h;

      // Per person
      $('acUser').innerHTML = res.staff.map(s => '<option value="' + esc(s.email) + '">' + esc(s.name) + ' (' + esc(t('role_' + s.role)) + ')</option>').join('');
      Access.showUser();
    }).catch(() => { });
  },

  // Per-person tabs
  showUser() {
    const email = $('acUser').value;
    const s = Access.data.staff.find(x => x.email === email);
    if (!s) return;
    const custom = Array.isArray(Access.users[email]);
    $('acCustom').checked = custom;
    const list = custom ? Access.users[email] : Access.roleList(s.role);
    $('acUserPages').innerHTML = Access.data.pages.map(p => {
      const fixed = Access.data.always.indexOf(p.id) >= 0 || (s.role === 'admin' && Access.data.adminAlways.indexOf(p.id) >= 0);
      return '<label class="check"><input type="checkbox" class="ac-up" data-page="' + p.id + '"' + (fixed || list.indexOf(p.id) >= 0 ? ' checked' : '') +
        (fixed || !custom ? ' disabled' : '') + ' onchange="Access.keepUser()"> ' + esc(Access.pageName(p.id)) + '</label>';
    }).join('');
  },
  roleList(role) {
    return Array.from(document.querySelectorAll('.ac-role[data-role="' + role + '"]')).filter(c => c.checked).map(c => c.dataset.page);
  },
  toggleCustom() {
    const email = $('acUser').value;
    const s = Access.data.staff.find(x => x.email === email);
    if ($('acCustom').checked) Access.users[email] = Access.roleList(s.role);
    else delete Access.users[email];
    Access.showUser();
  },
  keepUser() {
    const email = $('acUser').value;
    if (!$('acCustom').checked) return;
    Access.users[email] = Array.from(document.querySelectorAll('.ac-up')).filter(c => c.checked).map(c => c.dataset.page);
  },

  save() {
    const roles = {};
    Access.ROLES.forEach(r => roles[r] = Access.roleList(r));
    const emails = {};
    document.querySelectorAll('.ac-email').forEach(c => emails[c.dataset.key] = c.checked);
    $('acSave').disabled = true; show(t('saving'));
    api('saveAccess', { roles: roles, users: Access.users, emails: emails }).then(res => {
      $('acSave').disabled = false; show(res.msg, res.ok ? 'ok' : 'err');
      if (res.ok) api('myAccess').then(a => { if (a.ok) { me.pages = a.pages; buildNav(); go('access'); } });
    }).catch(() => { $('acSave').disabled = false; });
  }
};

registerPage({
  id: 'access', order: 8.5, level: 3, icon: '🔐', label: 'nav_access',
  strings: {
    en: { nav_access: 'Access', acEmailTitle: '📧 Emails', acEmailHelp: 'Tick the emails the system should send.',
          em_ATT_MARK: 'Check IN / OUT confirmation', emd_ATT_MARK: 'To the staff member, every time they check IN or OUT.',
          em_LEAVE_REQUEST: 'New leave request', emd_LEAVE_REQUEST: 'To managers and admins when someone requests leave.',
          em_LEAVE_DECISION: 'Leave approved / rejected', emd_LEAVE_DECISION: 'To the staff member when their leave is decided.',
          em_OT_DECISION: 'Overtime approved / rejected', emd_OT_DECISION: 'To the staff member when their overtime is decided.',
          em_PAYSLIP_READY: 'Payslip ready', emd_PAYSLIP_READY: 'To each staff member when a month’s payroll is finalized.',
          acTabsTitle: '👁️ Tabs for each role', acTabsHelp: 'Tick the tabs each role can see. Home is always shown, and admins always see Access.',
          acTab: 'Tab', acUserTitle: '👤 Tabs for one person', acUserHelp: 'Give one person different tabs from their role (for example, one staff member who also does payroll).',
          acPerson: 'Person', acCustom: 'Use custom tabs for this person', acSave: '💾 Save access & emails',
          acNote: 'Hiding a tab also blocks its data on the server. Showing a tab gives that person the tab’s actions too.' },
    si: { nav_access: 'ප්‍රවේශය', acEmailTitle: '📧 ඊමේල්', acEmailHelp: 'පද්ධතිය යැවිය යුතු ඊමේල් සලකුණු කරන්න.',
          em_ATT_MARK: 'IN / OUT තහවුරු කිරීම', emd_ATT_MARK: 'සේවකයා IN හෝ OUT වන සෑම විටම ඔහුට/ඇයට.',
          em_LEAVE_REQUEST: 'නව නිවාඩු ඉල්ලීම', emd_LEAVE_REQUEST: 'කවුරුන් හෝ නිවාඩු ඉල්ලූ විට කළමනාකරුවන්ට සහ පරිපාලකයින්ට.',
          em_LEAVE_DECISION: 'නිවාඩු අනුමත / ප්‍රතික්ෂේප', emd_LEAVE_DECISION: 'නිවාඩු තීරණය කළ විට සේවකයාට.',
          em_OT_DECISION: 'අතිකාල අනුමත / ප්‍රතික්ෂේප', emd_OT_DECISION: 'අතිකාලය තීරණය කළ විට සේවකයාට.',
          em_PAYSLIP_READY: 'වැටුප් පත්‍රිකාව සූදානම්', emd_PAYSLIP_READY: 'මාසයේ වැටුප් අවසන් කළ විට සෑම සේවකයෙකුටම.',
          acTabsTitle: '👁️ එක් එක් භූමිකාවට ටැබ්', acTabsHelp: 'එක් එක් භූමිකාවට පෙනිය යුතු ටැබ් සලකුණු කරන්න. මුල් පිටුව සැමවිටම පෙනේ; පරිපාලකයින්ට ප්‍රවේශය සැමවිටම පෙනේ.',
          acTab: 'ටැබ්', acUserTitle: '👤 එක් පුද්ගලයෙකුට ටැබ්', acUserHelp: 'එක් අයෙකුට ඔහුගේ/ඇයගේ භූමිකාවට වඩා වෙනස් ටැබ් දෙන්න (උදා: වැටුප් කටයුතු කරන සේවකයෙක්).',
          acPerson: 'පුද්ගලයා', acCustom: 'මෙම පුද්ගලයාට වෙනම ටැබ් භාවිතා කරන්න', acSave: '💾 ප්‍රවේශය සහ ඊමේල් සුරකින්න',
          acNote: 'ටැබ් එකක් සැඟවූ විට එහි දත්ත සේවාදායකයෙන්ද අවහිර වේ. ටැබ් එකක් පෙන්වූ විට එහි ක්‍රියාද එම පුද්ගලයාට ලැබේ.' }
  },
  html: () => `
    <style>.acrow{align-items:flex-start;padding:6px 0;border-bottom:1px solid #eee}.acrow input{margin-top:4px}
      #acRoles td.c,#acRoles th.c{text-align:center}#acRoles input{width:auto;transform:scale(1.3)}</style>
    <div class="card">
      <h2>${esc(t('acEmailTitle'))}</h2>
      <p class="muted">${esc(t('acEmailHelp'))}</p>
      <div id="acEmails"></div>
    </div>
    <div class="card">
      <h2>${esc(t('acTabsTitle'))}</h2>
      <p class="muted">${esc(t('acTabsHelp'))}</p>
      <div class="tablewrap"><table id="acRoles"></table></div>
    </div>
    <div class="card">
      <h2>${esc(t('acUserTitle'))}</h2>
      <p class="muted">${esc(t('acUserHelp'))}</p>
      <label>${esc(t('acPerson'))}</label><select id="acUser" onchange="Access.showUser()"></select>
      <label class="check"><input type="checkbox" id="acCustom" onchange="Access.toggleCustom()"> ${esc(t('acCustom'))}</label>
      <div id="acUserPages" class="grid2"></div>
    </div>
    <div class="card">
      <p class="muted">${esc(t('acNote'))}</p>
      <button class="btn blue full" id="acSave" onclick="Access.save()">${esc(t('acSave'))}</button>
    </div>`,
  load: Access.load
});
