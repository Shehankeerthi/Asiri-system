/* Asiri Driving School demo: the register book (ලියාපදිංචි ලේඛනය).
   Each student's page has the same details as the paper register, filled step by step.
   The admin can print or download the register for any dates. */
'use strict';

/* vehicle classes as written in the register: bike A, three-wheel B1, van B */
const CLASS_OF = { bike: 'A', tw: 'B1', van: 'B' };
const classes = s => ['A', 'B', 'B1'].filter(c => s.course.split('+').some(v => CLASS_OF[v] === c)).join(', ');
const dot = d => d ? d.replaceAll('-', '.') : '';
const tries = (e, sep) => e.tries.map(t => `${dot(t.date)} ${t.ok ? 'Pass' : 'Fail'}`).join(sep);
const bookOf = s => s.book || (s.book = {});
const trainBook = (s, sep) => { const b = bookOf(s); return [b.trFrom && b.trTo ? `${dot(b.trFrom)} සිට ${dot(b.trTo)}` : '', b.trDays ? `දින ${b.trDays}` : ''].filter(Boolean).join(sep); };
function trainEnglish(s) {
  const b = bookOf(s), span = b.trFrom && b.trTo ? `${fmt(b.trFrom)} to ${fmt(b.trTo)}` : '';
  return [span, b.trDays ? many(+b.trDays, 'day') : ''].filter(Boolean).join(', ');
}
/* the next free register number at a branch */
function nextRegNo(branch) {
  const n = db.students.filter(s => s.branch === branch).map(s => parseInt(s.regNo, 10)).filter(n => n > 0);
  return String(n.length ? Math.max(...n) + 1 : 1);
}

/* ---------- on the student's page ---------- */
function bookPanel(s) {
  const b = bookOf(s), at = f => `data-id="${s.id}" data-f="${f}"`;
  const act = (f, has, can, wait) => can ? btn(has ? 'Edit' : 'Add', 'book', at(f), has ? 'link' : 'btn sm') : `<span class="soft">${wait}</span>`;
  const results = e => e.tries.map(t => `${fmt(t.date)} <span class="tag ${t.ok ? 'good' : 'bad'}">${t.ok ? 'Pass' : 'Fail'}</span>`).join('<br>');
  const rows = [
    ['Date and register number', 'දිනය, යොමු අංකය', `${fmt(s.reg)}, no. ${esc(s.regNo)}`, '', true],
    ['Name, NIC and address', 'නම, හැඳුනුම්පත් අංකය, ලිපිනය', `${esc(s.name)}<br>${esc(s.nic)}<br>${esc(s.address) || '<span class="soft">No address</span>'}`, '', true],
    ['Date of birth, age and phone', 'උපන් දිනය, වයස, දුරකථන අංකය', `${fmt(s.dob)}, age ${ageOn(s.dob, s.reg)}<br>${fmtPhone(s.mobile)}`, '', true],
    ['Vehicle classes', 'වාහන පන්ති', classes(s), '', true],
    ['Medical certificate number and date', 'වෛද්‍ය සහතික අංකය සහ දිනය', b.medNo ? `${esc(b.medNo)}<br>${fmt(s.m.passed)}` : s.m.passed ? `<span class="soft">Passed on ${fmt(s.m.passed)}</span>` : '', act('med', b.medNo, !!s.m.passed, 'After the medical is passed'), !!(b.medNo && s.m.passed)],
    ['Proficiency certificate number', 'ප්‍රවීණතා සහතික අංකය', esc(b.profNo || ''), act('prof', b.profNo, true), !!b.profNo],
    ['Driving licence they already have', 'රියදුරු බලපත්‍රයක් ඇත්නම් එහි අංකය, වාහන පන්ති හා දිනය', b.licNo ? [b.licNo, b.licClasses, b.licDate && fmt(b.licDate)].filter(Boolean).map(esc).join(', ') : b.licNone ? 'None' : '', act('lic', b.licNo || b.licNone, true), !!(b.licNo || b.licNone)],
    ['DMT reference number or bar code', 'මෝටර් රථ ප්‍රවාහන දෙපාර්තමේන්තුවේ යොමු අංකය / Bar code', esc(b.dmtNo || ''), act('dmt', b.dmtNo, true), !!b.dmtNo],
    ['Written exam date and result', 'මාර්ග නීති පරීක්ෂණ දිනය හා ප්‍රතිඵලය', results(s.w), s.w.passed ? '' : `<span class="soft">${s.w.date ? `Booked for ${fmt(s.w.date)}` : 'Marked under Medical and exams'}</span>`, !!s.w.passed],
    ['Training period', 'පුහුණුව ලැබූ කාලයන්', trainEnglish(s), act('train', b.trFrom || b.trDays, !!s.p.passed, 'Added when the practical exam is passed'), !!(b.trFrom || b.trDays)],
    ['Practical exam date and result', 'රියදුරු පරීක්ෂණ දිනය හා ප්‍රතිඵලය', results(s.p), s.p.passed ? '' : `<span class="soft">${s.p.date ? `Booked for ${fmt(s.p.date)}` : 'Marked under Medical and exams'}</span>`, !!s.p.passed],
  ];
  const n = rows.filter(r => r[4]).length;
  return `<section class="panel book"><div class="hd"><h2>Register book</h2><span class="tag ${n === rows.length ? 'good' : ''}">${n} of ${rows.length} filled</span></div><p class="soft">The same details as the paper register. Fill each one when the student reaches that step.</p><ol class="brows">${rows.map(r => `<li class="${r[4] ? 'done' : ''}"><div class="bl"><b>${r[0]}</b><span lang="si">${r[1]}</span></div><div class="bv">${r[2]}</div>${r[3] ? `<div class="ba">${r[3]}</div>` : ''}</li>`).join('')}</ol></section>`;
}

