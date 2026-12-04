// ===== Home page: Check IN / OUT =====
const Home = {
  deviceId() {
    try {
      let id = localStorage.getItem('labDeviceId');
      if (!id) {
        id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
          : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
        localStorage.setItem('labDeviceId', id);
      }
      return id;
    } catch (e) { return null; }
  },

  busy(b) { $('inBtn').disabled = b; $('outBtn').disabled = b; },

  // Today's IN/OUT sessions under the buttons
  renderToday() {
    const r = me.todayRecs || { sessions: [], hours: 0, isIn: false };
    $('nowStatus').innerHTML = r.sessions.length
      ? (r.isIn ? '<span class="tag s-present">' + esc(t('nowIn')) + '</span>' : '<span class="tag s-off">' + esc(t('nowOut')) + '</span>')
      : '';
    $('inBtn').classList.toggle('dim', r.isIn);
    $('outBtn').classList.toggle('dim', !r.isIn);
    $('todayList').innerHTML = r.sessions.length
      ? '<table><tr><th>#</th><th>IN</th><th>OUT</th><th>' + esc(t('hoursLbl')) + '</th></tr>' +
        r.sessions.map((s, i) => '<tr><td>' + (i + 1) + '</td><td>' + (s.in || '-').slice(0, 5) + '</td><td>' + (s.out ? s.out.slice(0, 5) : '…') +
          '</td><td>' + (s.h || '') + '</td></tr>').join('') +
        '<tr><td colspan="3"><b>' + esc(t('totalToday')) + '</b></td><td><b>' + r.hours + '</b></td></tr></table>'
      : '<span class="muted">' + esc(t('noRecordsToday')) + '</span>';
  },

  mark(type) {
    const deviceId = Home.deviceId();
    if (!deviceId) return show(t('noStorage'), 'err');
    if (!navigator.geolocation) return show(t('noGps'), 'err');
    Home.busy(true);
    show(t('gettingLocation'));
    navigator.geolocation.getCurrentPosition(pos => {
      show(t('saving'));
      api('mark', { type: type, deviceId: deviceId, lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy })
        .then(res => {
          Home.busy(false); show(res.msg, res.ok ? 'ok' : 'err');
          if (res.todayRecs) { me.todayRecs = res.todayRecs; Home.renderToday(); }
        })
        .catch(() => Home.busy(false));
    }, () => { Home.busy(false); show(t('locationError'), 'err'); },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  }
};

registerPage({
  id: 'home', order: 1, level: 1, icon: '🏠', label: 'nav_home',
  strings: {
    en: { nowIn: 'You are IN now', nowOut: 'You are OUT now', hoursLbl: 'Hours', totalToday: 'Total today', noRecordsToday: 'No check-ins today yet.', todayTitle: 'Today',
          nav_home: 'Home', hello: 'Hello, {name} 👋', todayShift: "Today's shift:", noShiftToday: 'No shift in the roster today', checkIn: 'CHECK IN', checkOut: 'CHECK OUT' },
    si: { nowIn: 'ඔබ දැන් ඇතුළත (IN)', nowOut: 'ඔබ දැන් පිටත (OUT)', hoursLbl: 'පැය', totalToday: 'අද මුළු පැය', noRecordsToday: 'අද තවම සටහන් නැත.', todayTitle: 'අද',
          nav_home: 'මුල් පිටුව', hello: 'ආයුබෝවන්, {name} 👋', todayShift: 'අද shift එක:', noShiftToday: 'අද රොස්ටරයේ shift එකක් නැත', checkIn: 'පැමිණීම (IN)', checkOut: 'පිටවීම (OUT)' }
  },
  html: () => `
    <div class="card center">
      <div style="font-size:20px">${esc(t('hello', { name: me.name }))}</div>
      <div class="muted">${esc(me.email)} · ${esc(t('role_' + me.role))}</div>
      <div style="margin:14px 0;font-size:16px">${me.todayShift
        ? esc(t('todayShift')) + ' <b>' + esc(me.todayShift) + '</b>'
        : '<span class="muted">' + esc(t('noShiftToday')) + '</span>'}</div>
      <button class="big green" id="inBtn" onclick="Home.mark('IN')">${esc(t('checkIn'))}</button>
      <button class="big red" id="outBtn" onclick="Home.mark('OUT')">${esc(t('checkOut'))}</button>
      <button class="link" onclick="logout()">${esc(t('logout'))}</button>
    </div>
    <div class="card">
      <h2>${esc(t('todayTitle'))} <span id="nowStatus"></span></h2>
      <div class="tablewrap" id="todayList"></div>
    </div>
    <style>.big.dim{opacity:.45}</style>`,
  load: () => Home.renderToday()
});
