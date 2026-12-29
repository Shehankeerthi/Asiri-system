/* Asiri Driving School demo: income and expense charts, expenses, monthly reports. Admin only. */
'use strict';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = k => `${MONTHS[+k.slice(5) - 1]} ${k.slice(0, 4)}`;
const total = (list, prefix = '') => list.filter(x => x.date.startsWith(prefix)).reduce((a, x) => a + x.amt, 0);
const income = () => payments().filter(p => !p.off);
const expenses = () => db.expenses.filter(inScope);
const lastMonths = n => Array.from({ length: n }, (_, i) => addMonths(TODAY.slice(0, 8) + '01', i - n + 1).slice(0, 7));
const kilo = v => v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v);

/* ---------- charts ---------- */
function scale(max) {
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].map(x => x * 1000).find(x => Math.max(max, 1) / x <= 4) || 2e6;
  return { step, hi: Math.max(1, Math.ceil(max / step)) * step };
}
/* bars: [{ label, full, v, month? }]. A bar with a month is a button that opens its days. */
function bars(list, { step, hi }, kind, name, open) {
  const pc = v => v / hi * 100, peak = list.reduce((a, b) => b.v > a.v ? b : a, list[0]), last = list.length - 1, days = list.length > 12;
  return `<div class="chart ${kind} ${days ? 'days' : ''}" role="group" aria-label="${name}">${Array.from({ length: hi / step }, (_, i) => (i + 1) * step).map(v => `<div class="gl" style="bottom:${pc(v)}%"><span>${v / 1000}k</span></div>`).join('')}${list.map((b, i) => `<button type="button" class="col ${i < list.length * .2 ? 'tl' : i > last - list.length * .2 ? 'tr' : ''} ${open && b.month === open ? 'on' : ''}" ${b.month ? `data-act="days" data-k="${kind}" data-m="${b.month}" aria-expanded="${b.month === open}"` : ''} aria-label="${b.full}: ${rs(b.v)}${b.month ? '. Show each day' : ''}"><i style="height:${pc(b.v)}%"></i>${b.v && (b === peak || (!days && i === last)) ? `<span class="v" style="bottom:${pc(b.v)}%">${kilo(b.v)}</span>` : ''}<span class="tip" style="bottom:${Math.min(pc(b.v), 82)}%">${b.full}: ${rs(b.v)}</span><span class="m">${b.label}</span></button>`).join('')}</div>`;
}
const asTable = list => `<details><summary>Show as a table</summary><table><tbody>${list.filter(b => b.v).map(b => `<tr><td>${b.full}</td><td class="num">${rs(b.v)}</td></tr>`).join('') || '<tr><td>Nothing recorded</td></tr>'}</tbody></table></details>`;

function moneyCharts() {
  const now = TODAY.slice(0, 7), by = list => lastMonths(6).map(k => ({ label: MON[+k.slice(5) - 1] + (k === now ? ' so far' : ''), full: monthName(k) + (k === now ? ' so far' : ''), v: total(list, k), month: k }));
  const inc = by(income()), exp = by(expenses()), sc = scale(Math.max(...inc.map(b => b.v), ...exp.map(b => b.v))); // one scale, so the two charts can be compared
  const monthly = (kind, title, list, open) => `<section class="panel"><div class="hd"><h2>${title}</h2><span class="soft">Click a month to see each day</span></div>${bars(list, sc, kind, title, open)}${asTable(list)}</section>`;
  const daily = (kind, word, src, k) => {
    if (!k) return '';
    const n = new Date(+k.slice(0, 4), +k.slice(5), 0).getDate(), list = Array.from({ length: n }, (_, i) => ({ label: i === 0 || (i + 1) % 5 === 0 ? String(i + 1) : '', full: `${i + 1} ${MON[+k.slice(5) - 1]}`, v: total(src, `${k}-${pad(i + 1)}`) }));
    return `<section class="panel" id="days-${kind}"><div class="hd"><h2>${word} each day, ${monthName(k)}</h2>${btn('Close', 'days', `data-k="${kind}" data-m=""`, 'link')}</div>${bars(list, scale(Math.max(...list.map(b => b.v))), kind, `${word} each day in ${monthName(k)}`)}<p style="margin-bottom:8px"><b>${rs(total(src, k))}</b> in total${k === now ? ' so far' : ''}</p>${asTable(list)}</section>`;
  };
  return monthly('inc', 'Income by month', inc, ui.dayInc) + daily('inc', 'Income', income(), ui.dayInc) + monthly('exp', 'Expenses by month', exp, ui.dayExp) + daily('exp', 'Expenses', expenses(), ui.dayExp);
}
ACTS.days = d => {
  const key = d.k === 'inc' ? 'dayInc' : 'dayExp', was = ui[key]; ui[key] = d.m === was ? '' : d.m; refresh();
  if (ui[key]) { $(`#days-${d.k}`).scrollIntoView({ block: 'nearest' }); $(`.chart.${d.k} [data-m="${d.m}"]`).focus({ preventScroll: true }); } else $(`.chart.${d.k} [data-m="${was}"]`)?.focus({ preventScroll: true });
};

