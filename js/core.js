// ===== core.js — Login, menu, page system, API calls, helpers =====
// v10: tabs follow Admin > Access settings
// To add a new page: create js/pages/yourpage.js that calls registerPage({...}),
// then add one <script> line for it in index.html.

const LEVEL = { staff: 1, manager: 2, admin: 3 };
const PAGES = [];
let token = null, me = null, currentPage = null;

function registerPage(p) {
  if (p.strings) addStrings(p.strings);
  PAGES.push(p);
  PAGES.sort((a, b) => (a.order || 99) - (b.order || 99));
}

/* ---------- small helpers ---------- */
function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
let toastTimer;
function show(text, cls) {
  const m = $('msg');
  m.textContent = text || '';
  m.className = text ? (cls || 'info') : '';
  clearTimeout(toastTimer);
  if (text) toastTimer = setTimeout(() => { m.className = ''; }, cls === 'err' ? 6000 : 3500);
}
function todayISO() { return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' }); }
function addDaysISO(d, n) { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
function dayName(d) {
  return new Date(d + 'T00:00:00Z').toLocaleDateString(LANG === 'si' ? 'si-LK' : 'en-GB', { weekday: 'short', timeZone: 'UTC' });
}
function statusTag(code, extra) {
  return '<span class="tag s-' + esc(code) + '">' + esc(t('st_' + code)) + (extra ? ' (' + esc(extra) + ')' : '') + '</span>';
}
function leaveTag(status) {
  return '<span class="tag l-' + esc(status) + '">' + esc(t('ls_' + status)) + '</span>';
}

/* ---------- API ---------- */
function api(action, data) {
  data = data || {};
  data.action = action; data.token = token; data.lang = LANG;
  return fetch(APP_CONFIG.API_URL, { method: 'POST', body: JSON.stringify(data) })
    .then(r => r.json())
    .then(res => {
      if (!res.ok && String(res.msg).indexOf('EXPIRED') === 0) {
        logout();
        try { google.accounts.id.prompt(); } catch (e) { }
        throw new Error(t('expiredClient'));
      }
      return res;
    })
    .catch(err => {
      show(String(err.message).indexOf('fetch') >= 0 ? t('checkInternet') : err.message, 'err');
      throw err;
    });
}

/* ---------- Language ---------- */
function setLang(l) {
  LANG = l;
  try { localStorage.setItem('lang', l); } catch (e) { }
  document.documentElement.lang = l;
  renderStatic();
  if (me) { buildNav(); go(currentPage || 'home'); }
}

function renderStatic() {
  document.title = t('appTitle');
  $('appTitle').textContent = '🧪 ' + t('appTitle');
  $('signInPrompt').textContent = t('signInPrompt');
  $('langEn').classList.toggle('on', LANG === 'en');
  $('langSi').classList.toggle('on', LANG === 'si');
}

/* ---------- Login ---------- */
window.onGoogleLibraryLoad = function () {
  google.accounts.id.initialize({ client_id: APP_CONFIG.CLIENT_ID, callback: onSignIn, auto_select: true });
  google.accounts.id.renderButton($('gbtn'), { theme: 'filled_blue', size: 'large', width: 280 });
  google.accounts.id.prompt();
};

function onSignIn(resp) {
  token = resp.credential;
  show(t('signingIn'));
  api('login').then(res => {
    if (!res.ok) { token = null; return show(res.msg, 'err'); }
    me = res;
    // Ask which tabs this person may see (Admin > Access). Old servers without it: use role levels.
    return api('myAccess').then(acc => { me.pages = acc && acc.ok ? acc.pages : null; }, () => { me.pages = null; })
      .then(() => {
        $('loginBox').classList.add('hide');
        $('nav').classList.remove('hide');
        buildNav();
        go('home');
        show('');
      });
  }).catch(() => { });
}

function logout() {
  token = null; me = null; currentPage = null;
  try { google.accounts.id.disableAutoSelect(); } catch (e) { }
  $('pages').innerHTML = '';
  $('nav').classList.add('hide');
  $('loginBox').classList.remove('hide');
}

/* ---------- Menu + pages ---------- */
function canSee(p) {
  if (!me) return false;
  if (p.id === 'home') return true;
  if (Array.isArray(me.pages)) return me.pages.indexOf(p.id) >= 0;
  return LEVEL[me.role] >= (p.level || 1);
}

function buildNav() {
  $('nav').innerHTML = PAGES.filter(canSee)
    .map(p => '<button id="nav-' + p.id + '" onclick="go(\'' + p.id + '\')">' + p.icon + ' ' + esc(t(p.label)) + '</button>').join('');
}

function go(id) {
  const p = PAGES.find(x => x.id === id && canSee(x)) || PAGES.find(x => x.id === 'home');
  currentPage = p.id;
  if (p.beforeRender) p.beforeRender();
  $('pages').innerHTML = '<section id="p-' + p.id + '" class="page">' + p.html() + '</section>';
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  const nb = $('nav-' + p.id);
  if (nb) { nb.classList.add('active'); nb.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  if (p.load) p.load();
  window.scrollTo(0, 0);
}

/* ---------- Start ---------- */
setInterval(() => { $('clock').textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo' }); }, 1000);
document.addEventListener('DOMContentLoaded', renderStatic);
