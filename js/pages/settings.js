// ===== Settings page: lab details (name, logo...), lab location map, shifts, leave types, late grace (Admin) =====
// v11: Lab details card
const Settings = {
  map: null, marker: null, circle: null, logo: '',

  /* ----- Lab details (branding) ----- */
  loadBrand() {
    fetch(APP_CONFIG.API_URL + '?action=branding').then(r => r.json()).then(b => {
      if (!b || !b.ok) return;
      $('bName').value = b.name || ''; $('bAddress').value = b.address || '';
      $('bPhone').value = b.phone || ''; $('bEmail').value = b.email || '';
      Settings.logo = b.logo || ''; Settings.showLogo();
    }).catch(() => { });
  },
  showLogo() {
    $('bLogoPrev').innerHTML = Settings.logo ? '<img src="' + Settings.logo + '" style="max-height:80px;max-width:200px;border:1px solid #eee;border-radius:6px">' : '<span class="muted">-</span>';
    $('bLogoDel').classList.toggle('hide', !Settings.logo);
  },
  // Makes the picture small (max 200px) so it can be saved
  pickLogo(input) {
    const f = input.files && input.files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      const make = (max, jpeg, q) => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
        const g = c.getContext('2d');
        if (jpeg) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
        g.drawImage(img, 0, 0, c.width, c.height);
        return jpeg ? c.toDataURL('image/jpeg', q) : c.toDataURL('image/png');
      };
      let url = make(200, false);
      if (url.length > 40000) url = make(200, true, 0.85);
      if (url.length > 40000) url = make(140, true, 0.75);
      if (url.length > 40000) return show(t('bTooBig'), 'err');
      Settings.logo = url; Settings.showLogo();
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => show(t('bTooBig'), 'err');
    img.src = URL.createObjectURL(f);
  },
  removeLogo() { Settings.logo = ''; Settings.showLogo(); $('bLogoFile').value = ''; },
  saveBrand() {
    $('bSave').disabled = true; show(t('saving'));
    api('saveBranding', { name: $('bName').value, address: $('bAddress').value, phone: $('bPhone').value, email: $('bEmail').value, logo: Settings.logo })
      .then(res => {
        $('bSave').disabled = false; show(res.msg, res.ok ? 'ok' : 'err');
        if (res.ok) setBrand({ ok: true, name: res.name, address: res.address, phone: res.phone, email: res.email, logo: res.logo });
      }).catch(() => { $('bSave').disabled = false; });
  },

  // The page is re-drawn every time, so remove the old map first
  beforeRender() { if (Settings.map) { Settings.map.remove(); Settings.map = null; } },

  load() {
    Settings.loadBrand();
    show(t('loading'));
    api('config').then(res => {
      if (!res.ok) return show(res.msg, 'err');
      show('');
      const s = res.location;
      $('radius').value = s.MAX_DISTANCE;
      $('cfGrace').value = s.LATE_GRACE_MIN;
      Settings.initMap(s);
      $('cfShifts').innerHTML = '<tr><th>' + t('shiftName') + '</th><th>' + t('start') + '</th><th>' + t('end') + '</th><th></th></tr>';
      res.shifts.forEach(x => Settings.addShift(x));
      $('cfTypes').innerHTML = '<tr><th>' + t('leaveType') + '</th><th>' + t('daysPerYear') + '</th><th></th></tr>';
      res.leaveTypes.forEach(x => Settings.addType(x));
    }).catch(() => { });
  },

  addShift(x) {
    x = x || { name: '', start: '', end: '' };
    const tr = document.createElement('tr');
    tr.innerHTML = '<td><input class="sh-name" value="' + esc(x.name) + '"></td><td><input type="time" class="sh-start" value="' + esc(x.start) + '"></td>' +
      '<td><input type="time" class="sh-end" value="' + esc(x.end) + '"></td><td><button class="btn red sm" onclick="this.closest(\'tr\').remove()">✖</button></td>';
    $('cfShifts').appendChild(tr);
  },
  addType(x) {
    x = x || { type: '', days: 0 };
    const tr = document.createElement('tr');
    tr.innerHTML = '<td><input class="lt-type" value="' + esc(x.type) + '"></td><td><input type="number" min="0" class="lt-days" value="' + esc(x.days) + '"></td>' +
      '<td><button class="btn red sm" onclick="this.closest(\'tr\').remove()">✖</button></td>';
    $('cfTypes').appendChild(tr);
  },

  saveConfig() {
    const shifts = Array.from(document.querySelectorAll('#cfShifts tr')).filter(tr => tr.querySelector('.sh-name'))
      .map(tr => ({ name: tr.querySelector('.sh-name').value, start: tr.querySelector('.sh-start').value, end: tr.querySelector('.sh-end').value }));
    const leaveTypes = Array.from(document.querySelectorAll('#cfTypes tr')).filter(tr => tr.querySelector('.lt-type'))
      .map(tr => ({ type: tr.querySelector('.lt-type').value, days: tr.querySelector('.lt-days').value }));
    $('cfSave').disabled = true; show(t('saving'));
    api('saveConfig', { shifts: shifts, leaveTypes: leaveTypes, grace: $('cfGrace').value })
      .then(res => { $('cfSave').disabled = false; show(res.msg, res.ok ? 'ok' : 'err'); })
      .catch(() => { $('cfSave').disabled = false; });
  },

  initMap(s) {
    const ll = L.latLng(s.LAB_LAT, s.LAB_LNG);
    Settings.map = L.map('map').setView(ll, 18);
    const street = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' });
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imagery © Esri' });
    sat.addTo(Settings.map);
    L.control.layers({ [t('satellite')]: sat, [t('mapView')]: street }).addTo(Settings.map);
    Settings.marker = L.marker(ll, { draggable: true }).addTo(Settings.map);
    Settings.circle = L.circle(ll, { radius: s.MAX_DISTANCE, color: '#2e8b57' }).addTo(Settings.map);
    Settings.marker.on('drag', () => Settings.moveTo(Settings.marker.getLatLng(), false));
    Settings.map.on('click', e => Settings.moveTo(e.latlng, false));
    setTimeout(() => Settings.map && Settings.map.invalidateSize(), 200);
    Settings.updateCoords();
  },
  moveTo(ll, pan) {
    Settings.marker.setLatLng(ll); Settings.circle.setLatLng(ll);
    if (pan) Settings.map.setView(ll, Math.max(Settings.map.getZoom(), 18));
    Settings.updateCoords();
  },
  updateCircle() { const r = Number($('radius').value); if (Settings.circle && r > 0) Settings.circle.setRadius(r); },
  updateCoords() { const p = Settings.marker && Settings.marker.getLatLng(); $('coords').textContent = p ? p.lat.toFixed(6) + ', ' + p.lng.toFixed(6) : ''; },

  useMyLocation() {
    if (!navigator.geolocation) return show(t('noGps'), 'err');
    $('hereBtn').disabled = true; show(t('gettingLocation'));
    navigator.geolocation.getCurrentPosition(pos => {
      $('hereBtn').disabled = false;
      Settings.moveTo(L.latLng(pos.coords.latitude, pos.coords.longitude), true);
      show(t('locationFound', { acc: Math.round(pos.coords.accuracy) }), 'ok');
    }, () => { $('hereBtn').disabled = false; show(t('locationError'), 'err'); },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  },

  saveLocation() {
    const p = Settings.marker.getLatLng();
    $('locSave').disabled = true; show(t('saving'));
    api('saveLocation', { lat: p.lat, lng: p.lng, max: Number($('radius').value) })
      .then(res => { $('locSave').disabled = false; show(res.msg, res.ok ? 'ok' : 'err'); })
      .catch(() => { $('locSave').disabled = false; });
  }
};