/* training dates: suggested from practice start to the day before the practical exam */
function trainFields(s, exam) {
  const b = bookOf(s), to = exam ? addDays(exam, -1) : '', from = s.tr && s.w.passed ? practiceStart(s) : '';
  return `<div class="form-grid"><label class="field"><span>Training from</span><input name="trFrom" type="date" max="${TODAY}" value="${b.trFrom || (from && to && from <= to ? from : '')}"></label><label class="field"><span>Training to</span><input name="trTo" type="date" max="${TODAY}" value="${b.trTo || (from && to && from <= to ? to : '')}"></label><label class="field wide"><span>Days of training</span><input name="trDays" type="number" min="1" inputmode="numeric" value="${b.trDays || s.lessons || ''}"><small>Fill the dates, the number of days, or both.${s.tr ? '' : ' This student chose no training, so it can stay empty.'}</small></label></div>`;
}
function trainCheck(v, need, exam) {
  const from = v.trFrom || '', to = v.trTo || '', days = (v.trDays || '').trim();
  if (!!from !== !!to) return ['Fill both training dates, or leave both empty.', from ? 'trTo' : 'trFrom'];
  if (from && to < from) return ['The training cannot end before it starts.', 'trTo'];
  if (exam && to > exam) return [`The training cannot end after the practical exam on ${fmt(exam)}.`, 'trTo'];
  if (days && !(/^\d+$/.test(days) && +days > 0)) return ['Enter the days of training as a number.', 'trDays'];
  if (need && !from && !days) return ['Add the training dates or the number of days.', 'trFrom'];
  return null;
}
const setTrain = (s, v) => Object.assign(bookOf(s), { trFrom: v.trFrom || '', trTo: v.trTo || '', trDays: v.trDays ? +v.trDays : '' });

/* extra details asked when a step is marked as passed */
function resultExtra(s, k) {
  const b = bookOf(s), e = s[k], day = e.date && e.date < TODAY ? e.date : TODAY;
  if (k === 'm') return `<div class="ex-f"><label class="field"><span>Medical certificate number</span><input name="medNo" autocomplete="off" value="${esc(b.medNo || '')}"><small>Can also be added later in the register book.</small></label></div>`;
  if (k === 'w') return `<div class="ex-f"><label class="field"><span>DMT reference number or bar code</span><input name="dmtNo" autocomplete="off" value="${esc(b.dmtNo || '')}"><small>Can also be added later in the register book.</small></label></div>`;
  return `<fieldset class="pick ex-f"><legend>Training period</legend>${trainFields(s, day)}</fieldset>`;
}
const checkExtra = (s, k, v) => k === 'p' ? trainCheck(v, s.tr, v.date) : null;
function saveExtra(s, k, v) {
  const b = bookOf(s);
  if (k === 'm' && v.medNo.trim()) b.medNo = v.medNo.trim();
  if (k === 'w' && v.dmtNo.trim()) b.dmtNo = v.dmtNo.trim();
  if (k === 'p') setTrain(s, v);
}

