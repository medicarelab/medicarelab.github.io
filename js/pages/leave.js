// ===== Leave page: request leave, my requests =====
const Leave = {
  load() {
    $('lvFrom').value = $('lvFrom').value || todayISO();
    $('lvTo').value = $('lvTo').value || todayISO();
    show(t('loading'));
    api('myData', { month: todayISO().slice(0, 7) }).then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      $('lvType').innerHTML = res.leaveTypes.map(x => {
        const b = res.balances.find(y => y.type === x);
        return '<option value="' + esc(x) + '">' + esc(x) + (b && b.left != null ? ' (' + t('remaining') + ' ' + b.left + ')' : '') + '</option>';
      }).join('');
      $('lvList').innerHTML = res.leaves.length ? res.leaves.map(l =>
        '<div class="item"><b>' + esc(l.type) + '</b> · ' + l.from + (l.to !== l.from ? ' → ' + l.to : '') + ' (' + l.days + ' ' + t('days') + ') ' + leaveTag(l.status) +
        (l.reason ? '<div class="muted">' + esc(l.reason) + '</div>' : '') +
        (l.status === 'Pending' ? '<button class="btn grey sm" style="margin-top:6px" onclick="Leave.cancel(\'' + esc(l.id) + '\')">' + esc(t('cancel')) + '</button>' : '') +
        '</div>').join('') : '<p class="muted">' + esc(t('noRequests')) + '</p>';
    }).catch(() => { });
  },

  request() {
    const data = { type: $('lvType').value, from: $('lvFrom').value, to: $('lvTo').value, reason: $('lvReason').value };
    $('lvBtn').disabled = true; show(t('sending'));
    api('requestLeave', data).then(res => {
      $('lvBtn').disabled = false; show(res.msg, res.ok ? 'ok' : 'err');
      if (res.ok) { $('lvReason').value = ''; Leave.load(); }
    }).catch(() => { $('lvBtn').disabled = false; });
  },

  cancel(id) {
    api('cancelLeave', { id: id }).then(res => { show(res.msg, res.ok ? 'ok' : 'err'); if (res.ok) Leave.load(); }).catch(() => { });
  }
};

registerPage({
  id: 'leave', order: 3, level: 1, icon: '🌴', label: 'nav_leave',
  strings: {
    en: { nav_leave: 'Leave', requestLeave: 'Request Leave', leaveType: 'Leave type', from: 'From', to: 'To', reason: 'Reason',
          sendRequest: 'Send request', myRequests: 'My Requests', noRequests: 'No requests yet.' },
    si: { nav_leave: 'නිවාඩු', requestLeave: 'නිවාඩු ඉල්ලන්න', leaveType: 'නිවාඩු වර්ගය', from: 'සිට', to: 'දක්වා', reason: 'හේතුව',
          sendRequest: 'ඉල්ලීම යවන්න', myRequests: 'මගේ ඉල්ලීම්', noRequests: 'තවම ඉල්ලීම් නැත.' }
  },
  html: () => `
    <div class="card">
      <h2>${esc(t('requestLeave'))}</h2>
      <label>${esc(t('leaveType'))}</label><select id="lvType"></select>
      <div class="grid2">
        <div><label>${esc(t('from'))}</label><input type="date" id="lvFrom"></div>
        <div><label>${esc(t('to'))}</label><input type="date" id="lvTo"></div>
      </div>
      <label>${esc(t('reason'))}</label><textarea id="lvReason" rows="2" maxlength="300"></textarea>
      <button class="btn blue full" id="lvBtn" onclick="Leave.request()">${esc(t('sendRequest'))}</button>
    </div>
    <div class="card"><h2>${esc(t('myRequests'))}</h2><div id="lvList"></div></div>`,
  load: Leave.load
});
