// ===== core.js — Login, menu, page system, API calls, helpers =====
// v10: tabs follow Admin > Access settings
// v11: lab name / logo from Admin > Settings > Lab details
// v12: menu in groups (top row) with sub-tabs (second row)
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

/* ---------- Lab name & logo (branding) ---------- */
let BRAND = (function () { try { return JSON.parse(localStorage.getItem('brand') || 'null'); } catch (e) { return null; } })();
function appName() { return (BRAND && BRAND.name) || t('appTitle'); }
function setBrand(b) {
  BRAND = b;
  try { localStorage.setItem('brand', JSON.stringify(b)); } catch (e) { }
  renderStatic();
}
function loadBranding() {
  fetch(APP_CONFIG.API_URL + '?action=branding').then(r => r.json())
    .then(b => { if (b && b.ok) setBrand(b); }).catch(() => { });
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
  const logo = BRAND && BRAND.logo;
  document.title = appName();
  $('appTitle').innerHTML = (logo ? '<img src="' + logo + '" alt="" class="hlogo">' : '🧪 ') + esc(appName());
  let lb = $('loginBrand');
  if (!lb) { lb = document.createElement('div'); lb.id = 'loginBrand'; $('loginBox').insertBefore(lb, $('loginBox').firstChild); }
  lb.innerHTML = (logo ? '<img src="' + logo + '" alt="" class="llogo">' : '<div style="font-size:44px">🧪</div>') +
    '<h2 style="margin:8px 0 4px">' + esc(appName()) + '</h2>' +
    (BRAND && (BRAND.address || BRAND.phone) ? '<div class="muted">' + esc([BRAND.address, BRAND.phone].filter(Boolean).join(' · ')) + '</div>' : '');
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

/* ---------- Menu groups (v12) ----------
 * The top row shows groups. The second row shows the tabs inside the chosen group.
 * A new page joins a group with  group: 'stock'  in its registerPage({...}).
 * A group with no visible tabs is hidden. A group with one tab has no second row.
 */
const GROUPS = [
  { id: 'home',     icon: '🏠', label: 'g_home',     order: 1 },
  { id: 'me',       icon: '👤', label: 'g_me',       order: 2 },
  { id: 'attend',   icon: '🕐', label: 'g_attend',   order: 3 },
  { id: 'team',     icon: '👥', label: 'g_team',     order: 4 },
  { id: 'stock',    icon: '📦', label: 'g_stock',    order: 5 },   // Inventory (coming)
  { id: 'finance',  icon: '💵', label: 'g_finance',  order: 6 },   // Sales, expenses (coming)
  { id: 'admin',    icon: '⚙️', label: 'g_admin',    order: 9 }
];
// Group of pages that were made before groups existed
const PAGE_GROUP = {
  home: 'home',
  my: 'me', leave: 'me', payslips: 'me',
  roster: 'attend', monthview: 'attend', overtime: 'attend', report: 'attend',
  approve: 'team', payroll: 'team', staff: 'team', paysetup: 'team',
  settings: 'admin', access: 'admin'
};
let currentGroup = 'home';
const lastPageInGroup = {};

addStrings({
  en: { g_home: 'Home', g_me: 'Me', g_attend: 'Attendance', g_team: 'Team & Pay', g_stock: 'Inventory', g_finance: 'Finance', g_admin: 'Admin' },
  si: { g_home: 'මුල', g_me: 'මම', g_attend: 'පැමිණීම', g_team: 'කණ්ඩායම', g_stock: 'තොග', g_finance: 'මූල්‍ය', g_admin: 'පරිපාලන' }
});

function groupOf(p) { return p.group || PAGE_GROUP[p.id] || 'admin'; }
function visiblePages(gid) { return PAGES.filter(p => canSee(p) && groupOf(p) === gid); }

function buildNav() {
  $('nav').innerHTML =
    '<div class="nav1">' + GROUPS.filter(g => visiblePages(g.id).length)
      .map(g => '<button id="grp-' + g.id + '" onclick="goGroup(\'' + g.id + '\')"><span class="gi">' + g.icon + '</span><span class="gl">' + esc(t(g.label)) + '</span></button>').join('') +
    '</div><div class="nav2" id="nav2"></div>';
  buildSubNav();
}

function buildSubNav() {
  const pages = visiblePages(currentGroup);
  const box = $('nav2');
  if (!box) return;
  box.innerHTML = pages.length > 1
    ? pages.map(p => '<button id="nav-' + p.id + '" onclick="go(\'' + p.id + '\')">' + p.icon + ' ' + esc(t(p.label)) + '</button>').join('')
    : '';
  box.classList.toggle('hide', pages.length <= 1);
  document.querySelectorAll('.nav1 button').forEach(b => b.classList.toggle('active', b.id === 'grp-' + currentGroup));
  document.querySelectorAll('.nav2 button').forEach(b => b.classList.toggle('active', b.id === 'nav-' + currentPage));
  const ab = $('nav-' + currentPage); if (ab) ab.scrollIntoView({ inline: 'center', block: 'nearest' });
  const gb = $('grp-' + currentGroup); if (gb) gb.scrollIntoView({ inline: 'center', block: 'nearest' });
}

function goGroup(gid) {
  const pages = visiblePages(gid);
  if (!pages.length) return;
  const last = pages.find(p => p.id === lastPageInGroup[gid]);
  go((last || pages[0]).id);
}

function go(id) {
  const p = PAGES.find(x => x.id === id && canSee(x)) || PAGES.find(x => x.id === 'home');
  currentPage = p.id;
  currentGroup = groupOf(p);
  lastPageInGroup[currentGroup] = p.id;
  if (p.beforeRender) p.beforeRender();
  $('pages').innerHTML = '<section id="p-' + p.id + '" class="page">' + p.html() + '</section>';
  buildSubNav();
  if (p.load) p.load();
  window.scrollTo(0, 0);
}

/* ---------- Start ---------- */
setInterval(() => { $('clock').textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo' }); }, 1000);
document.addEventListener('DOMContentLoaded', () => {
  const st = document.createElement('style');
  st.textContent = '.hlogo{height:28px;max-width:80px;vertical-align:middle;margin-right:8px;border-radius:4px;background:#fff}' +
    '.llogo{max-height:90px;max-width:200px}' +
    // v12: two-row menu
    'nav#nav{display:block;padding:0;overflow:visible}' +
    '.nav1,.nav2{display:flex;overflow-x:auto;gap:4px;padding:6px;scrollbar-width:none}' +
    '.nav1::-webkit-scrollbar,.nav2::-webkit-scrollbar{display:none}' +
    '.nav1 button{flex:1 0 auto;min-width:64px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 8px;border-radius:12px;background:none;font-size:12px}' +
    '.nav1 button .gi{font-size:20px}.nav1 button.active{background:#1a4d7a;color:#fff}' +
    '.nav2{background:#eef3f8;border-top:1px solid #dde6ef}' +
    '.nav2 button{background:#fff;font-size:13px;padding:8px 12px}.nav2 button.active{background:#1a4d7a;color:#fff}';
  document.head.appendChild(st);
  renderStatic();
  loadBranding();
});
