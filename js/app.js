/* Asiri Driving School demo: screens and actions. No libraries, no server. */
'use strict';

const $ = (q, r = document) => r.querySelector(q);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rs = n => (n < 0 ? '-' : '') + 'Rs. ' + Math.abs(n).toLocaleString('en-US');
/* message text with the practice site as a link that can be opened */
const smsHtml = t => esc(t).replace(esc(PRACTICE_SITE), `<a href="${esc(PRACTICE_SITE)}" target="_blank" rel="noopener">${esc(PRACTICE_SITE)}</a>`);
const asText = v => ({ text: String(v ?? '') });
const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const IMG = { logo: 'img/logo.png', emblem: 'img/emblem.png' };
const KEY = 'asiri-demo-7';

let db, me = null, route = { p: '' }, scope = 'all', calMonth = TODAY.slice(0, 7), lastRoad = null;
const ui = { q: '', stage: '', pq: '', pview: 'owing', msg: 'all', dayInc: '', dayExp: '', expMonth: TODAY.slice(0, 7), expDate: TODAY, repMonth: TODAY.slice(0, 7) };

/* ---------- storage (kept in this browser only) ---------- */
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage blocked: start empty */ }
  if (!d || !d.students) return emptyDb();
  if (d.v !== 2) { // update from the earlier demo: new prices, register numbers and register book details
    if (d.prices.bike) { d.prices.bike.no = 12000; d.prices.tw.no = 16000; d.prices.tw.yes = 20000; d.prices['bike+tw+van'].no = 23000; }
    const n = {}; d.students.forEach(s => { n[s.branch] = (n[s.branch] || 0) + 1; s.regNo = s.regNo || String(n[s.branch]); s.book = s.book || {}; });
    d.v = 2;
  }
  // the day of a planned message has come: the demo shows it as sent
  d.sms.forEach(m => { if (m.status === 'scheduled' && m.date <= TODAY) m.status = 'delivered'; });
  return d;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { setTimeout(() => toast('This browser cannot save the data. It will be lost when you close the page.')); } }
function log(what, branch) { const t = new Date(); db.log.unshift({ at: `${TODAY} ${pad(t.getHours())}:${pad(t.getMinutes())}`, who: me.name, branch, what }); }

/* ---------- lookups ---------- */
const isAdmin = () => me && me.role === 'admin';
const inScope = x => isAdmin() ? scope === 'all' || x.branch === scope : x.branch === me.branch;
const branchName = id => id ? BRANCHES.find(b => b.id === id).name : 'All branches';
const course = s => `${vehNames(s.course)}, ${s.tr ? 'with' : 'without'} training`;
const priceOf = (key, tr) => db.prices[key] ? db.prices[key][tr ? 'yes' : 'no'] : null;
const student = id => db.students.find(s => s.id === id);
const paidBy = s => db.payments.filter(p => p.sid === s.id && !p.off).reduce((a, p) => a + p.amt, 0);
const balance = s => s.price - s.discount - paidBy(s);
const students = () => db.students.filter(inScope);
const payments = () => db.payments.filter(inScope);
const stage = s => s.licence ? 6 : s.p.passed ? 5 : s.permit && s.lessons >= s.need ? 4 : s.permit ? 3 : s.w.passed ? 2 : s.m.passed ? 1 : 0;
const missingDocs = s => Object.keys(DOCS).filter(k => !s.docs[k]).map(k => DOCS[k]);
const byTime = (a, b) => (a.date + a.time.slice(6) + a.time) < (b.date + b.time.slice(6) + b.time) ? -1 : 1;
const booked = test => students().flatMap(s => Object.keys(CHECKS).filter(k => s[k].date && test(s[k].date)).map(k => ({ s, k, label: CHECKS[k].name, ...s[k] }))).sort(byTime);
const upcoming = days => booked(d => d >= TODAY && (!days || daysTo(d) <= days));
const waiting = () => booked(d => d <= TODAY);
const owing = () => students().filter(s => balance(s) > 0 && s.due).sort((a, b) => a.due < b.due ? -1 : 1);


function findStudents(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const digits = phoneKey(q);
  return students().filter(s => s.name.toLowerCase().includes(q) || String(s.regNo).toLowerCase() === q || s.nic.toLowerCase().startsWith(q) || (digits.length > 2 && !/[a-z]/.test(q) && s.mobile.includes(digits)));
}

/* ---------- small pieces ---------- */
const btn = (label, act, attrs = '', cls = 'btn') => `<button type="button" class="${cls}" data-act="${act}" ${attrs}>${label}</button>`;
const nameLink = s => `<button type="button" class="link" data-act="open" data-id="${s.id}">${esc(s.name)}</button>`;
const opts = (list, sel) => list.map(([v, t]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`).join('');
const dueTag = s => { const b = balance(s); if (b <= 0) return '<span class="tag good">Paid in full</span>'; if (!s.due) return ''; const n = daysTo(s.due); return n < 0 ? `<span class="tag bad">${-n} days late</span>` : n <= 7 ? `<span class="tag warn">Due ${n === 0 ? 'today' : fmtShort(s.due)}</span>` : `<span class="tag">Due ${fmtShort(s.due)}</span>`; };
const smsTag = m => ({ delivered: '<span class="tag good">Delivered</span>', failed: '<span class="tag bad">Not delivered</span>', scheduled: '<span class="tag">Scheduled</span>' }[m.status]);
const dateBox = d => `<div class="datebox ${d === TODAY ? 'now' : ''}" aria-hidden="true"><span>${MON[toDate(d).getMonth()]}</span>${toDate(d).getDate()}</div>`;
const CAR = `<svg viewBox="0 0 92 40" aria-hidden="true"><path d="M3 29V21q0-3 4-4l13-2q8-9 14-11 4-1.500 13-1.500 10 0 15 3 6 4 11 9l11 2.500q5 1 5 6v6q0 2-3 2H6q-3 0-3-2z" fill="#ff1012"/><path d="M25 15q6-6 10-7.500 3-1 8-1v8.500zM47 6.500q9 0 13 2.200 4 2.800 7 6.300H47z" fill="#111"/><circle cx="21" cy="31" r="7.500" fill="#111"/><circle cx="21" cy="31" r="3.500" fill="#d8dce1"/><circle cx="70" cy="31" r="7.500" fill="#111"/><circle cx="70" cy="31" r="3.500" fill="#d8dce1"/></svg>`;
const top_ = (h, sub = '', acts = '') => `<div class="top"><div><h1 tabindex="-1">${h}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 4500); }
function dialog(html) { const d = $('#dlg'); d.innerHTML = html; d.showModal(); }
const closeDlg = () => $('#dlg').close();

/* ---------- login ---------- */
function loginView(role = 'worker', branch = 'b1') {
  const acc = db.staff.find(s => s.role === role && (role === 'admin' || s.branch === branch) && STAFF.some(d => d.id === s.id));
  $('#app').innerHTML = `<div class="login">
    <div class="login-brand"><img src="${IMG.logo}" alt="Asiri Driving School" width="290" height="345"></div>
    <div class="login-form"><form data-form="login" novalidate>
      <h1 tabindex="-1">Sign in</h1>
      <fieldset class="role"><legend class="sr">Sign in as</legend>
        <label><input type="radio" name="role" value="worker" ${role === 'worker' ? 'checked' : ''}>Worker</label>
        <label><input type="radio" name="role" value="admin" ${role === 'admin' ? 'checked' : ''}>Admin</label></fieldset>
      ${role === 'worker' ? `<label class="field"><span>Branch</span><select name="branch">${opts(BRANCHES.map(b => [b.id, b.name]), branch)}</select></label>` : ''}
      <label class="field"><span>Username</span><input name="user" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
      <label class="field"><span>Password</span><input name="pass" type="password" autocomplete="off"></label>
      <p class="err" role="alert" hidden></p>
      <button class="btn main">Sign in</button>
      <div class="demo-box"><span>Demo login: <b>${acc.user}</b>, password <b>${acc.pass}</b></span>${btn('Fill it in', 'fill', `data-u="${acc.user}" data-p="${acc.pass}"`, 'btn sm')}</div>
    </form></div></div>`;
}

