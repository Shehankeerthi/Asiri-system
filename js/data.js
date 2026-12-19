/* Asiri Driving School demo: settings and rules.
   Change branches, prices, logins and the phone number here. The site starts with no students. */
'use strict';

const SCHOOL = 'Asiri Driving School';

/* The number students call to book practice days. It is inside the SMS texts. */
const CONTACT = '0702191641';
/* Online practice for the written exam. It is at the end of the welcome SMS. */
const PRACTICE_SITE = 'https://shehankeerthi.github.io/Asiri-exam-practice-/';

const BRANCHES = [
  { id: 'b1', name: 'Horewela (main branch)' },
  { id: 'b2', name: 'Walasmulla' },
  { id: 'b3', name: 'Katuwana' },
];

/* Courses: the tick boxes on the form, and one price row for each combination.
   no = without training, yes = with training (Rs.). null = price not decided yet.
   lessons = number of lessons when training is included. */
const VEHICLES = [['bike', 'Bike'], ['tw', 'Three-wheel'], ['van', 'Van']];
const PRICES = {
  'bike': { no: 10000, yes: 15000, lessons: 8 },
  'tw': { no: 15000, yes: 18000, lessons: 10 },
  'van': { no: 18000, yes: 22500, lessons: 15 },
  'bike+tw': { no: 20000, yes: 22000, lessons: 18 },
  'bike+van': { no: 24000, yes: 24000, lessons: 22 },
  'tw+van': { no: 24000, yes: 24000, lessons: 24 },
  'bike+tw+van': { no: 26000, yes: 26000, lessons: 30 },
};
const courseKey = veh => VEHICLES.map(v => v[0]).filter(v => veh.includes(v)).join('+');
function vehNames(key) { const n = VEHICLES.filter(v => key.split('+').includes(v[0])).map((v, i) => i ? v[1].toLowerCase() : v[1]); return n.length > 2 ? `${n[0]}, ${n[1]} and ${n[2]}` : n.join(' and '); }

/* The choices the admin gets when adding an expense */
const EXPENSES = ['Fuel', 'Rent', 'Salary', 'Vehicle repair', 'Electricity and water', 'Phone and internet', 'Stationery', 'Other'];

/* Where the medical and the exams are held. Staff can change it for one student. */
const VENUE = 'Hambantota';

/* Medical, written exam and practical exam are booked and marked separately */
const CHECKS = {
  m: { name: 'Medical', low: 'medical', type: 'medical', place: VENUE },
  w: { name: 'Written exam', low: 'written exam', type: 'written', place: VENUE },
  p: { name: 'Practical exam', low: 'practical exam', type: 'practical', place: VENUE },
};

/* Demo logins only. A real system must check passwords on a server, never in the browser. */
const STAFF = [
  { id: 's0', name: 'Head office', user: 'admin', pass: 'demo123', role: 'admin', branch: null, active: true },
  { id: 's1', name: 'Horewela front desk', user: 'worker1', pass: 'demo123', role: 'worker', branch: 'b1', active: true },
  { id: 's2', name: 'Walasmulla front desk', user: 'worker2', pass: 'demo123', role: 'worker', branch: 'b2', active: true },
  { id: 's3', name: 'Katuwana front desk', user: 'worker3', pass: 'demo123', role: 'worker', branch: 'b3', active: true },
];

const STEPS = ['Registered', 'Medical', 'Written exam', "Learner's permit", 'Lessons', 'Practical exam', 'Licence'];
const DOCS = { nic: 'NIC copy', birth: 'Birth certificate', med: 'Medical certificate', photo: 'Photos' };
const LANGS = { si: 'Sinhala', ta: 'Tamil', en: 'English' };

