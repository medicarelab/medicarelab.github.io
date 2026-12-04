// ===== Approvals page: approve / reject leave (Manager+) =====
const Approvals = {
  load() {
    show(t('loading'));
    api('pendingLeaves').then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      $('apList').innerHTML = res.list.length ? res.list.map(l =>
        '<div class="item"><b>' + esc(l.name) + '</b> · ' + esc(l.type) + '<br>' + l.from + (l.to !== l.from ? ' → ' + l.to : '') +
        ' (' + l.days + ' ' + t('days') + ')' + (l.left != null ? ' <span class="muted">· ' + t('remaining') + ' ' + l.left + '</span>' : '') +
        (l.reason ? '<div class="muted">' + esc(l.reason) + '</div>' : '') +
        (l.canDecide
          ? '<div class="row" style="margin-top:8px"><button class="btn green sm" onclick="Approvals.decide(\'' + esc(l.id) + '\',\'Approved\',this)">✔ ' + esc(t('approve')) + '</button>' +
            '<button class="btn red sm" onclick="Approvals.decide(\'' + esc(l.id) + '\',\'Rejected\',this)">✖ ' + esc(t('reject')) + '</button></div>'
          : '<div class="muted">' + esc(t('ownRequestNote')) + '</div>') +
        '</div>').join('') : '<p class="muted">' + esc(t('noPending')) + '</p>';
    }).catch(() => { });
  },
  decide(id, decision, btn) {
    btn.disabled = true;
    api('decideLeave', { id: id, decision: decision }).then(res => { show(res.msg, res.ok ? 'ok' : 'err'); Approvals.load(); })
      .catch(() => { btn.disabled = false; });
  }
};

registerPage({
  id: 'approve', order: 5, level: 2, icon: '✅', label: 'nav_approve',
  strings: {
    en: { nav_approve: 'Approvals', leaveApprovals: 'Leave Approvals', approve: 'Approve', reject: 'Reject',
          ownRequestNote: '(Your own request. Another manager or the admin must approve it.)', noPending: 'No pending requests. 🎉', remaining: 'Remaining' },
    si: { nav_approve: 'අනුමැතීන්', leaveApprovals: 'නිවාඩු අනුමැතීන්', approve: 'අනුමත කරන්න', reject: 'ප්‍රතික්ෂේප කරන්න',
          ownRequestNote: '(ඔබගේම ඉල්ලීමකි. වෙනත් කළමනාකරුවෙකු හෝ පරිපාලක අනුමත කළ යුතුය.)', noPending: 'බලාපොරොත්තු ඉල්ලීම් නැත. 🎉', remaining: 'ඉතිරි' }
  },
  html: () => `<div class="card"><h2>${esc(t('leaveApprovals'))}</h2><div id="apList"></div></div>`,
  load: Approvals.load
});