/* ---------- expenses ---------- */
const monthPick = (id, sel) => `<label class="field"><span>Month</span><select id="${id}">${opts(lastMonths(6).reverse().map(k => [k, monthName(k)]), sel)}</select></label>`;
const byType = (list, key) => Object.entries(list.reduce((a, x) => (a[x[key]] = (a[x[key]] || 0) + x.amt, a), {})).sort((a, b) => b[1] - a[1]);
const sumTable = (head, rows, sum) => `<table><thead><tr><th>${head}</th><th class="num">Amount</th></tr></thead><tbody>${rows.map(([t, v]) => `<tr><td>${esc(t)}</td><td class="num">${rs(v)}</td></tr>`).join('') || '<tr><td colspan="2">Nothing recorded</td></tr>'}</tbody><tfoot><tr><td>Total</td><td class="num">${rs(sum)}</td></tr></tfoot></table>`;

PAGES.expenses = () => {
  const k = ui.expMonth, list = expenses().filter(x => x.date.startsWith(k)).sort((a, b) => a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1);
  return top_('Expenses', `${rs(total(expenses(), TODAY))} added for today, ${rs(total(expenses(), TODAY.slice(0, 7)))} this month`, btn('Monthly report', 'go', 'data-p="reports"')) +
    `<div class="stack"><section class="panel"><div class="hd"><h2>Add an expense</h2></div><form data-form="expense" novalidate>
      <fieldset class="pick"><legend>What was it for?</legend><div class="ticks types">${EXPENSES.map(t => `<label><input type="radio" name="type" value="${t}"><span>${t}</span></label>`).join('')}</div></fieldset>
      <div class="exp-grid"><label class="field"><span>Amount (Rs.)</span><input name="amt" type="number" min="1" inputmode="numeric"></label>
      <label class="field"><span>Date</span><input name="date" type="date" max="${TODAY}" value="${ui.expDate}"></label>
      <label class="field"><span>Branch</span><select name="branch">${opts(BRANCHES.map(b => [b.id, b.name]), scope === 'all' ? 'b1' : scope)}</select></label>
      <label class="field"><span>Note (optional)</span><input name="note" autocomplete="off" maxlength="80"></label>
      <button class="btn main">Add expense</button></div><p class="err" role="alert" hidden></p></form></section>
    <div class="grid two"><section class="panel"><div class="filters" style="grid-template-columns:auto 1fr">${monthPick('expm', k)}</div>${list.length ? `<div class="scroll"><table><thead><tr><th>Date</th><th>Expense</th><th class="hide-s">Branch</th><th class="num">Amount</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${list.map(x => `<tr><td style="white-space:nowrap">${fmtShort(x.date)}</td><td>${x.type}${x.note ? `<small>${esc(x.note)}</small>` : ''}</td><td class="hide-s">${branchName(x.branch)}</td><td class="num">${rs(x.amt)}</td><td class="num">${btn('Remove', 'expoff', `data-id="${x.id}" aria-label="Remove ${x.type}, ${rs(x.amt)}"`, 'btn sm')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No expenses in this month.</p>'}</section>
    <section class="panel"><div class="hd"><h2>${monthName(k)} by type</h2></div>${sumTable('Type', byType(list, 'type'), total(list))}</section></div></div>`;
};
FORMS.expense = (f, v) => {
  const amt = Math.round(+v.amt);
  if (!v.type) { fail(f, 'Choose what the expense was for.'); return $('[name=type]', f).focus(); }
  if (!(amt > 0)) return fail(f, 'Enter the amount.', 'amt');
  if (!v.date || v.date > TODAY) return fail(f, 'Enter a date up to today.', 'date');
  if (v.type === 'Other' && !v.note.trim()) return fail(f, 'Write a short note to say what it was.', 'note');
  db.expenses.push({ id: db.nextE++, date: v.date, branch: v.branch, type: v.type, amt, note: v.note.trim() });
  log(`Added expense: ${v.type}, ${rs(amt)} for ${fmt(v.date)}`, v.branch);
  ui.expDate = v.date; if (lastMonths(6).includes(v.date.slice(0, 7))) ui.expMonth = v.date.slice(0, 7);
  refresh(); $('[name=type]').focus(); toast(`${v.type}, ${rs(amt)} added.`);
};
ACTS.expoff = d => { const x = db.expenses.find(x => x.id === +d.id); dialog(`<div class="body"><h2 id="dlg-t">Remove this expense?</h2><p>${x.type}, ${rs(x.amt)}, ${fmt(x.date)}. The activity record keeps a note that it was removed.</p><div class="acts">${btn('Go back', 'close')}${btn('Remove expense', 'expgone', `data-id="${x.id}"`, 'btn main')}</div></div>`); };
ACTS.expgone = d => { const x = db.expenses.find(x => x.id === +d.id); db.expenses = db.expenses.filter(y => y !== x); log(`Removed expense: ${x.type}, ${rs(x.amt)} for ${fmt(x.date)}`, x.branch); closeDlg(); refresh(); toast('Expense removed.'); };

/* ---------- monthly report ---------- */
function reportData(k) {
  const inc = income().filter(x => x.date.startsWith(k)), exp = expenses().filter(x => x.date.startsWith(k)), days = [...new Set([...inc, ...exp].map(x => x.date))].sort();
  return { inc, exp, i: total(inc), e: total(exp), days: days.map(d => [d, total(inc, d), total(exp, d)]), br: BRANCHES.filter(b => scope === 'all' || b.id === scope).map(b => [b.name, total(inc.filter(x => x.branch === b.id)), total(exp.filter(x => x.branch === b.id))]) };
}
const profitWord = v => v < 0 ? 'Loss' : 'Profit';
PAGES.reports = () => {
  const k = ui.repMonth, r = reportData(k), p = r.i - r.e, cols = a => `<td class="num">${rs(a[1])}</td><td class="num">${rs(a[2])}</td><td class="num">${rs(a[1] - a[2])}</td>`;
  const head = f => `<thead><tr><th>${f}</th><th class="num">Income</th><th class="num">Expenses</th><th class="num">Difference</th></tr></thead>`, foot = `<tfoot><tr><td>Total</td>${cols(['', r.i, r.e])}</tr></tfoot>`;
  return `<div class="no-print">${top_('Monthly reports', 'Income and expenses for one month', btn('Download (CSV)', 'repcsv') + btn('Print or save as PDF', 'repprint', '', 'btn main'))}<div class="filters" style="grid-template-columns:auto 1fr;margin-bottom:20px">${monthPick('repm', k)}</div></div>
    <article class="panel report"><header><img src="${IMG.logo}" alt="Asiri Driving School"><div><h2>Income and expenses, ${monthName(k)}</h2><p>${esc(branchName(scope === 'all' ? null : scope))}${k === TODAY.slice(0, 7) ? `, up to ${fmt(TODAY)}` : ''}</p></div></header>
    <dl class="money"><div><dt>Income</dt><dd>${rs(r.i)}</dd></div><div><dt>Expenses</dt><dd>${rs(r.e)}</dd></div><div><dt>${profitWord(p)}</dt><dd>${rs(Math.abs(p))}</dd></div></dl>
    <div class="grid rep-two"><section><h3>Expenses by type</h3>${sumTable('Type', byType(r.exp, 'type'), r.e)}</section><section><h3>Income by payment method</h3>${sumTable('Method', byType(r.inc, 'method'), r.i)}</section></div>
    ${r.br.length > 1 ? `<section><h3>By branch</h3><div class="scroll"><table>${head('Branch')}<tbody>${r.br.map(a => `<tr><td>${a[0]}</td>${cols(a)}</tr>`).join('')}</tbody>${foot}</table></div></section>` : ''}
    <section><h3>Day by day</h3><div class="scroll"><table>${head('Date')}<tbody>${r.days.map(a => `<tr><td style="white-space:nowrap">${fmtShort(a[0])}</td>${cols(a)}</tr>`).join('') || '<tr><td colspan="4">Nothing recorded in this month</td></tr>'}</tbody>${foot}</table></div></section>
    <p class="soft" style="font-size:14px">Cancelled payments are not counted.</p></article>`;
};
ACTS.repprint = () => { document.body.classList.add('pr'); window.print(); };
window.addEventListener('afterprint', () => document.body.classList.remove('pr'));
ACTS.repcsv = () => { const k = ui.repMonth, r = reportData(k); saveCsv(`asiri-report-${k}.csv`, [['Income and expenses', monthName(k), branchName(scope === 'all' ? null : scope)], [], ['Income', r.i], ['Expenses', r.e], [profitWord(r.i - r.e), Math.abs(r.i - r.e)], [], ['Expenses by type'], ...byType(r.exp, 'type'), [], ['Date', 'Income', 'Expenses', 'Difference'], ...r.days.map(a => [...a, a[1] - a[2]])]); };

/* start */
db = load(); if (!db.demo) { addDemo(); save(); } loginView();