/* ---------- dates ---------- */
const pad = (n, l = 2) => String(n).padStart(l, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const TODAY = iso(new Date());
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
const addMonths = (s, n) => {
  const d = toDate(s), day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
};
const daysTo = s => Math.round((toDate(s) - toDate(TODAY)) / 864e5);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmt = s => { if (!s) return ''; const d = toDate(s); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const fmtShort = s => { const d = toDate(s); return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`; };
const ageOn = (dob, on) => { const a = toDate(dob), b = toDate(on); return b.getFullYear() - a.getFullYear() - (b.getMonth() < a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() < a.getDate()) ? 1 : 0); };
const whenWords = s => { const n = daysTo(s); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 0 ? `In ${n} days` : `${-n} days ago`; };

/* ---------- Sri Lankan NIC: birth date and sex are inside the number ---------- */
function readNIC(v) {
  v = v.trim().toUpperCase();
  let y, n;
  if (/^\d{12}$/.test(v)) { y = +v.slice(0, 4); n = +v.slice(4, 7); }
  else if (/^\d{9}[VX]$/.test(v)) { y = 1900 + +v.slice(0, 2); n = +v.slice(2, 5); }
  else return null;
  const female = n > 500; if (female) n -= 500;
  if (n < 1 || n > 366 || y < 1920 || y > new Date().getFullYear()) return null;
  const d = new Date(2000, 0, n); // NIC day numbers always count 29 February
  const out = new Date(y, d.getMonth(), d.getDate());
  return out.getMonth() === d.getMonth() ? { dob: iso(out), sex: female ? 'Female' : 'Male' } : null;
}
/* 077 123 4567, 0771234567 and +94 77 123 4567 all become 0771234567 */
const phoneKey = v => { let d = v.replace(/\D/g, ''); if (d.startsWith('0094')) d = d.slice(4); else if (d.startsWith('94') && d.length > 9) d = d.slice(2); else return d; return '0' + d.replace(/^0/, ''); };
const fmtPhone = v => v.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');

/* ---------- SMS: when each message goes out ----------
   Change the numbers here to change the plan. */
const SMS_PLAN = {
  examBefore: 5,       // days before the medical and written exam
  practiceAfter: 20,   // practice starts this many days after the written exam (2 weeks + 4 days, then 2 days)
  practiceNotice: 2,   // the practice SMS goes out this many days before practice starts
  monthAfter: 2,       // months after the written exam: "one month to your practical exam"
  practicalBefore: 1,  // days before the practical exam
};
const MSG_NAMES = { welcome: 'Welcome', exam: 'Medical and written exam', under18: 'Under 18: practice date', practice: 'Practice starts in 2 days', month: 'One month to practical exam', practical: 'Practical exam tomorrow', paid: 'Payment received', due: 'Payment due' };

/* under 18: the written exam is allowed, the practical exam is not. Practice starts 1.5 months before the 18th birthday. */
const turns18 = s => addMonths(s.dob, 216);
const under18Start = s => addDays(addMonths(turns18(s), -1), -15);
const isYoung = s => !!s.w.passed && under18Start(s) > addDays(s.w.passed, SMS_PLAN.practiceAfter);
const practiceStart = s => isYoung(s) ? under18Start(s) : addDays(s.w.passed, SMS_PLAN.practiceAfter);
/* earliest practical exam: 3 months on the permit (or from the written exam until the permit is added), and 18 years old */
const practicalFrom = s => { const a = addMonths(s.permit ? s.permit.date : s.w.passed, 3), b = turns18(s); return a > b ? a : b; };

/* every automatic exam message for one student. sent = keys already sent. */
function planSms(s, sent = new Set()) {
  const out = [], items = ['m', 'w'].map(k => ({ k, date: s[k].date, time: s[k].time || '08:30 AM', place: s[k].place || CHECKS[k].place })).filter(i => i.date && !sent.has(`${i.k}:${i.date}`)).sort((a, b) => a.date < b.date ? -1 : 1);
  const gap = items.length === 2 ? Math.round((toDate(items[1].date) - toDate(items[0].date)) / 864e5) : 0;
  // one message for both when they are close together, otherwise one each
  for (const g of gap > SMS_PLAN.examBefore ? [[items[0]], [items[1]]] : items.length ? [items] : []) out.push({ type: 'exam', keys: g.map(i => `${i.k}:${i.date}`), date: addDays(g[0].date, -SMS_PLAN.examBefore), x: { list: g } });
  if (s.m.passed && s.w.passed && !s.p.passed) {
    const w = s.w.passed, both = s.m.passed > w ? s.m.passed : w, b18 = turns18(s);
    if (isYoung(s)) out.push({ type: 'under18', keys: ['under18:' + w], date: both, x: { start: practiceStart(s), b18 } });
    if (s.tr) out.push({ type: 'practice', keys: ['practice:' + w], date: addDays(practiceStart(s), -SMS_PLAN.practiceNotice), x: {} });
    out.push({ type: 'month', keys: ['month:' + w], date: s.p.date ? addMonths(s.p.date, -1) : b18 > addMonths(w, 3) ? addMonths(b18, -1) : addMonths(w, SMS_PLAN.monthAfter), x: {} });
  }
  const pd = s.p.date;
  if (pd) out.push({ type: 'practical', keys: [`p:${pd}`], date: addDays(pd, -SMS_PLAN.practicalBefore), x: { date: pd, time: s.p.time || '08:30 AM', place: s.p.place || CHECKS.p.place } });
  return out;
}

/* ---------- SMS wording ---------- */
function smsText(type, s, x = {}) {
  const n = s.name.split(' ')[0], money = v => isNaN(v) ? v : Number(v).toLocaleString('en-US');
  const list = (names, f) => (x.list || []).map(i => `${names[i.k]}: ${f(i.date)}, ${i.time}, ${i.place}.`).join(' ');
  return {
    en: {
      welcome: () => `Welcome to ${SCHOOL}, ${s.name}! Your register number is ${s.id}. For help call ${CONTACT}. Visit this site to practise for the written exam online in Sinhala: ${PRACTICE_SITE}`,
      exam: () => `${n}, ${list({ m: 'Medical', w: 'Written exam' }, fmt)} Bring your ORIGINAL birth certificate, your NIC and money for the exam fees. ASIRI`,
      practice: () => `${n}, you passed your medical and written exam. Your driving practice starts in 2 days. To book a day call ${CONTACT}. ASIRI`,
      under18: () => `Congratulations ${n}, you passed your written exam! You can do the practical exam after you turn 18 on ${fmt(x.b18)}. Your practice starts on ${fmt(x.start)}. ASIRI`,
      month: () => `${n}, only one month to your practical exam. Come for your practice. To reserve your days call ${CONTACT}. ASIRI`,
      practical: () => `${n}, your practical exam is tomorrow, ${fmt(x.date)}, ${x.time}, ${x.place}. Bring your learner's permit, your NIC and money for the exam fee. ASIRI`,
      paid: () => `We received Rs. ${money(x.amt)}. Receipt ${x.no}. Balance: Rs. ${money(x.bal)}. Thank you. ASIRI`,
      due: () => `${n}, Rs. ${money(x.amt)} is due on ${fmt(x.date)}. Call ${CONTACT} if you need help. ASIRI`,
    },
    si: {
      welcome: () => `${s.name}, ASIRI රියදුරු පාසලට සාදරයෙන් පිළිගනිමු! ඔබේ ලියාපදිංචි අංකය ${s.id}. විමසීම්: ${CONTACT}. ලිඛිත විභාගය සඳහා සිංහලෙන් අන්තර්ජාලය ඔස්සේ පුහුණු වීමට මෙම වෙබ් අඩවියට පිවිසෙන්න: ${PRACTICE_SITE}`,
      exam: () => `${n}, ${list({ m: 'වෛද්‍ය පරීක්ෂණය', w: 'ලිඛිත විභාගය' }, d => d)} උප්පැන්න සහතිකයේ මුල් පිටපත, හැඳුනුම්පත සහ විභාග ගාස්තු සඳහා මුදල් රැගෙන එන්න. ASIRI`,
      practice: () => `${n}, ඔබ වෛද්‍ය පරීක්ෂණය සහ ලිඛිත විභාගය සමත්. ඔබේ රියදුරු පුහුණුව තව දින 2කින් ආරම්භ වේ. දිනයක් වෙන් කර ගැනීමට ${CONTACT} අමතන්න. ASIRI`,
      under18: () => `සුබ පැතුම් ${n}! ඔබ ලිඛිත විභාගය සමත්. ප්‍රායෝගික විභාගයට පෙනී සිටිය හැක්කේ ${x.b18} දින වයස 18 සම්පූර්ණ වූ පසුවයි. ඔබේ පුහුණුව ${x.start} දින ආරම්භ වේ. ASIRI`,
      month: () => `${n}, ඔබේ ප්‍රායෝගික විභාගයට තව මාසයයි. පුහුණුවීම් සඳහා පැමිණෙන්න. දින වෙන් කර ගැනීමට ${CONTACT} අමතන්න. ASIRI`,
      practical: () => `${n}, ඔබේ ප්‍රායෝගික විභාගය හෙට: ${x.date}, ${x.time}, ${x.place}. පුහුණු බලපත්‍රය, හැඳුනුම්පත සහ විභාග ගාස්තු සඳහා මුදල් රැගෙන එන්න. ASIRI`,
      paid: () => `රු. ${money(x.amt)} ලැබුණි. රිසිට් අංකය ${x.no}. ඉතිරි මුදල රු. ${money(x.bal)}. ස්තූතියි. ASIRI`,
      due: () => `${n}, රු. ${money(x.amt)} ගෙවිය යුතු දිනය ${x.date}. විමසීම්: ${CONTACT}. ASIRI`,
    },
    ta: {
      welcome: () => `${s.name}, ASIRI ஓட்டுநர் பயிற்சி பள்ளிக்கு வரவேற்கிறோம்! உங்கள் பதிவு எண் ${s.id}. தொடர்புக்கு: ${CONTACT}. எழுத்துத் தேர்வுக்கு இணையத்தில் சிங்கள மொழியில் பயிற்சி பெற இந்தத் தளத்தைப் பார்வையிடவும்: ${PRACTICE_SITE}`,
      exam: () => `${n}, ${list({ m: 'மருத்துவப் பரிசோதனை', w: 'எழுத்துத் தேர்வு' }, d => d)} பிறப்புச் சான்றிதழின் மூலப் பிரதி, அடையாள அட்டை மற்றும் தேர்வுக் கட்டணத்திற்கான பணத்தைக் கொண்டு வாருங்கள். ASIRI`,
      practice: () => `${n}, நீங்கள் மருத்துவப் பரிசோதனையிலும் எழுத்துத் தேர்விலும் சித்தியடைந்துள்ளீர்கள். உங்கள் ஓட்டுநர் பயிற்சி இன்னும் 2 நாட்களில் ஆரம்பமாகும். ஒரு தினத்தை ஒதுக்க ${CONTACT} ஐ அழைக்கவும். ASIRI`,
      under18: () => `வாழ்த்துகள் ${n}! நீங்கள் எழுத்துத் தேர்வில் சித்தியடைந்துள்ளீர்கள். ${x.b18} அன்று 18 வயது பூர்த்தியான பின்னரே செய்முறைத் தேர்வில் பங்கேற்கலாம். உங்கள் பயிற்சி ${x.start} அன்று ஆரம்பமாகும். ASIRI`,
      month: () => `${n}, உங்கள் செய்முறைத் தேர்வுக்கு இன்னும் ஒரு மாதமே உள்ளது. பயிற்சிக்கு வாருங்கள். தினங்களை ஒதுக்க ${CONTACT} ஐ அழைக்கவும். ASIRI`,
      practical: () => `${n}, உங்கள் செய்முறைத் தேர்வு நாளை: ${x.date}, ${x.time}, ${x.place}. பயிற்சி அனுமதிப்பத்திரம், அடையாள அட்டை மற்றும் தேர்வுக் கட்டணத்திற்கான பணத்தைக் கொண்டு வாருங்கள். ASIRI`,
      paid: () => `ரூ. ${money(x.amt)} பெறப்பட்டது. ரசீது எண் ${x.no}. மீதி ரூ. ${money(x.bal)}. நன்றி. ASIRI`,
      due: () => `${n}, ரூ. ${money(x.amt)} செலுத்த வேண்டிய நாள் ${x.date}. தொடர்புக்கு: ${CONTACT}. ASIRI`,
    },
  }[s.lang][type]();
}

/* ---------- a new, empty system ---------- */
function emptyDb() {
  return { students: [], payments: [], expenses: [], sms: [], log: [], staff: STAFF.map(s => ({ ...s })), prices: JSON.parse(JSON.stringify(PRICES)), nextS: 1001, nextR: 5001, nextM: 1, nextE: 1, closing: {} };
}
