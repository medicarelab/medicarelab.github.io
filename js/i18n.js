// ===== i18n.js — Language system + common words =====
// Each page file adds its own words with addStrings({ en: {...}, si: {...} }).

const STR = { en: {}, si: {} };
let LANG = (function () {
  try { return localStorage.getItem('lang') || APP_CONFIG.DEFAULT_LANG || 'en'; } catch (e) { return 'en'; }
})();

function addStrings(s) {
  Object.assign(STR.en, s.en || {});
  Object.assign(STR.si, s.si || {});
}

function t(key, params) {
  let s = (STR[LANG] && STR[LANG][key] != null) ? STR[LANG][key] : (STR.en[key] != null ? STR.en[key] : key);
  if (params) s = String(s).replace(/\{(\w+)\}/g, (all, k) => params[k] != null ? params[k] : all);
  return s;
}

addStrings({
  en: {
    appTitle: 'Lab Management',
    signInPrompt: 'Sign in with your Gmail account',
    loading: 'Loading...', saving: 'Saving...', signingIn: 'Signing in...', sending: 'Sending...',
    checkInternet: 'Please check your internet connection.',
    expiredClient: 'Your login expired. Please sign in again.',
    save: 'Save', cancel: 'Cancel', edit: 'Edit', logout: 'Logout', back: 'Back',
    days: 'days', month: 'Month', date: 'Date', shift: 'Shift', time: 'Time', status: 'Status',
    name: 'Name', email: 'Email', role: 'Role', active: 'Active', phone: 'Phone', type: 'Type',
    role_staff: 'Staff', role_manager: 'Manager', role_admin: 'Admin',
    st_present: 'Present', st_late: 'Late', st_absent: 'Absent', st_leave: 'Leave', st_off: 'Off', st_notyet: 'Not yet', st_none: '-',
    ls_Pending: 'Pending', ls_Approved: 'Approved', ls_Rejected: 'Rejected', ls_Cancelled: 'Cancelled',
    gettingLocation: 'Getting your location...',
    locationError: 'Could not get your location. Turn on Location and tap "Allow".',
    noGps: 'GPS is not available on this phone.',
    noStorage: 'This browser cannot save data. Please open in Chrome.'
  },
  si: {
    appTitle: 'විද්‍යාගාර කළමනාකරණය',
    signInPrompt: 'ඔබගේ Gmail ගිණුමෙන් ලොග් වන්න',
    loading: 'පූරණය වෙමින්...', saving: 'සුරකිමින්...', signingIn: 'ලොග් වෙමින්...', sending: 'යවමින්...',
    checkInternet: 'අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කරන්න.',
    expiredClient: 'ලොගින් කාලය ඉකුත් විය. නැවත ලොග් වන්න.',
    save: 'සුරකින්න', cancel: 'අවලංගු කරන්න', edit: 'වෙනස් කරන්න', logout: 'ඉවත් වන්න', back: 'ආපසු',
    days: 'දින', month: 'මාසය', date: 'දිනය', shift: 'Shift', time: 'වේලාව', status: 'තත්ත්වය',
    name: 'නම', email: 'ඊමේල්', role: 'භූමිකාව', active: 'සක්‍රිය', phone: 'දුරකථනය', type: 'වර්ගය',
    role_staff: 'සේවක', role_manager: 'කළමනාකරු', role_admin: 'පරිපාලක',
    st_present: 'පැමිණ ඇත', st_late: 'ප්‍රමාද', st_absent: 'නොපැමිණි', st_leave: 'නිවාඩු', st_off: 'විවේක දිනය', st_notyet: 'තවම නැත', st_none: '-',
    ls_Pending: 'බලාපොරොත්තුවෙන්', ls_Approved: 'අනුමතයි', ls_Rejected: 'ප්‍රතික්ෂේපිතයි', ls_Cancelled: 'අවලංගුයි',
    gettingLocation: 'ඔබගේ ස්ථානය ලබා ගනිමින්...',
    locationError: 'ස්ථානය ලබා ගත නොහැක. Location ON කර "Allow" ඔබන්න.',
    noGps: 'මෙම දුරකථනයේ GPS නැත.',
    noStorage: 'මෙම බ්‍රවුසරයට දත්ත සුරැකිය නොහැක. Chrome මගින් විවෘත කරන්න.'
  }
});
