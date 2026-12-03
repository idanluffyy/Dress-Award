// Best Dress Award voting - Google Apps Script
// Set ADMIN_PIN in Project Settings > Script properties. Never write it in the code.
const ADMIN_PIN = PropertiesService.getScriptProperties().getProperty('ADMIN_PIN');
const EVENT_NAME = 'Annual Dinner 2026';

function doGet(e) {
  const t = HtmlService.createTemplateFromFile('Index');
  const page = (e && e.parameter && e.parameter.page) || 'vote';
  t.page = ['vote', 'screen', 'admin'].indexOf(page) >= 0 ? page : 'vote';
  t.url = ScriptApp.getService().getUrl();
  t.eventName = EVENT_NAME;
  return t.evaluate().setTitle('Best Dress Award')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sheet_(name, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(header); }
  return s;
}
function candidates_() { return sheet_('Candidates', ['ID', 'Name', 'Category', 'Photo']); }
function votes_() { return sheet_('Votes', ['Time', 'Staff ID', 'Female ID', 'Male ID']); }
function rows_(s) { return s.getDataRange().getValues().slice(1); }
function setting_(k) { return PropertiesService.getScriptProperties().getProperty(k) === 'yes'; }
function list_() {
  return rows_(candidates_()).map(r => ({ id: String(r[0]), name: String(r[1]), category: String(r[2]), photo: String(r[3]) }));
}
function checkPin_(pin) {
  if (!ADMIN_PIN) throw new Error('Add the ADMIN_PIN script property first.');
  if (String(pin) !== ADMIN_PIN) throw new Error('Wrong PIN.');
}
function locked_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { const out = fn(); SpreadsheetApp.flush(); return out; } finally { lock.releaseLock(); }
}

function getBallot() { return { open: setting_('open'), candidates: list_() }; }

function submitVote(staffId, femaleId, maleId) {
  const id = String(staffId || '').trim().toUpperCase();
  if (!/^[A-Z0-9-]{2,20}$/.test(id)) throw new Error('Enter a valid staff ID (letters, numbers or dash).');
  return locked_(() => {
    if (!setting_('open')) throw new Error('Voting is closed.');
    const all = list_();
    const ok = (cid, cat) => all.some(c => c.id === cid && c.category === cat);
    if (!ok(femaleId, 'Female') || !ok(maleId, 'Male')) throw new Error('Choose one female and one male.');
    // Compare without leading apostrophe so IDs such as 00123 stay unique
    if (rows_(votes_()).some(r => String(r[1]).replace(/^'/, '') === id)) throw new Error('This staff ID has already voted.');
    votes_().appendRow([new Date(), "'" + id, femaleId, maleId]);
    return true;
  });
}

function tally_() {
  const votes = rows_(votes_());
  const all = list_();
  const top = (cat, col) => {
    const sorted = all.filter(c => c.category === cat)
      .map(c => ({ name: c.name, photo: c.photo, votes: votes.filter(v => String(v[col]) === c.id).length }))
      .filter(c => c.votes > 0)
      .sort((a, b) => b.votes - a.votes);
    // Equal votes share the same rank; ties for 3rd place are all shown
    sorted.forEach((c, i) => c.rank = i && c.votes === sorted[i - 1].votes ? sorted[i - 1].rank : i + 1);
    return sorted.filter(c => c.rank <= 3);
  };
  return { total: votes.length, female: top('Female', 2), male: top('Male', 3) };
}

// Public screen: results are sent only after the organiser reveals them
function getScreen() {
  const reveal = setting_('reveal');
  const t = reveal ? tally_() : { total: rows_(votes_()).length, female: [], male: [] };
  t.reveal = reveal;
  t.open = setting_('open');
  return t;
}

function adminData(pin) {
  checkPin_(pin);
  return { open: setting_('open'), reveal: setting_('reveal'), candidates: list_(), results: tally_() };
}

function addCandidate(pin, name, category, photo) {
  checkPin_(pin);
  name = String(name || '').trim().replace(/^[=+\-@']+/, '').slice(0, 60);
  if (!name) throw new Error('Enter a name.');
  if (category !== 'Female' && category !== 'Male') throw new Error('Choose a category.');
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(photo) || photo.length > 49000) throw new Error('Photo could not be saved.');
  locked_(() => candidates_().appendRow(['C' + Utilities.getUuid().slice(0, 8), name, category, photo]));
  return adminData(pin);
}

function removeCandidate(pin, id) {
  checkPin_(pin);
  locked_(() => {
    const i = rows_(candidates_()).findIndex(r => String(r[0]) === id);
    if (i >= 0) candidates_().deleteRow(i + 2);
  });
  return adminData(pin);
}

function setSetting(pin, key, on) {
  checkPin_(pin);
  if (key !== 'open' && key !== 'reveal') throw new Error('Unknown setting.');
  PropertiesService.getScriptProperties().setProperty(key, on ? 'yes' : 'no');
  return adminData(pin);
}

function clearVotes(pin) {
  checkPin_(pin);
  locked_(() => { const s = votes_(); for (let r = s.getLastRow(); r > 1; r--) s.deleteRow(r); });
  return adminData(pin);
}