registerPage({
  id: 'settings', order: 8, level: 3, icon: '⚙️', label: 'nav_settings',
  strings: {
    en: { bTitle: '🏷️ Lab details', bHelp: 'Shown in the app header, on the login screen and on payslips.', bName: 'Lab name',
          bAddress: 'Address', bPhone: 'Phone', bEmail: 'Email', bLogo: 'Logo', bChoose: 'Choose image', bRemove: 'Remove logo',
          bSave: '💾 Save lab details', bTooBig: 'Could not use this image. Please choose another (PNG or JPG).',
          nav_settings: 'Settings', labLocation: '📍 Lab location',
          locHelp: 'Tap the lab on the map or drag the marker. If you are inside the lab now, press the button below.',
          useMyLoc: '📍 Use my current location', radiusLabel: 'Check-in distance (metres)', saveLocation: '💾 Save location',
          locationFound: 'Location found (±{acc}m). Press "Save location" if it is right.',
          shifts: '🕐 Shifts', shiftHelp: 'A shift without a start time (like "Off") counts as a day off.',
          shiftName: 'Shift name', start: 'Start', end: 'End', addShift: '+ Add shift',
          leaveTypes: '🌴 Leave types', typeHelp: '0 days = no limit (for example, No Pay).', leaveType: 'Leave type', daysPerYear: 'Days / year',
          addType: '+ Add leave type', lateGrace: '⏰ Late grace', graceHelp: 'Minutes after the shift start before someone is marked "Late"',
          saveSettings: '💾 Save settings', satellite: 'Satellite', mapView: 'Map' },
    si: { bTitle: '🏷️ විද්‍යාගාර විස්තර', bHelp: 'යෙදුමේ ශීර්ෂයේ, ලොගින් තිරයේ සහ වැටුප් පත්‍රිකාවල පෙන්වයි.', bName: 'විද්‍යාගාරයේ නම',
          bAddress: 'ලිපිනය', bPhone: 'දුරකථන අංකය', bEmail: 'ඊමේල්', bLogo: 'ලාංඡනය', bChoose: 'රූපය තෝරන්න', bRemove: 'ලාංඡනය ඉවත් කරන්න',
          bSave: '💾 විද්‍යාගාර විස්තර සුරකින්න', bTooBig: 'මෙම රූපය භාවිතා කළ නොහැක. වෙනත් එකක් තෝරන්න (PNG හෝ JPG).',
          nav_settings: 'සැකසුම්', labLocation: '📍 විද්‍යාගාර ස්ථානය',
          locHelp: 'සිතියමේ විද්‍යාගාරය ඔබන්න, නැතහොත් සලකුණ ඇදගෙන යන්න. ඔබ දැන් විද්‍යාගාරය තුළ සිටී නම් පහත බොත්තම ඔබන්න.',
          useMyLoc: '📍 මා දැන් සිටින ස්ථානය ගන්න', radiusLabel: 'පැමිණීම සටහන් කළ හැකි දුර (මීටර්)', saveLocation: '💾 ස්ථානය සුරකින්න',
          locationFound: 'ස්ථානය හමු විය (±{acc}m). නිවැරදි නම් "ස්ථානය සුරකින්න" ඔබන්න.',
          shifts: '🕐 Shifts', shiftHelp: 'ආරම්භක වේලාවක් නැති shift එකක් ("Off" වැනි) නිවාඩු දිනයක් ලෙස ගණන් ගැනේ.',
          shiftName: 'Shift නම', start: 'ආරම්භය', end: 'අවසානය', addShift: '+ Shift එකක් එකතු කරන්න',
          leaveTypes: '🌴 නිවාඩු වර්ග', typeHelp: 'දින 0 = සීමාවක් නැත (උදා: No Pay).', leaveType: 'නිවාඩු වර්ගය', daysPerYear: 'දින / වසර',
          addType: '+ නිවාඩු වර්ගයක් එකතු කරන්න', lateGrace: '⏰ ප්‍රමාද සහන කාලය', graceHelp: 'Shift එක ආරම්භ වී මිනිත්තු කීයකට පසු "ප්‍රමාද" ලෙස සලකන්නේද',
          saveSettings: '💾 සැකසුම් සුරකින්න', satellite: 'චන්ද්‍රිකා', mapView: 'සිතියම' }
  },
  beforeRender: Settings.beforeRender,
  html: () => `
    <div class="card">
      <h2>${esc(t('bTitle'))}</h2>
      <p class="muted">${esc(t('bHelp'))}</p>
      <label>${esc(t('bName'))}</label><input id="bName" maxlength="80">
      <label>${esc(t('bAddress'))}</label><input id="bAddress" maxlength="200">
      <div class="grid2">
        <div><label>${esc(t('bPhone'))}</label><input id="bPhone" type="tel" maxlength="50"></div>
        <div><label>${esc(t('bEmail'))}</label><input id="bEmail" type="email" maxlength="100"></div>
      </div>
      <label>${esc(t('bLogo'))}</label>
      <div class="row"><div id="bLogoPrev"></div>
        <label class="btn grey sm" style="margin:0;color:#fff">${esc(t('bChoose'))}<input type="file" id="bLogoFile" accept="image/*" style="display:none" onchange="Settings.pickLogo(this)"></label>
        <button class="btn red sm hide" id="bLogoDel" onclick="Settings.removeLogo()">${esc(t('bRemove'))}</button></div>
      <button class="btn blue full" id="bSave" onclick="Settings.saveBrand()">${esc(t('bSave'))}</button>
    </div>
    <div class="card">
      <h2>${esc(t('labLocation'))}</h2>
      <p class="muted">${esc(t('locHelp'))}</p>
      <div id="map"></div>
      <div id="coords" class="muted center"></div>
      <button class="btn grey full" id="hereBtn" onclick="Settings.useMyLocation()">${esc(t('useMyLoc'))}</button>
      <label>${esc(t('radiusLabel'))}</label>
      <input id="radius" type="number" min="20" max="2000" step="10" oninput="Settings.updateCircle()">
      <button class="btn blue full" id="locSave" onclick="Settings.saveLocation()">${esc(t('saveLocation'))}</button>
    </div>
    <div class="card">
      <h2>${esc(t('shifts'))}</h2>
      <p class="muted">${esc(t('shiftHelp'))}</p>
      <div class="tablewrap"><table id="cfShifts"></table></div>
      <button class="btn grey sm" style="margin-top:8px" onclick="Settings.addShift()">${esc(t('addShift'))}</button>
      <h3>${esc(t('leaveTypes'))}</h3>
      <p class="muted">${esc(t('typeHelp'))}</p>
      <div class="tablewrap"><table id="cfTypes"></table></div>
      <button class="btn grey sm" style="margin-top:8px" onclick="Settings.addType()">${esc(t('addType'))}</button>
      <h3>${esc(t('lateGrace'))}</h3>
      <label>${esc(t('graceHelp'))}</label>
      <input id="cfGrace" type="number" min="0" max="180">
      <button class="btn blue full" id="cfSave" onclick="Settings.saveConfig()">${esc(t('saveSettings'))}</button>
    </div>`,
  load: Settings.load
});