const BOOK_FIELDS = { med: 'Medical certificate number', prof: 'Proficiency certificate number', lic: 'Driving licence they already have', dmt: 'DMT reference number or bar code', train: 'Training period' };
D.book = (id, f) => {
  const s = student(id), b = bookOf(s), one = (name, label, val) => `<label class="field"><span>${label}</span><input name="${name}" autocomplete="off" value="${esc(val || '')}"></label>`;
  const body = {
    med: one('medNo', 'Medical certificate number', b.medNo) + `<p class="soft">Medical passed on ${fmt(s.m.passed)}.</p>`,
    prof: one('profNo', 'Proficiency certificate number', b.profNo),
    dmt: one('dmtNo', 'DMT reference number or bar code', b.dmtNo),
    lic: `<fieldset class="pick"><legend>Does the student already have a driving licence?</legend><div class="ticks two-up"><label><input type="radio" name="has" value="0" ${b.licNone ? 'checked' : ''}><span>No</span></label><label><input type="radio" name="has" value="1" ${b.licNo ? 'checked' : ''}><span>Yes</span></label></div></fieldset><div class="form-grid lic-f">${one('licNo', 'Licence number', b.licNo).replace('class="field"', 'class="field wide"')}${one('licClasses', 'Vehicle classes on it', b.licClasses)}<label class="field"><span>Issue date</span><input name="licDate" type="date" max="${TODAY}" value="${b.licDate || ''}"></label></div>`,
    train: trainFields(s, s.p.passed),
  }[f];
  dialog(`<form data-form="book" data-id="${id}" data-f="${f}" novalidate><h2 id="dlg-t">${BOOK_FIELDS[f]}</h2><p>${esc(s.name)}, no. ${esc(s.regNo)}</p>${body}${actsRow('Save')}</form>`);
  $('#dlg input:not([type=radio])')?.focus();
};
ACTS.book = d => D.book(d.id, d.f);
FORMS.book = (f, v) => {
  const s = student(f.dataset.id), b = bookOf(s), k = f.dataset.f;
  if (k === 'med' || k === 'prof' || k === 'dmt') {
    const name = k + 'No'; if (!v[name].trim()) return fail(f, `Enter the ${BOOK_FIELDS[k].toLowerCase().replace('dmt', 'DMT')}.`, name); b[name] = v[name].trim();
  }
  if (k === 'lic') {
    if (!v.has) return fail(f, 'Choose No or Yes.');
    if (v.has === '1' && !v.licNo.trim()) return fail(f, 'Enter the licence number.', 'licNo');
    Object.assign(b, v.has === '1' ? { licNone: false, licNo: v.licNo.trim(), licClasses: v.licClasses.trim(), licDate: v.licDate } : { licNone: true, licNo: '', licClasses: '', licDate: '' });
  }
  if (k === 'train') { const e = trainCheck(v, s.tr, s.p.passed); if (e) return fail(f, e[0], e[1]); setTrain(s, v); }
  log(`Updated the register book for ${s.name}: ${BOOK_FIELDS[k].toLowerCase()}`, s.branch); closeDlg(); refresh(); toast('Register book updated.');
};

/* ---------- admin: print or download the register ---------- */
Object.assign(ui, { bkFrom: TODAY.slice(0, 8) + '01', bkTo: TODAY, bkBy: 'reg' });
const BOOK_HEAD = ['දිනය', 'යොමු අංකය', 'නම<br>හැඳුනුම්පත් අංකය<br>ලිපිනය', 'උපන් දිනය<br>වයස<br>දුරකථන අංකය', 'වාහන පන්ති', 'වෛද්‍ය සහතික අංකය සහ දිනය<br>ප්‍රවීණතා සහතික අංකය', 'රියදුරු බලපත්‍රයක් ඇත්නම් එහි අංකය, වාහන පන්ති හා දිනය', 'මෝටර් රථ ප්‍රවාහන දෙපාර්තමේන්තුවේ යොමු අංකය / Bar code', 'මාර්ග නීති පරීක්ෂණ දිනය හා ප්‍රතිඵලය', 'පුහුණුව ලැබූ කාලයන්', 'රියදුරු පරීක්ෂණ දිනය හා ප්‍රතිඵලය', 'රියදුරු පාසල් අධිකාරියගේ අත්සන'];
const bookDate = s => ui.bkBy === 'p' ? s.p.passed : s.reg;
const bookList = () => students().filter(s => { const d = bookDate(s); return d && d >= ui.bkFrom && d <= ui.bkTo; })
  .sort((a, b) => BRANCHES.findIndex(x => x.id === a.branch) - BRANCHES.findIndex(x => x.id === b.branch) || (bookDate(a) < bookDate(b) ? -1 : bookDate(a) > bookDate(b) ? 1 : (parseInt(a.regNo, 10) || 0) - (parseInt(b.regNo, 10) || 0)));
