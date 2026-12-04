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

  mark(type) {
    const deviceId = Home.deviceId();
    if (!deviceId) return show(t('noStorage'), 'err');
    if (!navigator.geolocation) return show(t('noGps'), 'err');
    Home.busy(true);
    show(t('gettingLocation'));
    navigator.geolocation.getCurrentPosition(pos => {
      show(t('saving'));
      api('mark', { type: type, deviceId: deviceId, lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy })
        .then(res => { Home.busy(false); show(res.msg, res.ok ? 'ok' : 'err'); })
        .catch(() => Home.busy(false));
    }, () => { Home.busy(false); show(t('locationError'), 'err'); },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  }
};

registerPage({
  id: 'home', order: 1, level: 1, icon: '🏠', label: 'nav_home',
  strings: {
    en: { nav_home: 'Home', hello: 'Hello, {name} 👋', todayShift: "Today's shift:", noShiftToday: 'No shift in the roster today', checkIn: 'CHECK IN', checkOut: 'CHECK OUT' },
    si: { nav_home: 'මුල් පිටුව', hello: 'ආයුබෝවන්, {name} 👋', todayShift: 'අද shift එක:', noShiftToday: 'අද රොස්ටරයේ shift එකක් නැත', checkIn: 'පැමිණීම (IN)', checkOut: 'පිටවීම (OUT)' }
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
    </div>`
});