/* ---------- shells ---------- */
const NAV = {
  worker: [['today', 'Today'], ['students', 'Students'], ['register', 'Register student'], ['payments', 'Payments'], ['exams', 'Medicals and exams'], ['messages', 'Messages']],
  admin: [['overview', 'Overview'], ['students', 'Students'], ['book', 'Register book'], ['payments', 'Payments'], ['expenses', 'Expenses'], ['reports', 'Monthly reports'], ['exams', 'Medicals and exams'], ['messages', 'Messages'], ['staff', 'Branches and staff'], ['prices', 'Courses and prices'], ['activity', 'Activity record']],
};
function shell() {
  const a = isAdmin();
  const nav = `<nav class="nav" aria-label="Main">${NAV[me.role].map(([p, t]) => `<button type="button" data-act="go" data-p="${p}">${t}</button>`).join('')}</nav>`;
  const who = `<div class="who">${esc(me.name)} ${btn('Sign out', 'logout', '', 'link')}</div>`;
  const find = `<div class="find"><label class="sr" for="find">Search by name, mobile or NIC</label><input id="find" type="search" placeholder="Search name, mobile or NIC" autocomplete="off"><div class="hits" hidden></div></div>`;
  const foot = `<div class="foot"><span>Demo. No real SMS is sent. Data is kept only in this browser.</span>${a ? btn('Delete all data', 'reset', '', 'link') : ''}</div>`;
  $('#app').innerHTML = a
    ? `<div class="shell admin"><div class="side"><img class="logo" src="${IMG.logo}" alt="Asiri Driving School">${nav}${who}</div><div><div class="bar">${find}<label class="scope">Branch <select id="scope">${opts([['all', 'All branches'], ...BRANCHES.map(b => [b.id, b.name])], scope)}</select></label></div><main id="main"></main>${foot}</div></div>`
    : `<div class="shell worker"><div class="side"><div class="brand"><img src="${IMG.emblem}" alt=""><div>${SCHOOL}<small>${esc(branchName(me.branch))}</small></div></div><div class="bar">${find}</div>${who}${nav}</div><main id="main"></main>${foot}</div>`;
}
function go(p, id, keep) {
  route = { p, id };
  document.querySelectorAll('.nav button').forEach(b => { if (b.dataset.p === (p === 'student' ? 'students' : p)) { b.setAttribute('aria-current', 'page'); if (!keep) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else b.removeAttribute('aria-current'); });
  $('#main').innerHTML = PAGES[p](id);
  if (p === 'student') moveCar(id);
  if (p === 'register') regSum();
  if (!keep) { window.scrollTo(0, 0); $('#main h1')?.focus({ preventScroll: true }); }
}
const refresh = () => { save(); go(route.p, route.id, true); };

/* ---------- pages ---------- */
const PAGES = {
  today() {
    const ex = upcoming(7), due = owing().filter(s => daysTo(s.due) <= 3), fails = db.sms.filter(m => inScope(m) && m.status === 'failed' && !m.called);
    const cash = payments().filter(p => p.date === TODAY && !p.off).reduce((a, p) => a + p.amt, 0);
    return top_(`${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][toDate(TODAY).getDay()]}, ${fmt(TODAY)}`, `${rs(cash)} received today at ${esc(branchName(me.branch))}`, btn('Register student', 'go', 'data-p="register"', 'btn main')) +
      `<div class="grid two"><div class="stack">${waitPanel()}<section class="panel"><div class="hd"><h2>Medicals and exams in the next 7 days</h2>${btn('See calendar', 'go', 'data-p="exams"', 'link')}</div>${examList(ex)}</section></div>
      <div class="stack"><section class="panel"><div class="hd"><h2>Payments to collect</h2>${btn('See all', 'go', 'data-p="payments"', 'link')}</div>${due.length ? `<ul class="rowlist">${due.slice(0, 5).map(s => `<li class="nodate" style="grid-template-columns:1fr auto"><div>${nameLink(s)}<div class="sub">${rs(balance(s))} <span style="margin-left:6px">${dueTag(s)}</span></div></div><div class="acts">${btn('Take payment', 'pay', `data-id="${s.id}"`, 'btn sm')}</div></li>`).join('')}</ul>` : '<p class="empty">No payments are due in the next 3 days.</p>'}</section>
      <section class="panel"><div class="hd"><h2>Call these students</h2></div><p class="soft" style="margin-bottom:10px">Students whose SMS was not delivered show here.</p>${fails.length ? `<ul class="rowlist">${fails.slice(0, 5).map(m => { const s = student(m.sid); return `<li style="grid-template-columns:1fr auto"><div>${nameLink(s)}<div class="sub">${fmtPhone(s.mobile)}</div></div>${btn('Mark as called', 'called', `data-id="${m.id}"`, 'btn sm')}</li>`; }).join('')}</ul>` : '<p class="empty">Nobody to call.</p>'}</section></div></div>`;
  },

  overview() {
    const list = BRANCHES.filter(b => scope === 'all' || b.id === scope), month = TODAY.slice(0, 7);
    const row = ids => {
      const st = db.students.filter(s => ids.includes(s.branch)), tries = st.flatMap(s => [s.w.tries[0], s.p.tries[0]].filter(Boolean));
      return { nw: st.filter(s => s.reg.startsWith(month)).length, inc: total(db.payments.filter(p => ids.includes(p.branch) && !p.off), month), exp: total(db.expenses.filter(x => ids.includes(x.branch)), month), owe: st.reduce((a, s) => a + Math.max(0, balance(s)), 0), ex: st.filter(s => ['w', 'p'].some(k => s[k].date && s[k].date >= TODAY && daysTo(s[k].date) <= 7)).length, pass: tries.length ? Math.round(tries.filter(t => t.ok).length / tries.length * 100) + '%' : 'None yet' };
    };
    const cells = r => `<td class="num">${r.nw}</td><td class="num">${rs(r.inc)}</td><td class="num">${rs(r.exp)}</td><td class="num">${rs(r.inc - r.exp)}</td><td class="num">${rs(r.owe)}</td><td class="num">${r.ex}</td><td class="num">${r.pass}</td>`;
    const late = owing().filter(s => s.due < TODAY), fails = db.sms.filter(m => inScope(m) && m.status === 'failed' && !m.called), off = payments().filter(p => p.off);
    return top_(scope === 'all' ? 'All branches' : esc(branchName(scope)), `${fmt(TODAY)}. Figures for ${MON[toDate(TODAY).getMonth()]} are up to today.`, btn('Monthly report', 'go', 'data-p="reports"') + btn('Add expense', 'go', 'data-p="expenses"', 'btn main')) +
      `<div class="stack"><section class="panel"><div class="hd"><h2>Branches this month</h2></div><div class="scroll"><table><thead><tr><th>Branch</th><th class="num">New students</th><th class="num">Income</th><th class="num">Expenses</th><th class="num">Profit</th><th class="num">Unpaid balance</th><th class="num">Exams in 7 days</th><th class="num">First-time passes</th></tr></thead><tbody>${list.map(b => `<tr><td><b>${esc(b.name)}</b></td>${cells(row([b.id]))}</tr>`).join('')}</tbody>${list.length > 1 ? `<tfoot><tr><td>Total</td>${cells(row(list.map(b => b.id)))}</tr></tfoot>` : ''}</table></div></section>
      <div class="grid pair">${moneyCharts()}
      <section class="panel"><div class="hd"><h2>Needs attention</h2></div><ul class="rowlist">
        <li style="grid-template-columns:1fr auto"><div><b>${many(late.length, 'late payment')}</b><div class="sub">${rs(late.reduce((a, s) => a + balance(s), 0))} not collected</div></div>${btn('View', 'late', '', 'btn sm')}</li>
        <li style="grid-template-columns:1fr auto"><div><b>${fails.length} SMS not delivered</b><div class="sub">Students who need a phone call</div></div>${btn('View', 'fails', '', 'btn sm')}</li>
        <li style="grid-template-columns:1fr auto"><div><b>${many(off.length, 'cancelled payment')}</b><div class="sub">Each one keeps its reason</div></div>${btn('View', 'offs', '', 'btn sm')}</li></ul></section>
      <section class="panel"><div class="hd"><h2>Medicals and exams in the next 7 days</h2>${btn('See calendar', 'go', 'data-p="exams"', 'link')}</div>${examList(upcoming(7).slice(0, 4))}</section></div></div>`;
  },

  students() {
    return top_('Students', isAdmin() ? esc(branchName(scope === 'all' ? null : scope)) : esc(branchName(me.branch)), (isAdmin() ? btn('Download (CSV)', 'csv', 'data-k="students"') : '') + btn('Register student', 'go', 'data-p="register"', 'btn main')) +
      `<section class="panel"><div class="filters"><label class="field"><span>Name, mobile or NIC</span><input id="sq" type="search" value="${esc(ui.q)}" autocomplete="off"></label><label class="field"><span>Progress</span><select id="sstage">${opts([['', 'All students'], ...STEPS.map((t, i) => [String(i), t])], ui.stage)}</select></label></div><div id="slist">${studentTable()}</div></section>`;
  },

  student(id) {
    const s = student(id); if (!s || !inScope(s)) return top_('Student not found', 'This student is not in your branch.');
    const i = stage(s), bal = balance(s), miss = missingDocs(s);
    const lessonWords = !s.tr ? 'No training' : i >= 4 ? `${s.need} done` : s.permit ? `${s.lessons} of ${s.need}` : '';
    const sub = [fmtShort(s.reg).slice(4), s.m.passed ? fmtShort(s.m.passed).slice(4) : i > 1 ? 'Not passed yet' : '', s.w.passed && fmtShort(s.w.passed).slice(4), s.permit && fmtShort(s.permit.date).slice(4), lessonWords, s.p.passed && fmtShort(s.p.passed).slice(4), s.licence && fmtShort(s.licence).slice(4)];
    const bookStep = (k, lead) => s[k].date ? [`${CHECKS[k].name}: ${fmtShort(s[k].date)}, ${s[k].time}. ${whenWords(s[k].date)}.`, btn('Mark result', 'result', `data-id="${id}" data-k="${k}"`, 'btn main')] : [lead, btn(`Add ${CHECKS[k].low} date`, 'exam', `data-id="${id}" data-k="${k}"`, 'btn main')];
    const next = [
      () => bookStep('m', 'Next: add the medical date.'),
      () => bookStep('w', 'Next: add the written exam date.'),
      () => ["Written exam passed. Next: add the learner's permit.", btn('Add permit', 'permit', `data-id="${id}"`, 'btn main')],
      () => [`${s.lessons} of ${s.need} lessons done. ${practiceStart(s) > TODAY ? `Practice starts on ${fmt(practiceStart(s))}. ` : ''}Practical exam possible from ${fmt(practicalFrom(s))}.`, btn('Add a lesson', 'lesson', `data-id="${id}"`, 'btn main')],
      () => bookStep('p', `${s.tr ? 'Lessons finished. ' : ''}Next: add the practical exam date.`),
      () => ['Practical exam passed. Next: mark the licence as received.', btn('Licence received', 'licence', `data-id="${id}"`, 'btn main')],
      () => [`Licence received on ${fmt(s.licence)}.`, ''],
    ][i]();
    const canUndo = k => k === 'p' ? !s.licence : k === 'w' ? !s.permit && !s.p.date && !s.p.tries.length : !s.licence;
    const check = k => {
      const e = s[k], c = CHECKS[k], fails = e.tries.filter(t => !t.ok), at = `data-id="${id}" data-k="${k}"`;
      const tag = e.passed ? '<span class="tag good">Passed</span>' : e.date && e.date <= TODAY ? '<span class="tag warn">Waiting for result</span>' : e.date ? `<span class="tag">${whenWords(e.date)}</span>` : fails.length ? '<span class="tag bad">Failed, needs a new date</span>' : '<span class="tag">No date yet</span>';
      const info = e.passed ? `Passed on ${fmt(e.passed)}${k === 'm' ? `, valid to ${fmt(addMonths(e.passed, 6))}` : ''}` : e.date ? `${fmt(e.date)}, ${e.time}, ${esc(e.place)}` : '';
      const acts = e.passed ? (canUndo(k) ? btn('Undo result', 'undo', at, 'link') : '') : btn(e.date ? 'Change date' : 'Add date', 'exam', at, 'btn sm') + (k === 'p' && !e.date ? '' : btn('Mark passed or failed', 'result', at, 'btn sm'));
      return `<div class="exam"><div class="hd2"><h3>${c.name}</h3>${tag}</div>${info ? `<p>${info}</p>` : ''}${fails.length ? `<p class="soft">Failed on ${fails.map(t => fmt(t.date)).join(', ')}</p>` : ''}${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
    };
    const pays = db.payments.filter(x => x.sid === id).reverse(), msgs = db.sms.filter(m => m.sid === id).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id), young = ageOn(s.dob, TODAY) < 18;
    return top_(esc(s.name), `No. ${esc(s.regNo)}, ${esc(branchName(s.branch))}, ${esc(course(s))}`, btn('Take payment', 'pay', `data-id="${id}" ${bal <= 0 ? 'disabled hidden' : ''}`) + btn('Back to students', 'go', 'data-p="students"')) +
      `<section class="road-wrap" aria-label="Progress"><p class="sr">Step ${i + 1} of 7: ${STEPS[i]}</p><ol class="road" style="--p:${i}"><div class="car">${CAR}</div>${STEPS.map((t, k) => `<li class="${k < i ? 'done' : k === i ? 'here' : ''}">${t}${sub[k] ? `<small>${sub[k]}</small>` : ''}</li>`).join('')}</ol><div class="next"><span>${next[0]}</span>${next[1]}</div></section>
      ${young ? `<p class="note" style="margin-bottom:20px">Under 18. Can do the written exam now, but the practical exam only from ${fmt(turns18(s))}.${!s.tr ? '' : isYoung(s) ? ` Practice starts 1.5 months before that birthday, on ${fmt(practiceStart(s))}.` : s.w.passed ? ` Practice starts on ${fmt(practiceStart(s))}.` : under18Start(s) > addDays(TODAY, 20) ? ' Practice starts 1.5 months before that birthday.' : ''}</p>` : ''}
      ${bookPanel(s)}
      <div class="grid two"><div class="stack">
        <section class="panel"><div class="hd"><h2>Payments</h2>${dueTag(s)}</div><dl class="money"><div><dt>Course fee</dt><dd>${rs(s.price - s.discount)}</dd></div><div><dt>Paid</dt><dd>${rs(paidBy(s))}</dd></div><div><dt>Balance</dt><dd>${rs(bal)}</dd></div></dl>${payTable(pays, false)}</section>
        <section class="panel"><div class="hd"><h2>Medical and exams</h2></div>${check('m')}${check('w')}${s.w.passed ? check('p') : '<div class="exam"><h3>Practical exam</h3><p class="soft">You can add this date after the written exam is passed.</p></div>'}</section></div>
      <div class="stack"><section class="panel"><div class="hd"><h2>Details</h2></div><dl class="facts"><dt>Mobile</dt><dd>${fmtPhone(s.mobile)}</dd><dt>NIC</dt><dd>${esc(s.nic)}</dd><dt>Born</dt><dd>${fmt(s.dob)}, age ${ageOn(s.dob, TODAY)}</dd><dt>Address</dt><dd>${esc(s.address) || 'Not given'}</dd><dt>Course</dt><dd>${esc(vehNames(s.course))}</dd><dt>Training</dt><dd>${s.tr ? `Yes, ${s.need} lessons` : 'No'}</dd><dt>SMS in</dt><dd>${LANGS[s.lang]}</dd>${trainEnglish(s) ? `<dt>Training period</dt><dd>${trainEnglish(s)}</dd>` : ''}${s.permit ? `<dt>Permit</dt><dd>${esc(s.permit.no)}, expires ${fmt(addMonths(s.permit.date, 18))}</dd>` : ''}</dl></section>
        <section class="panel"><div class="hd"><h2>Documents</h2><span class="tag ${miss.length ? 'warn' : 'good'}">${miss.length ? `${miss.length} missing` : 'All received'}</span></div>${Object.entries(DOCS).map(([k, t]) => `<label class="check"><input type="checkbox" data-doc="${k}" ${s.docs[k] ? 'checked' : ''}>${t}</label>`).join('')}</section>
        <section class="panel"><div class="hd"><h2>Messages</h2></div><ul class="sms">${msgs.map(m => `<li><div class="meta"><span><b>${MSG_NAMES[m.type]}</b><br>${fmt(m.date)}</span>${smsTag(m)}</div><p lang="${s.lang}">${smsHtml(m.text)}</p></li>`).join('')}</ul></section></div></div>`;
  },

  register() {
    const b = isAdmin() ? `<label class="field"><span>Branch</span><select name="branch">${opts(BRANCHES.map(b => [b.id, b.name]), scope === 'all' ? 'b1' : scope)}</select></label>` : '';
    return top_('Register student', isAdmin() ? '' : `This student will belong to ${esc(branchName(me.branch))}.`) +
      `<form data-form="register" novalidate><div class="grid two"><div class="stack">
      <section class="panel"><div class="hd"><h2>Student</h2></div><div class="form-grid">
        <label class="field"><span>Register number</span><input name="regno" autocomplete="off" maxlength="12" value="${nextRegNo(isAdmin() ? (scope === 'all' ? 'b1' : scope) : me.branch)}" data-auto="${nextRegNo(isAdmin() ? (scope === 'all' ? 'b1' : scope) : me.branch)}" aria-describedby="reg-n"><small id="reg-n">The number in the register book. The next free number is filled in.</small></label>
        <label class="field"><span>NIC number</span><input name="nic" autocomplete="off" maxlength="12" aria-describedby="nic-n"><small id="nic-n">12 digits, or 9 digits and V. Fills in the birth date.</small></label>
        <div class="wide" id="nic-msg" hidden></div>
        <label class="field wide"><span>Full name as on the NIC</span><input name="name" autocomplete="off"></label>
        <label class="field"><span>Date of birth</span><input name="dob" type="date" max="${TODAY}"></label>
        <label class="field"><span>Mobile number</span><input name="mobile" type="tel" inputmode="tel" autocomplete="off" placeholder="07X XXX XXXX"></label>
        <label class="field"><span>Send SMS in</span><select name="lang">${opts(Object.entries(LANGS), 'si')}</select></label>
        <label class="field wide"><span>Address</span><input name="address" autocomplete="off"></label></div></section>
      <section class="panel"><div class="hd"><h2>Course and first payment</h2></div><div class="form-grid">${b}
        <fieldset class="pick wide"><legend>Course</legend><div class="ticks">${VEHICLES.map(([v, t]) => `<label><input type="checkbox" name="veh" value="${v}"><span>${t}</span></label>`).join('')}</div></fieldset>
        <fieldset class="pick wide"><legend>Training</legend><div class="ticks two-up"><label><input type="radio" name="tr" value="1" checked><span>With training</span></label><label><input type="radio" name="tr" value=""><span>Without training</span></label></div></fieldset>
        <p class="wide price-line" id="r-line" aria-live="polite"></p>
        <label class="field"><span>Discount (Rs.)</span><input name="discount" type="number" min="0" step="500" value="0" inputmode="numeric"></label>
        <label class="field"><span>First payment (Rs.)</span><input name="first" type="number" min="0" step="500" value="5000" inputmode="numeric"></label>
        <label class="field"><span>Paid by</span><select name="method">${opts([['Cash', 'Cash'], ['Bank transfer', 'Bank transfer'], ['Card', 'Card']], 'Cash')}</select></label>
        <label class="field"><span>Next payment due</span><input name="due" type="date" min="${TODAY}" value="${addDays(TODAY, 30)}"></label></div></section>
      <section class="panel"><div class="hd"><h2>Medical and exam dates</h2><span class="soft">Can be added later</span></div><div class="form-grid">${['m', 'w'].map(k => `<label class="field"><span>${CHECKS[k].name} date</span><input name="${k}date" type="date" min="${TODAY}"></label><label class="field"><span>${CHECKS[k].name} time</span><select name="${k}time">${opts(TIMES, '08:30 AM')}</select></label>`).join('')}</div><p class="soft" style="margin-top:12px">The practical exam date is added on the student’s page after the written exam is passed.</p></section>
      <section class="panel"><div class="hd"><h2>Documents received</h2></div>${Object.entries(DOCS).map(([k, t]) => `<label class="check"><input type="checkbox" name="doc" value="${k}">${t}</label>`).join('')}</section></div>
      <aside class="panel sum"><h2>Summary</h2><dl><dt>Course price</dt><dd id="r-price"></dd><dt>Discount</dt><dd id="r-disc"></dd><dt>First payment</dt><dd id="r-first"></dd><dt class="total">Balance</dt><dd class="total" id="r-bal"></dd></dl>
        <label class="check"><input type="checkbox" name="consent"><span>The student agrees that the school stores these details and sends SMS reminders.</span></label>
        <p class="err" role="alert" hidden></p><button class="btn main">Register student</button></aside></div></form>`;
  },

  payments() {
    const t = payments().filter(p => p.date === TODAY && !p.off), cash = t.filter(p => p.method === 'Cash').reduce((a, p) => a + p.amt, 0), cl = db.closing[me.branch], c = cl && cl.date === TODAY ? cl : null;
    const v = ui.pview, all = payments().slice().reverse();
    const tabs = [['owing', 'Who owes money'], ['all', 'All payments'], ['off', 'Cancelled']];
    const list = v === 'owing' && !owing().length ? '<p class="empty">No student owes money.</p>' : v === 'owing'
      ? `<div class="scroll"><table><thead><tr><th>Student</th>${isAdmin() ? '<th class="hide-s">Branch</th>' : ''}<th class="hide-s">Mobile</th><th class="num">Balance</th><th>Due</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${owing().map(s => `<tr><td>${nameLink(s)}</td>${isAdmin() ? `<td class="hide-s">${branchName(s.branch)}</td>` : ''}<td class="hide-s">${fmtPhone(s.mobile)}</td><td class="num">${rs(balance(s))}</td><td>${dueTag(s)}</td><td><div class="acts" style="justify-content:flex-end">${btn('Send reminder', 'remind', `data-id="${s.id}"`, 'btn sm')}${btn('Take payment', 'pay', `data-id="${s.id}"`, 'btn sm')}</div></td></tr>`).join('')}</tbody></table></div>`
      : payTable(v === 'off' ? all.filter(p => p.off) : all.slice(0, 40), true);
    return top_('Payments', `${rs(t.reduce((a, p) => a + p.amt, 0))} received today in ${t.length} payment${t.length === 1 ? '' : 's'}`, isAdmin() ? btn('Download payments (CSV)', 'csv', 'data-k="payments"') : '') +
      `<div class="stack">${isAdmin() ? '' : `<section class="panel"><div class="hd"><h2>Close today’s cash</h2></div><form data-form="closing" class="acts" style="align-items:flex-end" novalidate><p style="flex:1 1 220px">The system shows <b>${rs(cash)}</b> in cash today. Count the drawer and enter the amount.</p><label class="field"><span>Cash counted (Rs.)</span><input name="count" type="number" min="0" inputmode="numeric" value="${c ? c.count : ''}"></label><button class="btn">Check cash</button></form>${c ? (c.count === cash ? '<p class="note good" style="margin-top:14px">The cash matches the system.</p>' : `<p class="note bad" style="margin-top:14px">${rs(Math.abs(c.count - cash))} ${c.count < cash ? 'missing from' : 'extra in'} the drawer. Check today’s receipts.</p>`) : ''}</section>`}
      <section class="panel"><div class="acts" role="group" aria-label="Show" style="margin-bottom:14px">${tabs.map(([k, t]) => `<button type="button" class="btn sm" data-act="pview" data-k="${k}" aria-pressed="${k === v}" ${k === v ? 'style="background:#15171a;color:#fff;border-color:#15171a"' : ''}>${t}</button>`).join('')}</div>${list}</section></div>`;
  },

  exams() {
    const [y, m] = calMonth.split('-').map(Number), first = new Date(y, m - 1, 1), lead = (first.getDay() + 6) % 7, n = new Date(y, m, 0).getDate();
    const ev = booked(() => true).concat(students().flatMap(s => Object.keys(CHECKS).flatMap(k => s[k].tries.map(t => ({ s, k, date: t.date })))));
    let cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => `<div class="dow ${i > 4 ? 'we' : ''}">${d}</div>`).join('') + '<div class="out"></div>'.repeat(lead);
    for (let d = 1; d <= n; d++) { const day = `${calMonth}-${pad(d)}`, es = ev.filter(e => e.date === day); const we = [0, 6].includes(toDate(day).getDay()); cells += `<div class="${day === TODAY ? 'today' : ''} ${we ? 'we' : es.some(e => e.k !== 'p') ? 'exam-day' : ''}"><b>${d}</b>${es.map(e => `<button type="button" class="ev ${e.k}" data-act="open" data-id="${e.s.id}" title="${esc(e.s.name)}, ${CHECKS[e.k].low}" aria-label="${esc(e.s.name)}, ${CHECKS[e.k].low}">${esc(e.s.name)}</button>`).join('')}</div>`; }
    cells += '<div class="out"></div>'.repeat((7 - (lead + n) % 7) % 7);
    return top_('Medicals and exams', 'Students get an SMS 5 days before the medical and written exam, and 1 day before the practical exam.') + `<div class="stack">${waitPanel()}<section class="panel"><div class="hd"><h2>${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}</h2><div class="acts">${btn('Previous', 'cal', 'data-n="-1"', 'btn sm')}${btn('This month', 'cal', 'data-n="0"', 'btn sm')}${btn('Next', 'cal', 'data-n="1"', 'btn sm')}</div></div><div class="cal">${cells}</div><div class="key"><span class="m">Medical and written exam</span><span class="p">Practical exam</span></div></section>
      <section class="panel"><div class="hd"><h2>Coming up</h2></div>${examList(upcoming(30))}</section></div>`;
  },

  messages() {
    const f = ui.msg, list = db.sms.filter(m => inScope(m) && (f === 'all' || m.status === f)).sort((a, b) => f === 'scheduled' ? (a.date < b.date ? -1 : 1) : (a.date < b.date ? 1 : -1)).slice(0, 40);
    return top_('Messages', 'These are planned by the system when dates and results are saved.') + msgPlan() + `<section class="panel"><div class="acts" role="group" aria-label="Show" style="margin-bottom:16px">${[['all', 'All'], ['scheduled', 'Scheduled'], ['delivered', 'Delivered'], ['failed', 'Not delivered']].map(([k, t]) => `<button type="button" class="btn sm" data-act="mview" data-k="${k}" aria-pressed="${k === f}" ${k === f ? 'style="background:#15171a;color:#fff;border-color:#15171a"' : ''}>${t}</button>`).join('')}</div>${list.length ? `<ul class="sms">${list.map(m => { const s = student(m.sid); return `<li><div class="meta"><span><b>${MSG_NAMES[m.type]}</b>, ${fmt(m.date)} to ${nameLink(s)} <span class="hide-s">${fmtPhone(s.mobile)}</span></span>${smsTag(m)}</div><p lang="${s.lang}">${smsHtml(m.text)}</p>${m.status === 'failed' ? `<div class="acts" style="margin-top:8px">${btn('Send again', 'resend', `data-id="${m.id}"`, 'btn sm')}</div>` : ''}</li>`; }).join('')}</ul>` : '<p class="empty">No messages here.</p>'}</section>`;
  },

  staff() {
    return top_('Branches and staff', 'Each worker signs in to one branch and sees only its students.', btn('Add staff login', 'staffadd', '', 'btn main')) +
      `<div class="stack">${BRANCHES.filter(b => scope === 'all' || scope === b.id).map(b => `<section class="panel"><div class="hd"><h2>${esc(b.name)}</h2><span class="soft">${many(db.students.filter(s => s.branch === b.id).length, 'student')}</span></div><div class="scroll"><table><thead><tr><th>Name</th><th>Username</th><th>Login</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${db.staff.filter(s => s.branch === b.id).map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.user)}</td><td>${s.active ? '<span class="tag good">Open</span>' : '<span class="tag bad">Closed</span>'}</td><td class="num">${btn(s.active ? 'Close login' : 'Open login', 'toggle', `data-id="${s.id}"`, 'btn sm')}</td></tr>`).join('')}</tbody></table></div></section>`).join('')}</div>`;
  },

  prices() {
    const cell = v => v === null ? '<span class="tag warn">Not set</span>' : rs(v);
    return top_('Courses and prices', 'New prices apply to new students. Registered students keep their agreed price.') + `<section class="panel"><div class="scroll"><table><thead><tr><th>Course</th><th class="num">Without training</th><th class="num">With training</th><th class="num">Lessons</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${Object.entries(db.prices).map(([k, p]) => `<tr><td><b>${vehNames(k)}</b></td><td class="num">${cell(p.no)}</td><td class="num">${cell(p.yes)}</td><td class="num">${p.lessons}</td><td class="num">${btn(p.no === null ? 'Set price' : 'Change', 'price', `data-id="${k}"`, 'btn sm')}</td></tr>`).join('')}</tbody></table></div></section>`;
  },

  activity() {
    const l = db.log.filter(x => scope === 'all' || x.branch === scope).slice(0, 60);
    return top_('Activity record', 'Who did what, and when. Entries cannot be edited.') + `<section class="panel">${l.length ? '' : '<p class="empty">Nothing has been recorded yet.</p>'}<div class="scroll" ${l.length ? '' : 'hidden'}><table><thead><tr><th>When</th><th>Who</th><th class="hide-s">Branch</th><th>What</th></tr></thead><tbody>${l.map(x => `<tr><td style="white-space:nowrap">${fmt(x.at.slice(0, 10))}, ${x.at.slice(11)}</td><td>${esc(x.who)}</td><td class="hide-s">${esc(branchName(x.branch))}</td><td>${esc(x.what)}</td></tr>`).join('')}</tbody></table></div></section>`;
  },
};

/* ---------- shared lists ---------- */
function examList(list) {
  return list.length ? `<ul class="rowlist">${list.map(e => { const miss = e.k === 'm' ? [] : missingDocs(e.s); return `<li>${dateBox(e.date)}<div>${nameLink(e.s)}<div class="sub">${e.label}, ${fmtShort(e.date)} at ${e.time}${isAdmin() && scope === 'all' ? `, ${esc(branchName(e.s.branch))}` : ''}</div>${miss.length ? `<div class="sub" style="color:var(--warn)">Missing: ${miss.join(', ').toLowerCase().replace('nic', 'NIC')}</div>` : ''}</div><span class="tag ${daysTo(e.date) <= 1 ? 'bad' : daysTo(e.date) <= 7 ? 'warn' : ''} hide-s">${whenWords(e.date)}</span></li>`; }).join('')}</ul>` : '<p class="empty">Nothing booked for these days.</p>';
}
/* students whose medical or exam day has come: one tap marks the result */
function waitPanel() {
  const w = waiting();
  return `<section class="panel"><div class="hd"><h2>Mark results</h2><span class="soft">${w.length ? `${many(w.length, 'student')} waiting` : ''}</span></div>${w.length ? `<ul class="rowlist">${w.map(e => `<li>${dateBox(e.date)}<div>${nameLink(e.s)}<div class="sub">${e.label}, ${e.date === TODAY ? 'today' : fmtShort(e.date)} at ${e.time}${isAdmin() && scope === 'all' ? `, ${esc(branchName(e.s.branch))}` : ''}</div></div><div class="acts">${btn('Failed', 'quick', `data-id="${e.s.id}" data-k="${e.k}" data-ok="" aria-label="${esc(e.s.name)} failed the ${CHECKS[e.k].low}"`, 'btn sm')}${btn('Passed', 'quick', `data-id="${e.s.id}" data-k="${e.k}" data-ok="1" aria-label="${esc(e.s.name)} passed the ${CHECKS[e.k].low}"`, 'btn sm yes')}</div></li>`).join('')}</ul>` : '<p class="empty">No results to mark. Students appear here on their medical or exam day.</p>'}</section>`;
}
/* the message plan, in the order a student gets them */
function msgPlan() {
  // the real Sinhala wording, with [ ] where the system fills in the student's details
  const who = { name: '[නම]', id: '[අංකය]', regNo: '[අංකය]', lang: 'si' }, at = { date: '[දිනය]', time: '[වේලාව]', place: '[ස්ථානය]' };
  const rows = [
    ['welcome', 'Straight after registration', {}],
    ['exam', '5 days before', { list: [{ k: 'm', ...at }, { k: 'w', ...at }] }],
    ['practice', '2 weeks and 4 days after the written exam, only if both are passed', {}],
    ['month', '2 months after the written exam, or 1 month before the practical date', {}],
    ['practical', '1 day before', at],
    ['under18', 'When both are passed. Practice starts 1.5 months before the 18th birthday', { b18: '[උපන් දිනය]', start: '[දිනය]' }],
    ['paid', 'Straight after a payment', { amt: '[මුදල]', no: '[අංකය]', bal: '[මුදල]' }],
    ['due', '3 days before the due date', { amt: '[මුදල]', date: '[දිනය]' }],
  ];
  return `<details class="panel plan" open><summary>When each message goes out</summary><ol>${rows.map(([t, when, x]) => `<li><div><b>${MSG_NAMES[t]}</b><span>${when}</span></div><p lang="si">${smsHtml(smsText(t, who, x))}</p></li>`).join('')}</ol></details>`;
}
function payTable(list, who) {
  if (!list.length) return '<p class="empty">No payments to show.</p>';
  return `<div class="scroll"><table><thead><tr><th>Receipt</th>${who ? '<th>Student</th>' : ''}<th>Date</th><th class="hide-s">Paid by</th><th class="num">Amount</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${list.map(p => `<tr class="${p.off ? 'off' : ''}"><td>${p.no}</td>${who ? `<td>${nameLink(student(p.sid))}${isAdmin() ? `<small>${branchName(p.branch)}</small>` : ''}</td>` : ''}<td style="white-space:nowrap">${fmt(p.date)}${p.off ? `<small style="white-space:normal">Cancelled: ${esc(p.off)}</small>` : ''}</td><td class="hide-s">${p.method}</td><td class="num amt">${rs(p.amt)}</td><td><div class="acts" style="justify-content:flex-end;flex-wrap:nowrap">${p.off ? '' : btn('Receipt', 'receipt', `data-id="${p.no}"`, 'btn sm') + (isAdmin() ? btn('Cancel', 'payoff', `data-id="${p.no}"`, 'btn sm') : '')}</div></td></tr>`).join('')}</tbody></table></div>`;
}
function studentTable() {
  const q = ui.q.trim(), list = (q ? findStudents(q) : students().slice().reverse()).filter(s => ui.stage === '' || stage(s) === +ui.stage);
  if (!students().length) return `<p class="empty">No students yet. ${btn('Register the first student', 'go', 'data-p="register"', 'link')}</p>`;
  if (!list.length) return `<p class="empty">No students match. Check the spelling, or search with the mobile number.</p>`;
  return `<p class="soft" style="margin-bottom:6px">${list.length} student${list.length === 1 ? '' : 's'}</p><div class="scroll"><table><thead><tr><th>Student</th>${isAdmin() ? '<th class="hide-s">Branch</th>' : ''}<th>Mobile</th><th class="hide-s">Medical</th><th class="hide-s">Written exam</th><th class="hide-s">Practical exam</th><th class="num">Balance</th></tr></thead><tbody>${list.map(s => { const c = k => `<td class="hide-s">${s[k].passed ? '<span class="tag good">Passed</span>' : s[k].date ? fmtShort(s[k].date) : s[k].tries.length ? '<span class="tag bad">Failed</span>' : '<span class="soft">No date</span>'}</td>`; return `<tr><td>${nameLink(s)}<small>No. ${esc(s.regNo)}, ${esc(course(s))}</small></td>${isAdmin() ? `<td class="hide-s">${branchName(s.branch)}</td>` : ''}<td style="white-space:nowrap">${fmtPhone(s.mobile)}</td>${c('m')}${c('w')}${c('p')}<td class="num">${rs(balance(s))}<small>${balance(s) > 0 && s.due && s.due < TODAY ? `<span style="color:var(--bad);font-weight:600">${-daysTo(s.due)} days late</span>` : ''}</small></td></tr>`; }).join('')}</tbody></table></div>`;
}
function moveCar(id) {
  const r = $('.road'); if (!r) return; const p = stage(student(id));
  if (lastRoad && lastRoad.id === id && lastRoad.p !== p) { r.style.setProperty('--p', lastRoad.p); void $('.car').offsetLeft; r.style.setProperty('--p', p); }
  lastRoad = { id, p };
}

/* ---------- SMS ---------- */
function addSms(s, type, date, x, keys) { db.sms.push({ id: db.nextM++, sid: s.id, branch: s.branch, type, date, keys, status: date > TODAY ? 'scheduled' : 'delivered', text: smsText(type, s, x) }); }
/* works out the student's automatic messages again after any change. Sent ones are never sent twice. */
function syncSms(s) {
  const mine = db.sms.filter(m => m.sid === s.id && m.keys), sent = new Set(mine.filter(m => m.status !== 'scheduled').flatMap(m => m.keys)), added = [];
  db.sms = db.sms.filter(m => !(m.sid === s.id && m.keys && m.status === 'scheduled'));
  for (const e of planSms(s, sent)) {
    if (e.keys.every(k => sent.has(k))) continue;
    let d = e.date;
    if (d < TODAY) { // its day has passed: send now only if the message is still true
      if (!(e.type === 'under18' || (e.type === 'exam' && e.x.list[0].date > TODAY) || (e.type === 'practice' && !s.lessons))) continue;
      d = TODAY;
    }
    addSms(s, e.type, d, e.x, e.keys); added.push({ type: e.type, date: d, keys: e.keys });
  }
  return added;
}
const smsWords = list => list.length ? ` SMS: ${list.map(m => `${MSG_NAMES[m.type].toLowerCase()}, ${m.date === TODAY ? 'now' : fmtShort(m.date)}`).join('; ')}.` : '';
function setDue(s) {
  db.sms = db.sms.filter(m => !(m.sid === s.id && m.type === 'due' && m.status === 'scheduled'));
  if (balance(s) <= 0) s.due = null;
  else if (s.due && addDays(s.due, -3) > TODAY) addSms(s, 'due', addDays(s.due, -3), { amt: balance(s), date: s.due });
}

/* ---------- exam rules ---------- */
function checkExam(s, k, date) {
  if (!date) return { stop: `Choose the ${CHECKS[k].low} date.` };
  if (date < TODAY) return { stop: 'Choose a date from today onwards.' };
  const need = { m: 0, w: 17, p: 0 }[k], age = ageOn(s.dob, date);
  if (age < need) return { stop: `The student must be at least ${need} on the ${CHECKS[k].low} day. This student will be ${age}.` };
  if (k === 'p') {
    const from = practicalFrom(s), to = s.permit && addMonths(s.permit.date, 18);
    if (date < from && from === turns18(s)) return { stop: `The practical exam is only for students who are 18. This student turns 18 on ${fmt(from)}.` };
    if (date < from) return { stop: `The practical exam needs 3 months on the learner's permit. The earliest date is ${fmt(from)}.` };
    if (to && date > to) return { stop: `The learner's permit expires on ${fmt(to)}. Choose an earlier date.` };
  }
  if (k === 'w' && s.m.passed && date > addMonths(s.m.passed, 6)) return { warn: `The medical will be older than 6 months by then. It is valid to ${fmt(addMonths(s.m.passed, 6))}.` };
  if (k === 'w' && !s.m.passed && !s.m.date) return { warn: 'This student has no medical date yet.' };
  return {};
}
const TIMES = ['08:30 AM', '09:30 AM', '10:30 AM', '01:30 PM'].map(t => [t, t]);
function setResult(s, k, ok, day) {
  const e = s[k], low = CHECKS[k].low; e.tries.push({ date: day, ok }); e.passed = ok ? day : null; e.date = null;
  if (ok && k === 'm') s.docs.med = true;
  const sms = syncSms(s).filter(m => ['under18', 'practice'].includes(m.type)); log(`${s.name} ${ok ? 'passed' : 'failed'} the ${low}`, s.branch);
  toast(ok ? `${s.name} passed the ${low}.${k === 'p' ? '' : smsWords(sms)}` : `${s.name} failed the ${low}. Add a new date.`);
}

/* ---------- dialogs ---------- */
const actsRow = label => `<p class="err" role="alert" hidden></p><div class="acts">${btn('Go back', 'close')}<button class="btn main">${label}</button></div>`;
const D = {
  pay(id) { const s = student(id), b = balance(s); dialog(`<form data-form="pay" data-id="${id}" novalidate><h2 id="dlg-t">Take payment from ${esc(s.name)}</h2><p>Balance now: <b>${rs(b)}</b></p><label class="field"><span>Amount (Rs.)</span><input name="amt" type="number" min="1" max="${b}" inputmode="numeric" value="${Math.min(b, 10000)}"></label><label class="field"><span>Paid by</span><select name="method">${opts([['Cash', 'Cash'], ['Bank transfer', 'Bank transfer'], ['Card', 'Card']], 'Cash')}</select></label><label class="field"><span>Next payment due</span><input name="due" type="date" min="${TODAY}" value="${s.due && s.due > TODAY ? s.due : addDays(TODAY, 30)}"><small>Not needed if this clears the balance.</small></label>${actsRow('Record payment')}</form>`); $('#dlg [name=amt]').select(); },
  exam(id, k) { const s = student(id), e = s[k], c = CHECKS[k], from = k === 'p' ? practicalFrom(s) : TODAY, min = from > TODAY ? from : TODAY; dialog(`<form data-form="exam" data-id="${id}" data-k="${k}" novalidate><h2 id="dlg-t">${e.date ? 'Change' : 'Add'} ${c.low} date</h2><p>${esc(s.name)}${k === 'p' ? `. Earliest date: <b>${fmt(min)}</b>` : ''}</p><label class="field"><span>Date</span><input name="date" type="date" min="${min}" value="${e.date || ''}"></label><label class="field"><span>Time</span><select name="time">${opts(TIMES, e.time || '08:30 AM')}</select></label><label class="field"><span>Place</span><input name="place" value="${esc(e.place || c.place)}"></label><p class="note" hidden></p>${actsRow('Save date')}</form>`); },
  result(id, k, pre) { const s = student(id), e = s[k], c = CHECKS[k]; dialog(`<form data-form="result" data-id="${id}" data-k="${k}" novalidate><h2 id="dlg-t">Mark ${c.low}</h2><p>${esc(s.name)}${e.date ? `, booked for ${fmt(e.date)}` : ''}</p><fieldset class="pick"><legend>Result</legend><div class="ticks two-up"><label><input type="radio" name="ok" value="1"><span>Passed</span></label><label><input type="radio" name="ok" value="0"><span>Failed</span></label></div></fieldset><label class="field"><span>Date of the ${c.low}</span><input name="date" type="date" max="${TODAY}" value="${e.date && e.date < TODAY ? e.date : TODAY}"></label>${resultExtra(s, k)}${actsRow('Save result')}</form>`); if (pre) $(`#dlg [name=ok][value="${pre}"]`).click(); },
  permit(id) { const s = student(id); dialog(`<form data-form="permit" data-id="${id}" novalidate><h2 id="dlg-t">Learner's permit</h2><label class="field"><span>Permit number</span><input name="no" autocomplete="off"></label><label class="field"><span>Issue date</span><input name="date" type="date" max="${TODAY}" min="${s.w.passed > TODAY ? TODAY : s.w.passed}" value="${TODAY}"><small>The practical exam can be booked 3 months after this date.</small></label>${actsRow('Save permit')}</form>`); },
  payoff(no) { const p = db.payments.find(p => p.no === no); dialog(`<form data-form="payoff" data-id="${no}" novalidate><h2 id="dlg-t">Cancel payment ${no}</h2><p>${esc(student(p.sid).name)}, ${rs(p.amt)}. The payment stays on record with your reason, and the balance goes back up.</p><label class="field"><span>Reason</span><input name="reason" autocomplete="off"></label>${actsRow('Cancel payment')}</form>`); },
  price(id) { const p = db.prices[id]; dialog(`<form data-form="price" data-id="${id}" novalidate><h2 id="dlg-t">Price: ${vehNames(id)}</h2><label class="field"><span>Without training (Rs.)</span><input name="no" type="number" min="1" inputmode="numeric" value="${p.no ?? ''}"></label><label class="field"><span>With training (Rs.)</span><input name="yes" type="number" min="1" inputmode="numeric" value="${p.yes ?? ''}"></label><label class="field"><span>Lessons when training is included</span><input name="lessons" type="number" min="1" inputmode="numeric" value="${p.lessons}"></label>${actsRow('Save price')}</form>`); },
  staffadd() { dialog(`<form data-form="staffadd" novalidate><h2 id="dlg-t">Add staff login</h2><label class="field"><span>Name</span><input name="name" autocomplete="off"></label><label class="field"><span>Branch</span><select name="branch">${opts(BRANCHES.map(b => [b.id, b.name]), scope === 'all' ? 'b1' : scope)}</select></label><label class="field"><span>Username</span><input name="user" autocomplete="off" autocapitalize="none"></label><label class="field"><span>Password</span><input name="pass" type="password" autocomplete="new-password"><small>At least 6 characters. Use a made-up one in this demo.</small></label>${actsRow('Add login')}</form>`); },
  receipt(no) {
    const p = db.payments.find(p => p.no === no), s = student(p.sid), upto = db.payments.filter(x => x.sid === s.id && !x.off && x.no <= no).reduce((a, x) => a + x.amt, 0), b = BRANCHES.find(b => b.id === p.branch);
    dialog(`<div class="body"><h2 id="dlg-t" class="sr">Receipt ${no}</h2><div class="receipt"><div class="rh"><img src="${IMG.logo}" alt="Asiri Driving School"></div><dl class="facts"><dt>Receipt</dt><dd>${no}</dd><dt>Date</dt><dd>${fmt(p.date)}</dd><dt>Student</dt><dd>${esc(s.name)}, no. ${esc(s.regNo)}</dd><dt>Course</dt><dd>${esc(course(s))}</dd><dt>Paid by</dt><dd>${p.method}</dd><dt>Amount</dt><dd class="big">${rs(p.amt)}</dd><dt>Balance after</dt><dd>${rs(s.price - s.discount - upto)}</dd><dt>Received by</dt><dd>${esc(p.by)}, ${esc(b.name)}</dd><dt>Note</dt><dd>Demo receipt, not valid</dd></dl></div><div class="acts">${btn('Close', 'close')}${btn('Print receipt', 'print', '', 'btn main')}</div></div>`);
  },
};

/* ---------- forms ---------- */
const fail = (f, t, name) => { const e = $('.err', f); e.textContent = t; e.hidden = false; if (f.dataset.form === 'exam') $('.note', f).hidden = true; f.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); if (name) { const i = f.elements[name]; i.setAttribute?.('aria-invalid', 'true'); i.focus?.(); } };
function takePayment(s, amt, method) {
  const p = { no: 'R' + db.nextR++, sid: s.id, branch: s.branch, date: TODAY, amt, method, by: me.name, off: null };
  db.payments.push(p); addSms(s, 'paid', TODAY, { amt, no: p.no, bal: balance(s) }); log(`Recorded payment ${p.no}, ${rs(amt)}`, s.branch); return p;
}
const slot = (date, time, k) => ({ date: date || null, time: date ? time : '', place: date ? CHECKS[k].place : '', tries: [], passed: null });
const FORMS = {
  login(f, v) {
    const u = db.staff.find(s => s.user === v.user.trim().toLowerCase());
    if (!v.user.trim() || !v.pass) return fail(f, 'Enter your username and password.', v.user.trim() ? 'pass' : 'user');
    if (!u || u.pass !== v.pass || u.role !== v.role) return fail(f, `Username or password is wrong for ${v.role === 'admin' ? 'Admin' : 'Worker'} sign-in.`, 'user');
    if (!u.active) return fail(f, 'This login is closed. Ask the admin to open it.');
    if (u.role === 'worker' && u.branch !== v.branch) return fail(f, `This login does not belong to ${branchName(v.branch)}. Choose the right branch.`);
    me = u; scope = 'all'; lastRoad = null; Object.assign(ui, { q: '', stage: '', pview: 'owing', msg: 'all', dayInc: '', dayExp: '' }); calMonth = TODAY.slice(0, 7); shell(); go(isAdmin() ? 'overview' : 'today');
  },
  register(f, v) {
    const regNo = (v.regno || '').trim(), br = isAdmin() ? v.branch : me.branch;
    if (!regNo) return fail(f, 'Enter the register number from the register book.', 'regno');
    if (db.students.some(s => s.branch === br && String(s.regNo).toLowerCase() === regNo.toLowerCase())) return fail(f, `Register number ${regNo} is already used at ${branchName(br)}. The next free number is ${nextRegNo(br)}.`, 'regno');
    const nic = v.nic.trim().toUpperCase(), info = readNIC(nic), mobile = phoneKey(v.mobile), key = courseKey([...f.querySelectorAll('[name=veh]:checked')].map(x => x.value)), tr = !!v.tr, price = key ? priceOf(key, tr) : null, disc = +v.discount || 0, first = +v.first || 0;
    if (!info) return fail(f, 'Check the NIC number. It needs 12 digits, or 9 digits and V.', 'nic');
    const dup = db.students.find(s => s.nic === nic);
    if (dup) return fail(f, inScope(dup) ? `${dup.name} is already registered with this NIC.` : 'This NIC is already registered at another branch. Ask the admin.', 'nic');
    if (!v.dob) return fail(f, 'Enter the date of birth.', 'dob');
    if (v.name.trim().length < 3) return fail(f, 'Enter the full name as on the NIC.', 'name');
    if (!/^07\d{8}$/.test(mobile)) return fail(f, 'Enter a Sri Lankan mobile number, such as 077 123 4567.', 'mobile');
    if (!key) { fail(f, 'Tick at least one course: bike, three-wheel or van.'); return $('[name=veh]', f).focus(); }
    if (price === null) return fail(f, `${vehNames(key)} has no price yet. Ask the admin to set it in Courses and prices.`);
    if (disc < 0 || disc > price) return fail(f, 'The discount must be between 0 and the course price.', 'discount');
    if (first < 0 || first > price - disc) return fail(f, `The first payment cannot be more than ${rs(price - disc)}.`, 'first');
    if (price - disc - first > 0 && (!v.due || v.due < TODAY)) return fail(f, 'Choose when the next payment is due.', 'due');
    for (const k of ['m', 'w']) if (v[k + 'date']) { const c = checkExam({ dob: v.dob, m: { date: v.mdate } }, k, v[k + 'date']); if (c.stop) return fail(f, `${CHECKS[k].name}: ${c.stop}`, k + 'date'); }
    if (!f.elements.consent.checked) return fail(f, 'Ask the student to agree to the data and SMS notice, then tick the box.', 'consent');
    const docs = [...f.querySelectorAll('[name=doc]:checked')].map(x => x.value);
    const s = { id: 'A' + db.nextS++, regNo, book: {}, branch: br, name: v.name.trim().replace(/\s+/g, ' '), nic, dob: v.dob, sex: info.sex, mobile, address: v.address.trim(), lang: v.lang, course: key, tr, need: tr ? db.prices[key].lessons : 0, price, discount: disc, reg: TODAY, docs: Object.fromEntries(Object.keys(DOCS).map(k => [k, docs.includes(k)])), m: slot(v.mdate, v.mtime, 'm'), w: slot(v.wdate, v.wtime, 'w'), p: slot(), permit: null, lessons: 0, licence: null, due: v.due || null };
    db.students.push(s); log(`Registered ${s.name} (no. ${s.regNo})`, s.branch); addSms(s, 'welcome', TODAY); if (first) takePayment(s, first, v.method); setDue(s); syncSms(s); save();
    go('student', s.id); toast(`${s.name} is registered. Welcome SMS added to messages.`);
  },
  pay(f, v) {
    const s = student(f.dataset.id), b = balance(s), amt = Math.round(+v.amt);
    if (!(amt > 0)) return fail(f, 'Enter the amount received.', 'amt'); if (amt > b) return fail(f, `The balance is ${rs(b)}. Enter that amount or less.`, 'amt');
    if (amt < b && (!v.due || v.due < TODAY)) return fail(f, 'Choose when the next payment is due.', 'due');
    const p = takePayment(s, amt, v.method); s.due = amt < b ? v.due : null; setDue(s); closeDlg(); refresh(); D.receipt(p.no); toast(`Payment ${p.no} recorded. Receipt SMS added to messages.`);
  },
  exam(f, v) {
    const s = student(f.dataset.id), k = f.dataset.k, c = checkExam(s, k, v.date);
    if (c.stop) return fail(f, c.stop, 'date'); if (!v.place.trim()) return fail(f, 'Enter the place.', 'place');
    Object.assign(s[k], { date: v.date, time: v.time, place: v.place.trim() }); const d = syncSms(s).filter(m => m.keys.includes(`${k}:${v.date}`)); log(`Set ${CHECKS[k].low} for ${s.name} on ${fmt(v.date)}`, s.branch);
    closeDlg(); refresh(); toast(`${CHECKS[k].name} date saved.${smsWords(d)}`);
  },
  result(f, v) {
    const s = student(f.dataset.id), k = f.dataset.k;
    if (!v.ok) return fail(f, 'Choose Passed or Failed.'); if (!v.date || v.date > TODAY) return fail(f, 'Enter the date it was held. It cannot be after today.', 'date');
    if (k === 'p' && v.date < s.w.passed) return fail(f, `The practical exam cannot be before the written exam on ${fmt(s.w.passed)}.`, 'date');
    const extra = v.ok === '1' && checkExtra(s, k, v);
    if (extra) return fail(f, extra[0], extra[1]);
    setResult(s, k, v.ok === '1', v.date); if (v.ok === '1') saveExtra(s, k, v); save(); closeDlg(); refresh();
  },
  permit(f, v) { const s = student(f.dataset.id); if (!v.no.trim()) return fail(f, 'Enter the permit number.', 'no'); if (!v.date || v.date > TODAY) return fail(f, 'Enter the issue date.', 'date'); s.permit = { no: v.no.trim(), date: v.date }; log(`Added learner's permit for ${s.name}`, s.branch); closeDlg(); refresh(); toast(`Permit saved. Practical exam possible from ${fmt(addMonths(v.date, 3))}.`); },
  payoff(f, v) { if (v.reason.trim().length < 4) return fail(f, 'Write a short reason.', 'reason'); const p = db.payments.find(p => p.no === f.dataset.id), s = student(p.sid); p.off = v.reason.trim(); if (!s.due) s.due = TODAY; setDue(s); log(`Cancelled payment ${p.no}, ${rs(p.amt)}: ${p.off}`, p.branch); closeDlg(); refresh(); toast(`Payment ${p.no} cancelled.`); },
  price(f, v) { const no = Math.round(+v.no), yes = Math.round(+v.yes), les = Math.round(+v.lessons), k = f.dataset.id; if (!(no > 0)) return fail(f, 'Enter the price without training.', 'no'); if (!(yes > 0)) return fail(f, 'Enter the price with training.', 'yes'); if (!(les > 0)) return fail(f, 'Enter the number of lessons.', 'lessons'); db.prices[k] = { no, yes, lessons: les }; log(`Set ${vehNames(k)} price: ${rs(no)} without training, ${rs(yes)} with training`, null); closeDlg(); refresh(); toast(`${vehNames(k)} price saved.`); },
  staffadd(f, v) { const u = v.user.trim().toLowerCase(); if (!v.name.trim()) return fail(f, 'Enter the name.', 'name'); if (!/^[a-z0-9._-]{3,}$/.test(u)) return fail(f, 'Use at least 3 letters or numbers for the username, without spaces.', 'user'); if (db.staff.some(s => s.user === u)) return fail(f, 'This username is already used.', 'user'); if (v.pass.length < 6) return fail(f, 'Use at least 6 characters for the password.', 'pass'); db.staff.push({ id: 's' + Date.now(), name: v.name.trim(), user: u, pass: v.pass, role: 'worker', branch: v.branch, active: true }); log(`Added login ${u}`, v.branch); closeDlg(); refresh(); toast(`${v.name.trim()} can now sign in to ${branchName(v.branch)}.`); },
  closing(f, v) { if (v.count === '' || +v.count < 0) return; db.closing[me.branch] = { date: TODAY, count: +v.count }; log(`Closed cash: counted ${rs(+v.count)}`, me.branch); refresh(); },
};
function regSum() {
  const f = $('[data-form=register]'); if (!f) return;
  const key = courseKey([...f.querySelectorAll('[name=veh]:checked')].map(x => x.value)), tr = !!f.elements.tr.value, price = key ? priceOf(key, tr) : null, d = +f.elements.discount.value || 0, a = +f.elements.first.value || 0, l = $('#r-line');
  l.className = 'wide price-line' + (key && price === null ? ' none' : '');
  l.textContent = !key ? 'Tick one or more courses to see the price.' : price === null ? `${vehNames(key)}: no price set yet. The admin can set it in Courses and prices.` : `${vehNames(key)}, ${tr ? 'with' : 'without'} training: ${rs(price)}`;
  $('#r-price').textContent = price === null ? 'Not chosen' : rs(price); $('#r-disc').textContent = d ? '-' + rs(d) : rs(0); $('#r-first').textContent = a ? '-' + rs(a) : rs(0); $('#r-bal').textContent = price === null ? 'Rs. 0' : rs(price - d - a);
}
function csv(k) {
  const rows = k === 'students' ? [['Register number', 'Name', 'Branch', 'Mobile', 'NIC', 'Course', 'Training', 'Medical', 'Written exam', 'Practical exam', 'Balance'], ...students().map(s => [s.regNo, s.name, branchName(s.branch), asText(s.mobile), asText(s.nic), vehNames(s.course), s.tr ? 'Yes' : 'No', ...['m', 'w', 'p'].map(k => s[k].passed ? 'Passed ' + s[k].passed : s[k].date || ''), balance(s)])] : [['Receipt', 'Date', 'Student', 'Branch', 'Method', 'Amount', 'Cancelled'], ...payments().map(p => [p.no, p.date, student(p.sid).name, branchName(p.branch), p.method, p.amt, p.off || ''])];
  saveCsv(`asiri-${k}.csv`, rows);
}
function saveCsv(name, rows) {
  // numbers like 0771234567 or 067129 stay as written in Excel, without losing the first 0
  const cell = x => { if (x && x.text !== undefined) return /^\d+$/.test(x.text) ? `"=""${x.text}"""` : cell(x.text); x = String(x); if (/^[=+\-@]/.test(x) && isNaN(x)) x = "'" + x; return `"${x.replace(/"/g, '""')}"`; };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('File downloaded. It opens in Excel.');
}

/* ---------- actions ---------- */
const ACTS = {
  fill(d) { const f = $('[data-form=login]'); f.elements.user.value = d.u; f.elements.pass.value = d.p; $('.err', f).hidden = true; $('.btn.main', f).focus(); },
  go: d => go(d.p), open: d => { hideHits(); go('student', d.id); }, logout() { me = null; $('#toast').hidden = true; loginView(); $('h1').focus(); },
  reset() { dialog(`<div class="body"><h2 id="dlg-t">Delete all data?</h2><p>This deletes every student, payment, expense and message in this browser, and puts prices and logins back to the start. It cannot be undone.</p><div class="acts">${btn('Go back', 'close')}${btn('Delete all data', 'resetyes', '', 'btn main')}</div></div>`); },
  resetyes() { db = emptyDb(); db.demo = true; save(); me = db.staff.find(s => s.role === 'admin'); closeDlg(); go('overview'); toast('All data is deleted. The system is empty.'); },
  close: closeDlg, print: () => window.print(), pay: d => D.pay(d.id), exam: d => D.exam(d.id, d.k), result: d => D.result(d.id, d.k), permit: d => D.permit(d.id), payoff: d => D.payoff(d.id), price: d => D.price(d.id), staffadd: () => D.staffadd(), receipt: d => D.receipt(d.id), csv: d => csv(d.k),
  quick(d) { if (d.ok) return D.result(d.id, d.k, '1'); const s = student(d.id); setResult(s, d.k, !!d.ok, s[d.k].date); refresh(); },
  undo(d) { const s = student(d.id), e = s[d.k]; e.tries.pop(); e.passed = null; syncSms(s); log(`Removed ${CHECKS[d.k].low} result for ${s.name}`, s.branch); refresh(); toast('Result removed. You can mark it again.'); },
  lesson(d) { const s = student(d.id), n = s.need; s.lessons++; log(`Added lesson ${s.lessons} for ${s.name}`, s.branch); refresh(); toast(s.lessons >= n ? 'All lessons finished.' : `Lesson ${s.lessons} of ${n} added.`); },
  licence(d) { const s = student(d.id); s.licence = TODAY; log(`${s.name} received the licence`, s.branch); refresh(); toast(`${s.name} has the licence.`); },
  remind(d) { const s = student(d.id); addSms(s, 'due', TODAY, { amt: balance(s), date: s.due }); log(`Sent payment reminder to ${s.name}`, s.branch); save(); toast(`Reminder to ${s.name} added to messages.`); },
  resend(d) { const m = db.sms.find(m => m.id === +d.id); m.status = 'delivered'; m.date = TODAY; refresh(); toast('Message sent again (demo only).'); },
  called(d) { const m = db.sms.find(m => m.id === +d.id), s = student(m.sid); m.called = true; log(`Phoned ${s.name} after a failed SMS`, s.branch); refresh(); toast(`${s.name} marked as called.`); },
  toggle(d) { const s = db.staff.find(s => s.id === d.id); s.active = !s.active; log(`${s.active ? 'Opened' : 'Closed'} login ${s.user}`, s.branch); refresh(); toast(`Login ${s.user} is ${s.active ? 'open' : 'closed'}.`); },
  pview(d) { ui.pview = d.k; refresh(); $(`[data-act=pview][data-k=${d.k}]`)?.focus(); }, mview(d) { ui.msg = d.k; refresh(); $(`[data-act=mview][data-k=${d.k}]`)?.focus(); },
  late() { ui.pview = 'owing'; go('payments'); }, offs() { ui.pview = 'off'; go('payments'); }, fails() { ui.msg = 'failed'; go('messages'); },
  cal(d) { calMonth = +d.n ? addMonths(calMonth + '-01', +d.n).slice(0, 7) : TODAY.slice(0, 7); refresh(); $(`[data-act=cal][data-n="${d.n}"]`)?.focus(); },
};
const hideHits = () => { const h = $('.hits'); if (h) { h.hidden = true; $('#find').value = ''; } };

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) return ACTS[b.dataset.act](b.dataset); if (!e.target.closest('.find')) { const h = $('.hits'); if (h) h.hidden = true; } });
document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); FORMS[f.dataset.form](f, Object.fromEntries(new FormData(f))); });
document.addEventListener('change', e => {
  const t = e.target, f = t.form;
  if (t.name === 'role') { loginView(t.value); $(`[name=role][value=${t.value}]`).focus(); }
  else if (f?.dataset.form === 'login' && t.name === 'branch') { loginView('worker', t.value); $('[name=branch]').focus(); }
  else if (t.id === 'scope') { scope = t.value; go(route.p === 'student' ? 'students' : route.p, null, true); }
  else if (t.id === 'expm') { ui.expMonth = t.value; refresh(); $('#expm').focus(); }
  else if (t.id === 'repm') { ui.repMonth = t.value; refresh(); $('#repm').focus(); }
  else if (t.id === 'sstage') { ui.stage = t.value; $('#slist').innerHTML = studentTable(); }
  else if (t.dataset.doc) { const s = student(route.id); s.docs[t.dataset.doc] = t.checked; const k = t.dataset.doc; refresh(); $(`[data-doc=${k}]`)?.focus(); }
  else if (f?.dataset.form === 'exam' && t.name === 'date') { const c = checkExam(student(f.dataset.id), f.dataset.k, t.value), n = $('.note', f); n.hidden = !(c.stop || c.warn); n.className = 'note' + (c.stop ? ' bad' : ''); n.textContent = c.stop || c.warn || ''; $('.err', f).hidden = true; }
});
document.addEventListener('input', e => {
  const t = e.target, er = t.form && $('.err', t.form); if (er) er.hidden = true; t.removeAttribute('aria-invalid');
  if (t.id === 'find') { const h = $('.hits'), q = t.value.trim(); if (q.length < 2) { h.hidden = true; return; } const r = findStudents(q); h.hidden = false; h.innerHTML = r.slice(0, 8).map(s => `<button type="button" data-act="open" data-id="${s.id}"><b>${esc(s.name)}</b><span>${fmtPhone(s.mobile)}</span><span>No. ${esc(s.regNo)}${isAdmin() ? ', ' + branchName(s.branch) : ''}</span><span>${balance(s) > 0 ? rs(balance(s)) + ' to pay' : 'Paid'}</span></button>`).join('') || `<p>No student found${isAdmin() ? '' : ' in your branch'}.</p>`; }
  else if (t.id === 'sq') { ui.q = t.value; $('#slist').innerHTML = studentTable(); }
  else if (t.form?.dataset.form === 'register') {
    if (t.name === 'nic') {
      const n = readNIC(t.value), m = $('#nic-msg'), dup = n && db.students.find(s => s.nic === t.value.trim().toUpperCase()); m.hidden = !n;
      if (n) { t.form.elements.dob.value = n.dob; const a = ageOn(n.dob, TODAY); m.innerHTML = dup ? `<p class="note bad">${inScope(dup) ? `${esc(dup.name)} is already registered with this NIC. ${btn('Open the record', 'open', `data-id="${dup.id}"`, 'link')}` : 'This NIC is already registered at another branch.'}</p>` : a < 17 ? `<p class="note">Age ${a}. The written exam needs age 17.</p>` : a < 18 ? `<p class="note">${n.sex}, age ${a}. Can do the written exam, but not the practical exam until ${fmt(addMonths(n.dob, 216))}.</p>` : `<p class="note good">${n.sex}, born ${fmt(n.dob)}, age ${a}.</p>`; }
    }
    regSum();
  }
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'find' || e.target.closest?.('.hits')) {
    const b = [...document.querySelectorAll('.hits button')], i = b.indexOf(document.activeElement);
    if (e.key === 'Enter' && i < 0 && !$('.hits').hidden && b[0]) { e.preventDefault(); b[0].click(); }
    if (e.key === 'ArrowDown' && b[i + 1]) { e.preventDefault(); b[i + 1].focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); (b[i - 1] || $('#find')).focus(); }
    if (e.key === 'Escape') $('.hits').hidden = true;
  }
});