const periodWords = () => `${fmt(ui.bkFrom)} to ${fmt(ui.bkTo)}, by ${ui.bkBy === 'p' ? 'practical exam passed' : 'registration'} date`;
function bookRow(s) {
  const b = bookOf(s), x = v => esc(v || '');
  return `<tr><td>${dot(s.reg)}</td><td>${x(s.regNo)}</td><td>${x(s.name)}<br>${x(s.nic)}<br>${x(s.address)}</td><td>${dot(s.dob)}<br>${ageOn(s.dob, s.reg)}<br>${s.mobile}</td><td>${classes(s)}</td><td>${[b.medNo && x(b.medNo), s.m.passed && dot(s.m.passed), b.profNo && x(b.profNo)].filter(Boolean).join('<br>')}</td><td>${b.licNo ? [b.licNo, b.licClasses, dot(b.licDate)].filter(Boolean).map(esc).join(', ') : b.licNone ? '-' : ''}</td><td>${x(b.dmtNo)}</td><td>${tries(s.w, '<br>')}</td><td>${trainBook(s, '<br>')}</td><td>${tries(s.p, '<br>')}</td><td></td></tr>`;
}
PAGES.book = () => {
  const list = bookList(), wrong = ui.bkFrom > ui.bkTo;
  const groups = BRANCHES.filter(b => scope === 'all' || scope === b.id).map(b => [b, list.filter(s => s.branch === b.id)]).filter(g => g[1].length);
  const filters = `<div class="bk-filters"><label class="field"><span>From</span><input id="bkfrom" type="date" value="${ui.bkFrom}"></label><label class="field"><span>To</span><input id="bkto" type="date" value="${ui.bkTo}"></label><label class="field"><span>Choose students by</span><select id="bkby">${opts([['reg', 'Registration date'], ['p', 'Practical exam passed']], ui.bkBy)}</select></label></div>`;
  const empty = wrong ? 'The From date is after the To date.' : `No students ${ui.bkBy === 'p' ? 'passed the practical exam' : 'were registered'} in these dates${scope === 'all' ? '' : ` at ${esc(branchName(scope))}`}.`;
  return `<div class="no-print">${top_('Register book', 'The same columns as the paper register. Choose the dates, then print or download.', list.length ? btn('Download for Excel (CSV)', 'bookcsv') + btn('Print or save as PDF', 'bookprint', '', 'btn main') : '')}${filters}</div>
    ${groups.length && !wrong ? `<div class="bookp">${groups.map(([b, l]) => `<section class="panel bk-branch"><header class="bk-head"><img src="${IMG.logo}" alt="Asiri Driving School"><div><h2>${SCHOOL}, ${esc(b.name)}</h2><p><span lang="si">ලියාපදිංචි ලේඛනය</span>. ${periodWords()}. ${many(l.length, 'student')}.</p></div></header><div class="scroll"><table class="bk"><thead lang="si"><tr>${BOOK_HEAD.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${l.map(bookRow).join('')}</tbody></table></div></section>`).join('')}</div>` : `<section class="panel"><p class="empty">${empty}</p></section>`}`;
};
ACTS.bookprint = () => {
  const st = document.createElement('style'); st.id = 'land'; st.textContent = '@page { size: A4 landscape; margin: 9mm; }';
  document.head.append(st); document.body.classList.add('pr', 'prb'); window.print();
};
window.addEventListener('afterprint', () => { $('#land')?.remove(); document.body.classList.remove('prb'); });
ACTS.bookcsv = () => {
  const head = ['ශාඛාව (Branch)', 'දිනය (Date)', 'යොමු අංකය (Register no.)', 'නම (Name)', 'හැඳුනුම්පත් අංකය (NIC)', 'ලිපිනය (Address)', 'උපන් දිනය (Date of birth)', 'වයස (Age)', 'දුරකථන අංකය (Phone)', 'වාහන පන්ති (Vehicle classes)', 'වෛද්‍ය සහතික අංකය (Medical certificate no.)', 'වෛද්‍ය සහතික දිනය (Medical date)', 'ප්‍රවීණතා සහතික අංකය (Proficiency certificate no.)', 'බලපත්‍ර අංකය (Licence no.)', 'බලපත්‍රයේ වාහන පන්ති (Licence classes)', 'බලපත්‍ර දිනය (Licence date)', 'DMT යොමු අංකය / Bar code', 'මාර්ග නීති පරීක්ෂණය (Written exam)', 'පුහුණුව සිට (Training from)', 'පුහුණුව දක්වා (Training to)', 'පුහුණු දින (Training days)', 'රියදුරු පරීක්ෂණය (Practical exam)'];
  const rows = bookList().map(s => { const b = bookOf(s); return [branchName(s.branch), dot(s.reg), s.regNo, s.name, asText(s.nic), s.address, dot(s.dob), ageOn(s.dob, s.reg), asText(s.mobile), classes(s), asText(b.medNo), dot(s.m.passed), asText(b.profNo), b.licNo ? asText(b.licNo) : b.licNone ? 'None' : '', b.licClasses || '', dot(b.licDate), asText(b.dmtNo), tries(s.w, '; '), dot(b.trFrom), dot(b.trTo), b.trDays || '', tries(s.p, '; ')]; });
  saveCsv(`asiri-register-book-${ui.bkFrom}-to-${ui.bkTo}.csv`, [head, ...rows]); toast('File downloaded. It opens in Excel.');
};
document.addEventListener('change', e => {
  const t = e.target, f = t.form;
  if (['bkfrom', 'bkto', 'bkby'].includes(t.id)) { if (t.value) ui[{ bkfrom: 'bkFrom', bkto: 'bkTo', bkby: 'bkBy' }[t.id]] = t.value; refresh(); $('#' + t.id).focus(); }
  if (f?.dataset.form === 'register' && t.name === 'branch') { const r = f.elements.regno; if (r.value === r.dataset.auto) r.value = r.dataset.auto = nextRegNo(t.value); }
});

/* ---------- one demo student, added once so every screen has something to show ---------- */
function addDemo() {
  const s = {
    id: 'A' + db.nextS++, regNo: nextRegNo('b1'), branch: 'b1', name: 'Kasun Perera (demo)', nic: '200012301234', dob: '2000-05-02', sex: 'Male',
    mobile: '0770000000', address: 'Temple Road, Horewela', lang: 'si', course: 'bike+van', tr: true, need: 22, price: 24000, discount: 0, reg: '2026-10-05',
    docs: { nic: true, birth: true, med: true },
    m: { date: null, time: '', place: '', tries: [{ date: '2026-10-07', ok: true }], passed: '2026-10-07' },
    w: { date: null, time: '', place: '', tries: [{ date: '2026-10-14', ok: false }, { date: '2026-10-21', ok: true }], passed: '2026-10-21' },
    p: { date: '2027-01-22', time: '08:30 AM', place: VENUE, tries: [], passed: null },
    permit: { no: 'LP741265', date: '2026-10-22' }, lessons: 14, licence: null, due: '2027-01-10',
    book: { medNo: '7419125', profNo: '067129', dmtNo: '16323442', licNone: true },
  };
  db.students.push(s);
  const by = 'Horewela front desk', pay = (date, amt, method) => { const no = 'R' + db.nextR++; db.payments.push({ no, sid: s.id, branch: 'b1', date, amt, method, by, off: null }); return no; };
  const sent = (type, date, x, keys) => db.sms.push({ id: db.nextM++, sid: s.id, branch: 'b1', type, date, keys, status: 'delivered', text: smsText(type, s, x) });
  sent('welcome', s.reg);
  sent('paid', s.reg, { amt: 10000, no: pay(s.reg, 10000, 'Cash'), bal: 14000 });
  sent('exam', s.reg, { list: [{ k: 'm', date: '2026-10-07', time: '08:30 AM', place: VENUE }, { k: 'w', date: '2026-10-14', time: '08:30 AM', place: VENUE }] }, ['m:2026-10-07', 'w:2026-10-14']);
  sent('exam', '2026-10-16', { list: [{ k: 'w', date: '2026-10-21', time: '09:30 AM', place: VENUE }] }, ['w:2026-10-21']);
  sent('paid', '2026-11-05', { amt: 8000, no: pay('2026-11-05', 8000, 'Bank transfer'), bal: 6000 });
  sent('practice', '2026-11-08', {}, ['practice:2026-10-21']);
  sent('month', '2026-12-22', {}, ['month:2026-10-21']);
  setDue(s); syncSms(s); // the payment reminder and the "practical exam tomorrow" SMS are still to come
  db.log.unshift({ at: '2026-10-05 09:15', who: by, branch: 'b1', what: `Registered ${s.name} (no. ${s.regNo})` });
  db.demo = true;
}
