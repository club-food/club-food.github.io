'use strict';
/* ===== Асос ===== */
const KEY = 'klabfood_oddiy_v1';
const VER = '1.0.0';
const MON = ['январ','феврал','март','апрел','май','июн','июл','август','сентябр','октябр','ноябр','декабр'];
const MONC = MON.map(m => m[0].toUpperCase() + m.slice(1));
const WD = ['Якшанба','Душанба','Сешанба','Чоршанба','Пайшанба','Жума','Шанба'];
const WDS = ['Як','Ду','Се','Чо','Па','Жу','Ша'];
const EXPS = ['Свет','Бензин','Газ','Ижара','Пакет','Муз','Овқат','Телефон','Ташиш'];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');

function num(v) {
  if (v == null || v === '') return 0;
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  const s = String(v).replace(/[\s  ]/g, '').replace(/[−–]/g, '-').replace(',', '.');
  const n = parseFloat(s);
  return isFinite(n) ? n : 0;
}
const grp = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function fmt(n) { n = Math.round(n || 0); return (n < 0 ? '−' : '') + grp(String(Math.abs(n))); }
const som = n => fmt(n) + ' сўм';
function kgv(n) { n = Math.round((n || 0) * 100) / 100; const [a, b] = String(Math.abs(n)).split('.'); return (n < 0 ? '−' : '') + grp(a) + (b ? ',' + b : ''); }
const kgf = n => kgv(n) + ' кг';
function big(n) { const a = Math.abs(n); if (a >= 1e6) return (n < 0 ? '−' : '') + String(Math.round(a / 1e5) / 10).replace('.', ',') + ' млн сўм'; return som(n); }

const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => iso(new Date());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDays = (a, b) => Math.round((parseD(a) - parseD(b)) / 864e5);
const dlong = s => { const d = parseD(s); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };
const dshort = s => { const d = parseD(s); return d.getDate() + ' ' + MON[d.getMonth()]; };
const ddm = s => s.slice(8, 10) + '.' + s.slice(5, 7);
const monLabel = m => MONC[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
const nextMon = m => { const d = parseD(m + '-01'); d.setMonth(d.getMonth() + 1); return iso(d).slice(0, 7); };
const prevMon = m => { const d = parseD(m + '-01'); d.setMonth(d.getMonth() - 1); return iso(d).slice(0, 7); };
const hhmm = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };

/* ===== Маълумот ===== */
function blank() {
  return { v: 1, firm: 'Клаб Фуд', supplier: 'Қассоб', rawPrice: 84000, yieldPct: 70, startStock: 0, startSupDebt: 0,
    clients: [], days: {}, debts: [], sup: [], lastBackup: 0, savedAt: 0, installHidden: false };
}
function load() {
  try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.v) return Object.assign(blank(), x); } catch (e) { /* бузилган */ }
  return blank();
}
let S = load();
let saveT = null;
function cleanDays() {
  for (const d of Object.keys(S.days)) {
    const day = S.days[d];
    for (const c of Object.keys(day.sales || {})) if (!num(day.sales[c].kg)) delete day.sales[c];
    day.exp = (day.exp || []).filter(x => (x.n && x.n.trim()) || num(x.a));
    if (!Object.keys(day.sales).length && !day.exp.length && !(day.note || '').trim()) delete S.days[d];
  }
  S.sup = S.sup.filter(e => num(e.kg) || num(e.paid));
}
function saveNow() {
  clearTimeout(saveT); saveT = null;
  cleanDays();
  S.savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Сақлаб бўлмади: телефон хотираси тўлган'); return; }
  showSaved();
}
function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 300); }
function showSaved() { const el = $('#saved'); if (el) el.textContent = S.savedAt ? 'Сақланди ' + hhmm(S.savedAt) : ''; }
addEventListener('pagehide', () => { if (saveT) saveNow(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) saveNow(); });

const client = id => S.clients.find(c => c.id === id);
const cname = id => (client(id) || { name: 'Ўчирилган мижоз' }).name;
function ensureDay(d) { return S.days[d] || (S.days[d] = { sales: {}, exp: [], note: '' }); }
const dayBuy = d => S.sup.find(e => e.d === d && e.src === 'day');
function ensureBuy(d) { let b = dayBuy(d); if (!b) { b = { id: uid(), d, kg: 0, price: S.rawPrice, paid: 0, src: 'day', note: '' }; S.sup.push(b); } return b; }
function hasRecords(cid) {
  if (S.debts.some(e => e.cid === cid)) return true;
  return Object.values(S.days).some(day => day.sales && day.sales[cid] && num(day.sales[cid].kg));
}
function addClient(name, price) {
  const c = { id: uid(), name: name.trim(), price: num(price), oldDebt: 0, active: true };
  S.clients.push(c); return c;
}

/* ===== Ҳисоб ===== */
function compute() {
  const y = (num(S.yieldPct) || 70) / 100;
  const set = new Set(Object.keys(S.days));
  S.sup.forEach(e => set.add(e.d)); S.debts.forEach(e => set.add(e.d));
  const sorted = [...set].filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort();
  let stock = num(S.startStock), val = stock * num(S.rawPrice), lastP = num(S.rawPrice), sup = num(S.startSupDebt);
  const cd = {}; S.clients.forEach(c => { cd[c.id] = num(c.oldDebt); });
  const cdSum = () => Object.values(cd).reduce((a, b) => a + b, 0);
  const init = { stock, val, sup, cd: cdSum() };
  const per = {};
  const supBy = {}, debBy = {};
  S.sup.forEach(e => (supBy[e.d] = supBy[e.d] || []).push(e));
  S.debts.forEach(e => (debBy[e.d] = debBy[e.d] || []).push(e));
  for (const d of sorted) {
    const r = { d, cash: 0, cashKg: 0, debtS: 0, debtKg: 0, pay: 0, buyKg: 0, buyVal: 0, paid: 0, exp: 0, cogs: 0, cashCogs: 0, sales: [] };
    (supBy[d] || []).forEach(e => { const k = num(e.kg); r.buyKg += k; r.buyVal += k * num(e.price); r.paid += num(e.paid); });
    stock += r.buyKg; val += r.buyVal; if (r.buyKg > 0) lastP = r.buyVal / r.buyKg;
    sup += r.buyVal - r.paid;
    const day = S.days[d];
    if (day) {
      for (const cid in day.sales) {
        const s = day.sales[cid], kg = num(s.kg);
        if (kg > 0) { const a = kg * num(s.price); r.cash += a; r.cashKg += kg; r.sales.push({ cid, kg, price: num(s.price), amt: a, t: 'n' }); }
      }
      (day.exp || []).forEach(x => { r.exp += num(x.a); });
    }
    (debBy[d] || []).forEach(e => {
      if (e.k === 'm') { r.debtS += num(e.amt); r.debtKg += num(e.kg); r.sales.push({ cid: e.cid, kg: num(e.kg), price: num(e.price), amt: num(e.amt), t: 'q', id: e.id }); cd[e.cid] = (cd[e.cid] || 0) + num(e.amt); }
      else if (e.k === 'p') { r.pay += num(e.amt); cd[e.cid] = (cd[e.cid] || 0) - num(e.amt); }
    });
    const avg = stock > 0 ? val / stock : lastP;
    r.avg = avg; r.kg1 = avg / y;
    const raw = (r.cashKg + r.debtKg) / y;
    r.cogs = raw * avg; r.cashCogs = r.cashKg / y * avg;
    stock -= raw; val -= r.cogs;
    r.sales.forEach(s => { s.cost = s.kg * r.kg1; s.d = d; });
    r.profit = r.cash + r.debtS - r.cogs - r.exp;
    r.cashProfit = r.cash - r.cashCogs - r.exp;
    r.end = { stock, val, sup, cd: cdSum() };
    per[d] = r;
  }
  return { per, sorted, y, init, now: { stock, val, sup, cd: cdSum() }, cd };
}
function snap(C, before) { let s = C.init; for (const d of C.sorted) { if (d >= before) break; s = C.per[d].end; } return s; }
function monthAgg(C, m) {
  const a = { m, cash: 0, cashKg: 0, debtS: 0, debtKg: 0, pay: 0, buyKg: 0, buyVal: 0, paid: 0, exp: 0, cogs: 0, days: [], sales: [], minStock: null };
  const keys = ['cash', 'cashKg', 'debtS', 'debtKg', 'pay', 'buyKg', 'buyVal', 'paid', 'exp', 'cogs'];
  C.sorted.filter(d => d.startsWith(m)).forEach(d => {
    const r = C.per[d]; keys.forEach(k => { a[k] += r[k]; }); a.days.push(r); a.sales.push(...r.sales);
    if (a.minStock == null || r.end.stock < a.minStock.v) a.minStock = { v: r.end.stock, d };
  });
  a.st = snap(C, m + '-01'); a.en = snap(C, nextMon(m) + '-01');
  a.sales$ = a.cash + a.debtS; a.kg = a.cashKg + a.debtKg;
  a.profit = a.sales$ - a.cogs - a.exp;
  a.cashIn = a.cash + a.pay - a.paid - a.exp;
  a.dCD = a.en.cd - a.st.cd; a.dSV = a.en.val - a.st.val; a.dSD = a.en.sup - a.st.sup;
  a.check = a.cashIn + a.dCD + a.dSV - a.dSD - a.profit;
  return a;
}

/* ===== Қарз дафтари (FIFO) ===== */
function ledger(cid) {
  const c = client(cid);
  const es = S.debts.filter(e => e.cid === cid).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  const items = [];
  if (c && num(c.oldDebt) > 0) items.push({ k: 'o', d: '', amt: num(c.oldDebt), due: c.oldDue || '', rem: num(c.oldDebt) });
  es.filter(e => e.k === 'm').forEach(e => items.push({ k: 'm', d: e.d, amt: num(e.amt), due: e.due || '', rem: num(e.amt), e }));
  const pays = es.filter(e => e.k === 'p');
  let left = pays.reduce((s, e) => s + num(e.amt), 0);
  const paidAll = left;
  for (const it of items) { const x = Math.min(it.rem, left); it.rem -= x; left -= x; }
  const total = items.reduce((s, i) => s + i.amt, 0) - paidAll + (c && num(c.oldDebt) < 0 ? num(c.oldDebt) : 0);
  return { c, es, items, open: items.filter(i => i.rem > 0.5), pays, total, lastPay: pays[pays.length - 1] };
}
function dstatus(L) {
  const t = today(); let od = 0, dueToday = false, next = null;
  L.open.forEach(i => {
    if (!i.due) return;
    const dd = diffDays(t, i.due);
    if (dd > 0) od = Math.max(od, dd); else if (dd === 0) dueToday = true; else next = next == null ? -dd : Math.min(next, -dd);
  });
  if (od) return { cls: 'red', txt: 'Муддати ўтган: ' + od + ' кун', rank: 0, od };
  if (dueToday) return { cls: 'amber', txt: 'Бугун тўлаши керак', rank: 1, od: 0 };
  if (next != null) return { cls: '', txt: 'Тўлашига ' + next + ' кун қолди', rank: 2, od: -next };
  const first = L.open.find(i => i.d);
  return { cls: '', txt: first ? dshort(first.d) + 'дан бери қарз' : 'Эски қарз', rank: 3, od: -9999 };
}
const nextDue = L => L.open.map(i => i.due).filter(Boolean).sort()[0] || '';
function dueAlerts() {
  const out = [];
  S.clients.forEach(c => { const L = ledger(c.id); if (L.total <= 0.5) return; const st = dstatus(L); if (st.rank <= 1) out.push({ name: c.name, txt: st.txt, total: L.total, rank: st.rank }); });
  return out.sort((a, b) => a.rank - b.rank);
}
const supDebtNow = () => compute().now.sup;
const backupDue = () => (S.clients.length || Object.keys(S.days).length) && Date.now() - (S.lastBackup || 0) > 7 * 864e5;

/* ===== Ўтказиш (лотин → кирилл) ===== */
function translit(src) {
  let s = String(src == null ? '' : src).trim().replace(/\s+/g, ' ');
  if (!/[a-z]/i.test(s)) return s;
  s = s.toLowerCase().replace(/[`‘’ʻʼ´]/g, "'");
  const D = { "o'": 'ў', "g'": 'ғ', sh: 'ш', ch: 'ч', yo: 'ё', ya: 'я', yu: 'ю', ye: 'е' };
  const M = { a: 'а', b: 'б', c: 'с', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'х', y: 'й', z: 'з', "'": 'ъ' };
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const start = i === 0 || !/[a-z']/.test(s[i - 1]);
    const two = s.slice(i, i + 2);
    if (D[two]) { out += D[two]; i++; continue; }
    const ch = s[i];
    if (ch === 'e' && start) { out += 'э'; continue; }
    out += M[ch] != null ? M[ch] : ch;
  }
  return out.replace(/(^|[\s\-])(\S)/g, (m, a, b) => a + b.toUpperCase());
}

/* ===== Эски Эксел файлни ўқиш ===== */
function importRows(rows, ym) {
  const H = (rows[0] || []).map(v => v == null ? '' : v);
  const low = H.map(x => String(x).trim().toLowerCase().replace(/[`‘’ʻʼ´]/g, "'"));
  const iG = low.findIndex(x => /^go'?u?sht$/.test(x) || x === 'гўшт');
  const iJ = low.findIndex(x => x === 'jami' || x === 'жами');
  if (iG < 0 || iJ < 0 || iJ <= iG) throw new Error('Файл тузилиши мос эмас: биринчи қаторда «гўшт» ва «жами» устунлари топилмади.');
  const iKG = low.indexOf('kg') >= 0 ? low.indexOf('kg') : low.indexOf('кг');
  const iBer = low.indexOf('berilgan') >= 0 ? low.indexOf('berilgan') : low.indexOf('берилган');
  const numCols = [];
  for (let i = iJ + 1; i < H.length; i++) if (typeof H[i] === 'number' || (/^\d[\d\s]*$/.test(String(H[i]).trim()) && num(H[i]) > 1000)) numCols.push(i);
  const salePrice = numCols[0] != null ? num(H[numCols[0]]) : 0;
  const rawPrice = numCols[1] != null ? num(H[numCols[1]]) : num(S.rawPrice);
  if (!salePrice) throw new Error('Сотув нархи топилмади (жами устунидан кейинги сон).');
  let iNote = -1;
  if (iKG > 0) { for (let i = iKG - 1; i > iJ; i--) { if (low[i] === '') { iNote = i; break; } } }
  const cols = [];
  for (let i = iG + 1; i < iJ; i++) if (low[i]) cols.push({ i, name: translit(H[i]) });
  const dim = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
  // Ойни тозалаш
  Object.keys(S.days).forEach(d => { if (d.startsWith(ym)) delete S.days[d]; });
  S.sup = S.sup.filter(e => !(e.d.startsWith(ym) && (e.src === 'day' || e.src === 'xls')));
  const cmap = {};
  cols.forEach(col => {
    let c = S.clients.find(x => x.name.toLowerCase() === col.name.toLowerCase());
    if (!c) c = addClient(col.name, salePrice); else if (!c.price) c.price = salePrice;
    cmap[col.i] = c;
  });
  if (rawPrice > 0) S.rawPrice = rawPrice;
  const res = { days: 0, kg: 0, sum: 0, inKg: 0, paid: 0, notes: [], clients: cols.map(c => c.name) };
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const a = row[0];
    if (typeof a === 'string' && /^\s*(jami|жами)/i.test(a)) break;
    const dn = num(a);
    if (!(dn >= 1 && dn <= dim && Math.floor(dn) === dn)) continue;
    const d = ym + '-' + pad(dn);
    let used = false;
    cols.forEach(col => {
      const kg = num(row[col.i]);
      if (kg > 0) { const day = ensureDay(d); day.sales[cmap[col.i].id] = { kg, price: salePrice }; res.kg += kg; res.sum += kg * salePrice; used = true; }
    });
    const inKg = iKG >= 0 ? num(row[iKG]) : 0, paid = iBer >= 0 ? num(row[iBer]) : 0;
    if (inKg > 0 || paid > 0) { S.sup.push({ id: uid(), d, kg: inKg, price: rawPrice, paid, src: 'xls', note: '' }); res.inKg += inKg; res.paid += paid; used = true; }
    if (iNote >= 0 && row[iNote] != null && String(row[iNote]).trim()) {
      const t = String(row[iNote]).trim(); const day = ensureDay(d);
      day.note = day.note ? day.note + '\n' + t : t; res.notes.push({ d, t }); used = true;
    }
    if (used) res.days++;
  }
  saveNow();
  return res;
}

/* ===== Кичик ёрдамчилар ===== */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
async function copyText(txt) {
  try { await navigator.clipboard.writeText(txt); toast('Нусха олинди'); return true; } catch (e) { /* эски усул */ }
  const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove(); toast(ok ? 'Нусха олинди' : 'Нусха олиб бўлмади — матнни қўлда белгиланг'); return ok;
}
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
function bad(el, msg) { if (el) { el.classList.add('bad'); el.addEventListener('input', () => el.classList.remove('bad'), { once: true }); } return msg; }

/* ===== Ойна (модал) ===== */
function openModal({ title, body, buttons = [], mount }) {
  const root = $('#modal');
  root.innerHTML = `<div class="mback"><div class="modal" role="dialog" aria-modal="true" aria-label="${h(title)}"><div class="mhead"><b>${h(title)}</b><button class="btn ico x" data-mclose aria-label="Ёпиш">×</button></div><div class="mbody">${body}</div><div class="merr" role="alert"></div><div class="mfoot"></div></div></div>`;
  const foot = $('.mfoot', root), err = $('.merr', root);
  buttons.forEach(b => {
    const el = document.createElement('button'); el.className = 'btn ' + (b.cls || ''); el.textContent = b.t; if (b.id) el.id = b.id;
    el.onclick = async () => {
      err.textContent = '';
      let r; try { r = b.fn ? await b.fn(el, root) : true; } catch (e) { r = 'Хато: ' + (e && e.message || e); }
      if (typeof r === 'string') err.textContent = r; else if (r !== false) closeModal();
    };
    foot.appendChild(el);
  });
  if (!buttons.length) foot.remove();
  $('[data-mclose]', root).onclick = closeModal;
  document.body.classList.add('noscroll');
  if (mount) mount(root);
  return root;
}
function closeModal() { $('#modal').innerHTML = ''; document.body.classList.remove('noscroll'); render(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal').innerHTML) closeModal(); });

/* ===== Ўрнатиш ===== */
let deferredPrompt = null;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; render(); });
addEventListener('appinstalled', () => { deferredPrompt = null; toast('Илова ўрнатилди'); render(); });
function installCard(where) {
  if (standalone()) return where === 'set' ? '<p>Илова телефонга ўрнатилган ✓</p>' : '';
  if (where === 'kirit' && (S.installHidden || (!deferredPrompt && !isIOS))) return '';
  const later = where === 'kirit' ? '<button class="btn ghost" data-act="installLater">Кейин</button>' : '';
  let inner;
  if (deferredPrompt) inner = `<p>Иловани телефонга ўрнатинг — у иконка бўлиб туради ва интернетсиз ҳам очилади.</p><div class="btns"><button class="btn pri" data-act="install">Ўрнатиш</button>${later}</div>`;
  else if (isIOS) inner = `<p>Айфонда Сафари орқали ўрнатилади:</p><ol><li>Пастдаги «Улашиш» тугмасини босинг (тепага ўқ чиққан квадрат).</li><li>«На экран «Домой»» бандини танланг.</li><li>«Добавить» тугмасини босинг.</li></ol><div class="btns">${later}</div>`;
  else inner = `<ol><li>Андроид: Хромда ⋮ менюсини очиб, «Иловани ўрнатиш» ёки «Бош экранга қўшиш»ни босинг.</li><li>Айфон: Сафарида «Улашиш → На экран «Домой»».</li></ol>`;
  return where === 'kirit' ? `<section class="card inst"><h2>Телефонга ўрнатиш</h2>${inner}</section>` : `<div class="inst">${inner}</div>`;
}

/* ===== Кўриниш ===== */
const UI = { tab: 'kirit', date: today(), month: today().slice(0, 7) };
const V = {};
function render() {
  if ($('#modal').innerHTML) return; // ойна очиқ бўлса, орқани чизмаймиз
  const C = compute();
  $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === UI.tab));
  const dot = $('#debtDot'); if (dot) dot.hidden = !dueAlerts().length;
  $('#firmName').textContent = S.firm || '';
  showSaved();
  const view = $('#view');
  view.innerHTML = V[UI.tab](C);
  $('#sum4').hidden = UI.tab !== 'kirit';
  if (UI.tab === 'kirit') refreshKirit(C);
}

/* --- Киритиш --- */
V.kirit = C => {
  const d = UI.date, day = S.days[d] || { sales: {}, exp: [], note: '' }, dt = parseD(d);
  const buy = dayBuy(d) || {};
  const act = S.clients.filter(c => c.active || (day.sales[c.id] && num(day.sales[c.id].kg) > 0));
  const due = dueAlerts();
  let o = '';
  if (due.length) o += `<div class="alert red"><b>Қарз эслатмаси</b><div class="sm">${due.map(x => `${h(x.name)}: ${x.txt.toLowerCase()} — ${som(x.total)}`).join('<br>')}</div><button class="btn" data-act="goDebts">Қарзларни кўриш</button></div>`;
  if (backupDue()) o += `<div class="alert amber"><b>Захира нусха олинг</b><div class="sm">Охирги захирадан бери 7 кундан кўп вақт ўтди. Телефон йўқолса, маълумот ҳам йўқолади.</div><button class="btn" data-act="backup">Захира нусха олиш</button></div>`;
  o += installCard('kirit');
  o += `<div class="datebar"><button class="btn ico" data-act="dPrev" aria-label="Олдинги кун">‹</button><div class="dmid"><b>${dlong(d)}</b><span>${WD[dt.getDay()]}${d === today() ? ' · бугун' : ''}</span></div><button class="btn ico" data-act="dNext" aria-label="Кейинги кун">›</button><button class="btn ${d === today() ? 'ghost' : 'pri'}" data-act="dToday">Бугун</button></div>`;
  // Сотдим
  o += `<section class="card"><h2>Сотдим <small>нақд пулга</small></h2>`;
  if (!act.length) o += '<p class="mut">Ҳали мижоз йўқ. Пастдаги тугма билан мижоз қўшинг.</p>';
  else {
    o += '<div class="row hdr"><span>Мижоз</span><span>кг</span><span>1 кг нархи</span></div>';
    o += act.map(c => {
      const s = day.sales[c.id] || {}; const kg = num(s.kg); const pr = s.price != null && s.price !== '' ? num(s.price) : num(c.price);
      return `<div class="row"><div class="nm"><b>${h(c.name)}</b><span class="num mut" data-sum="${c.id}"></span></div><input inputmode="decimal" autocomplete="off" data-f="sk" data-c="${c.id}" value="${kg ? kgv(kg) : ''}" placeholder="0" aria-label="${h(c.name)}: кг"><input inputmode="numeric" autocomplete="off" data-f="sp" data-c="${c.id}" data-money value="${pr ? fmt(pr) : ''}" placeholder="0" aria-label="${h(c.name)}: 1 кг нархи"></div>`;
    }).join('');
  }
  o += `<div class="tot"><span>Жами нақд сотув</span><b class="num" id="kTot"></b></div>
  <button class="btn ghost w" data-act="newClientDay">+ Янги мижоз қўшиш</button>
  <div class="hint">Гўштни қарзга бердингизми? Уни бу ерга ёзманг — «Қарзлар» бўлимига ёзинг, у ерда имзо ва чек ҳам бор.<button class="btn" data-act="goDebts">Қарзлар бўлимига ўтиш</button></div></section>`;
  // Гўшт олдим
  o += `<section class="card"><h2>Гўшт олдим${S.supplier ? ` <small>${h(S.supplier)}</small>` : ''}</h2>
  <div class="g3"><label>кг<input inputmode="decimal" autocomplete="off" data-f="bk" value="${num(buy.kg) ? kgv(buy.kg) : ''}" placeholder="0"></label><label>1 кг нархи<input inputmode="numeric" autocomplete="off" data-f="bp" data-money value="${fmt(buy.price || S.rawPrice)}"></label><label>Пул бердим<input inputmode="numeric" autocomplete="off" data-f="bpaid" data-money value="${num(buy.paid) ? fmt(buy.paid) : ''}" placeholder="0"></label></div>
  <div class="between"><span class="mut">Гўшт пули: <b class="num" id="bSum"></b></span><button class="btn" data-act="payFull">Тўлиқ бердим</button></div>
  <div class="kv"><div>Етказиб берувчига қарз<b class="num" id="kSup"></b></div><div>Омборда хом гўшт<b class="num" id="kStock"></b></div></div></section>`;
  // Харажат
  o += `<section class="card"><h2>Харажат</h2><div id="expList">${(day.exp || []).map((x, i) => `<div class="erow"><input list="expNames" autocomplete="off" data-f="en" data-i="${i}" value="${h(x.n)}" placeholder="Номи" aria-label="Харажат номи"><input inputmode="numeric" autocomplete="off" data-f="ea" data-i="${i}" data-money value="${num(x.a) ? fmt(x.a) : ''}" placeholder="Сумма" aria-label="Харажат суммаси"><button class="btn ico" data-act="delExp" data-i="${i}" aria-label="Харажатни ўчириш">×</button></div>`).join('')}</div>
  <datalist id="expNames">${EXPS.map(n => `<option value="${n}">`).join('')}</datalist>
  <div class="chips">${EXPS.slice(0, 5).map(n => `<button class="chip" data-act="addExp" data-n="${n}">${n}</button>`).join('')}</div>
  <button class="btn ghost w" data-act="addExp" data-n="">+ Харажат</button></section>`;
  o += `<section class="card"><h2>Изоҳ</h2><textarea data-f="note" placeholder="Масалан: эртага кўпроқ гўшт керак" aria-label="Изоҳ">${h(day.note || '')}</textarea></section>
  <button class="btn pri big" data-act="saveDay">Сақлаш</button>`;
  return o;
};
function refreshKirit(C) {
  C = C || compute();
  const d = UI.date, day = S.days[d] || { sales: {} };
  let tot = 0;
  $$('[data-sum]').forEach(el => {
    const s = day.sales[el.dataset.sum]; const a = s ? num(s.kg) * num(s.price) : 0; tot += a;
    el.textContent = a ? som(a) : '';
  });
  const set = (id, t) => { const el = $('#' + id); if (el) el.textContent = t; };
  set('kTot', som(tot));
  const b = dayBuy(d); set('bSum', som(b ? num(b.kg) * num(b.price) : 0));
  const sn = snap(C, addDays(d, 1));
  const sd = sn.sup;
  const ks = $('#kSup'); if (ks) { ks.textContent = sd < 0 ? 'Олдиндан бергансиз ' + som(-sd) : som(sd); ks.className = 'num ' + (sd > 0 ? 'neg' : ''); }
  const kst = $('#kStock'); if (kst) { kst.textContent = kgf(sn.stock); kst.className = 'num ' + (sn.stock < 0 ? 'neg' : ''); }
  const r = C.per[d] || { cash: 0, cashCogs: 0, exp: 0, cashProfit: 0 };
  const cell = (l, v, cls) => `<div><small>${l}</small><b class="num ${cls || ''}">${fmt(v)}</b><i>сўм</i></div>`;
  $('#sum4').innerHTML = '<div class="in">' + cell('Сотув', r.cash) + cell('Гўшт таннархи', r.cashCogs) + cell('Харажат', r.exp) + cell('Бугунги фойда', r.cashProfit, r.cashProfit < 0 ? 'neg' : r.cashProfit > 0 ? 'pos' : '') + '</div>';
}

/* --- Қарзлар --- */
V.debts = C => {
  let o = `<button class="btn pri big" data-act="debtAdd">+ Қарзга бердим</button><div style="height:12px"></div>`;
  const sd = C.now.sup;
  o += `<section class="card supcard"><h2>${sd < 0 ? 'Олдиндан бергансиз' : 'Сиз қарздорсиз'}</h2><div class="dcard"><div class="top2"><div><b>${h(S.supplier || 'Етказиб берувчи')}</b><div class="mut sm">Етказиб берувчига</div></div><div class="amt">${som(Math.abs(sd))}</div></div></div>
  <div class="btns"><button class="btn" data-act="supPay">Тўлов ёзиш</button><button class="btn" data-act="supCredit">Қарзга гўшт олдим</button><button class="btn" data-act="supDel">Ўчириш</button></div></section>`;
  const cards = S.clients.map(c => ({ c, L: ledger(c.id) })).filter(x => Math.abs(x.L.total) > 0.5);
  cards.forEach(x => { x.st = dstatus(x.L); });
  cards.sort((a, b) => a.st.rank - b.st.rank || b.st.od - a.st.od || b.L.total - a.L.total);
  if (!cards.length) o += '<div class="card"><p class="mut">Ҳозир ҳеч ким қарздор эмас.</p></div>';
  const tot = cards.reduce((s, x) => s + x.L.total, 0);
  if (cards.length) o += `<h3>Дўконлар қарзи: ${som(tot)}</h3>`;
  cards.forEach(({ c, L, st }) => {
    const lastNote = [...L.es].reverse().find(e => e.note) || (c.oldNote && num(c.oldDebt) > 0 ? { note: c.oldNote } : null);
    const openM = L.open.filter(i => i.k === 'm').slice(-3).reverse();
    o += `<section class="card dcard ${st.rank === 0 ? 'over' : ''}"><div class="top2"><div style="min-width:0"><b style="font-size:18px">${h(c.name)}</b><br><span class="pill ${st.cls}">${st.txt}</span></div><div class="amt ${L.total > 0 ? 'neg' : 'pos'}">${L.total < 0 ? 'Ортиқча ' : ''}${som(Math.abs(L.total))}</div></div>
    ${lastNote ? `<div class="sm">Изоҳ: ${h(lastNote.note)}</div>` : ''}
    <div class="sm mut">${L.lastPay ? `Охирги тўлов: ${dshort(L.lastPay.d)}, ${som(L.lastPay.amt)}` : 'Ҳали тўлов қилмаган'}</div>
    ${openM.length ? `<div class="wb">${openM.map(i => `<button class="chip" data-act="waybill" data-id="${i.e.id}">Чек: ${dshort(i.d)}, ${kgf(i.e.kg)}${i.e.sig ? ' ✓' : ''}</button>`).join('')}</div>` : ''}
    <div class="bt4"><button class="btn pri" data-act="pay" data-c="${c.id}">Тўлов ёзиш</button><button class="btn" data-act="remind" data-c="${c.id}">Эслатма</button><button class="btn" data-act="stmt" data-c="${c.id}">Ҳисоб-китоб</button><button class="btn ghost" data-act="delList" data-c="${c.id}">Ўчириш</button></div></section>`;
  });
  return o;
};

/* --- Ҳисобот --- */
V.rep = C => {
  const m = UI.month, a = monthAgg(C, m);
  const kg1 = a.kg ? a.cogs / a.kg : 0;
  let o = `<div class="monbar"><button class="btn ico" data-act="mPrev" aria-label="Олдинги ой">‹</button><b>${monLabel(m)}</b><button class="btn ico" data-act="mNext" aria-label="Кейинги ой">›</button></div>`;
  o += `<h1>${monLabel(m)}: ${a.profit >= 0 ? 'фойда' : 'зиён'} <span class="${a.profit >= 0 ? 'pos' : 'neg'}">${big(Math.abs(a.profit))}</span></h1>`;
  if (!a.days.length) return o + '<div class="card"><p class="mut">Бу ойда ёзув йўқ.</p></div>';
  o += `<div class="kpis">
  <div class="kpi"><small>Сотилди</small><b>${kgf(a.kg)}</b><span>${som(a.sales$)}<br>нақд ${kgf(a.cashKg)} · қарзга ${kgf(a.debtKg)}</span></div>
  <div class="kpi"><small>Гўшт таннархи</small><b>${som(a.cogs)}</b><span>1 кг ≈ ${som(kg1)}</span></div>
  <div class="kpi"><small>Харажатлар</small><b>${som(a.exp)}</b><span>${a.days.filter(r => r.exp).length} кунда</span></div>
  <div class="kpi hl"><small>Соф фойда</small><b class="${a.profit < 0 ? 'neg' : ''}">${som(a.profit)}</b><span>${a.sales$ ? 'сотувнинг ' + Math.round(a.profit / a.sales$ * 100) + '%' : ''}</span></div></div>`;
  // Пул қаерда?
  const steps = [
    { l: 'Қўлингизга тушган пул', v: a.cashIn, s: 'нақд сотув + қарз тўловлари − гўшт пули − харажат' },
    { l: 'Дўконлардаги қарз ўзгариши', v: a.dCD, s: Math.abs(a.dCD) < 1 ? 'ўзгармади' : a.dCD > 0 ? 'дўконлар қарзи ошди' : 'дўконлар қарзи камайди' },
    { l: 'Омбордаги гўшт ўзгариши', v: a.dSV, s: 'гўшт қолдиғи таннархда' },
    { l: 'Етказиб берувчига қарз ўзгариши', v: -a.dSD, s: a.dSD >= 0 ? 'қарзингиз ошди — айрилади' : 'қарзингиз камайди — қўшилади' }
  ];
  let cum = 0; const pts = [0];
  steps.forEach(s => { s.a = cum; cum += s.v; s.b = cum; pts.push(cum); });
  pts.push(a.profit);
  const lo = Math.min(...pts), hi = Math.max(...pts), span = (hi - lo) || 1;
  const pct = v => (v - lo) / span * 100;
  const bar = (x1, x2, cls) => `<div class="track"><div class="zero" style="left:${pct(0)}%"></div><div class="bar ${cls}" style="left:${Math.min(pct(x1), pct(x2))}%;width:${Math.abs(pct(x2) - pct(x1))}%"></div></div>`;
  o += `<section class="card wf"><h2>Пул қаерда?</h2><p class="sm mut">Соф фойда қаерда турганини кўрсатади.</p>`;
  steps.forEach(s => { o += `<div class="wr"><div class="wl"><span>${s.l}<br><small class="mut">${s.s}</small></span><b class="${s.v < 0 ? 'neg' : 'pos'}">${s.v > 0 ? '+' : ''}${som(s.v)}</b></div>${bar(s.a, s.b, s.v < 0 ? 'bg-neg' : 'bg-pos')}</div>`; });
  o += `<div class="wr"><div class="wl"><b>= Соф фойда</b><b>${som(a.profit)}</b></div>${bar(0, a.profit, 'bg-ink')}</div>`;
  o += Math.abs(a.check) < 1 ? '<div class="ok">✓ Ҳисоб тўғри: тўрттаси қўшилса, соф фойда чиқади</div>' : `<div class="neg">Тафовут: ${som(a.check)}</div>`;
  o += '</section>';
  // Ҳозир / Ой охирида
  o += `<section class="card"><h2>Ҳозир ва ой охирида</h2><table><tr><th></th><th class="r">Ҳозир</th><th class="r">Ой охирида</th></tr>
  <tr><td>Дўконлар қарзи</td><td class="r num">${som(C.now.cd)}</td><td class="r num">${som(a.en.cd)}</td></tr>
  <tr><td>Етказиб берувчига қарз</td><td class="r num">${som(C.now.sup)}</td><td class="r num">${som(a.en.sup)}</td></tr>
  <tr><td>Омборда</td><td class="r num ${C.now.stock < 0 ? 'neg' : ''}">${kgf(C.now.stock)}</td><td class="r num">${kgf(a.en.stock)}</td></tr></table></section>`;
  // 1 кг
  if (a.kg) {
    const p = a.sales$ / a.kg, c1 = a.cogs / a.kg, e1 = a.exp / a.kg, f1 = p - c1 - e1;
    const tot = Math.max(p, c1 + e1) || 1;
    o += `<section class="card"><h2>1 кг сотилган гўшт</h2><p class="sm mut">Ўртача сотув нархи ${som(p)}. Ундан:</p>
    <div class="stack"><div style="width:${c1 / tot * 100}%;background:#8d857a"></div><div style="width:${e1 / tot * 100}%;background:#c9a15a"></div>${f1 > 0 ? `<div style="width:${f1 / tot * 100}%;background:var(--green)"></div>` : `<div style="width:${-f1 / tot * 100}%;background:var(--brick)"></div>`}</div>
    <div class="legend"><span><i style="background:#8d857a"></i>Таннарх</span><b class="num">${som(c1)}</b><span><i style="background:#c9a15a"></i>Харажат</span><b class="num">${som(e1)}</b><span><i style="background:${f1 >= 0 ? 'var(--green)' : 'var(--brick)'}"></i>${f1 >= 0 ? 'Фойда' : 'Зиён'}</span><b class="num ${f1 >= 0 ? 'pos' : 'neg'}">${som(Math.abs(f1))}</b></div></section>`;
  }
  // Мижозлар
  const byC = {};
  a.sales.forEach(s => { const x = byC[s.cid] || (byC[s.cid] = { kg: 0, sum: 0, cost: 0, cheap: false }); x.kg += s.kg; x.sum += s.amt; x.cost += s.cost; if (s.price < s.cost / s.kg - 0.5) x.cheap = true; });
  const crows = Object.keys(byC).map(cid => ({ cid, ...byC[cid], debt: C.cd[cid] || 0 })).sort((p, q) => q.sum - p.sum);
  o += `<section class="card"><h2>Мижозлар</h2>${crows.map(x => `<div class="crow" data-act="stmt" data-c="${x.cid}"><div class="l1"><b>${h(cname(x.cid))}${x.cheap ? '<span class="badge">арзон</span>' : ''}</b><span class="num">${kgf(x.kg)}</span></div><div class="l2"><div><small>Сумма</small><span class="num">${fmt(x.sum)}</span></div><div><small>Фойда</small><span class="num ${x.sum - x.cost < 0 ? 'neg' : 'pos'}">${fmt(x.sum - x.cost)}</span></div><div><small>Қарз</small><span class="num ${x.debt > 0 ? 'neg' : ''}">${fmt(x.debt)}</span></div></div></div>`).join('') || '<p class="mut">Сотув йўқ.</p>'}<p class="sm mut">Қаторни боссангиз, ҳисоб-китоб очилади. Суммалар сўмда.</p></section>`;
  // Диққат
  const w = [];
  const cheap = {};
  a.sales.forEach(s => { const c1 = s.cost / s.kg; if (s.price < c1 - 0.5) { const k = s.cid; (cheap[k] = cheap[k] || []).push(s); } });
  Object.keys(cheap).forEach(cid => { const s = cheap[cid][0]; w.push(`<b>${h(cname(cid))}</b>га таннархдан арзон сотилган (${cheap[cid].length} марта): ${dshort(s.d)} 1 кг ${som(s.price)}, таннархи ${som(s.cost / s.kg)}.`); });
  const deb = Object.keys(C.cd).filter(k => C.cd[k] > 0.5).sort((p, q) => C.cd[q] - C.cd[p]);
  if (deb.length) w.push(`Энг катта қарздор: <b>${h(cname(deb[0]))}</b> — ${som(C.cd[deb[0]])}.`);
  if (a.minStock && a.minStock.v < -0.01) w.push(`Омбор минусга тушган: ${dshort(a.minStock.d)} куни ${kgf(a.minStock.v)}. Олинган гўштни ёзиш эсдан чиқмаганми?`);
  dueAlerts().filter(x => x.rank === 0).forEach(x => w.push(`${h(x.name)}: ${x.txt.toLowerCase()}.`));
  if (w.length) o += `<section class="card"><h2>Диққат</h2><ul class="warn">${w.map(x => `<li>${x}</li>`).join('')}</ul></section>`;
  // Харажатлар
  const eb = {};
  a.days.forEach(r => ((S.days[r.d] || {}).exp || []).forEach(x => { const n = (x.n || 'Бошқа').trim() || 'Бошқа'; const k = n[0].toUpperCase() + n.slice(1).toLowerCase(); eb[k] = (eb[k] || 0) + num(x.a); }));
  const ek = Object.keys(eb).filter(k => eb[k]).sort((p, q) => eb[q] - eb[p]); const emax = Math.max(1, ...ek.map(k => eb[k]));
  if (ek.length) o += `<section class="card"><h2>Харажатлар</h2>${ek.map(k => `<div class="hb"><div class="hl"><span>${h(k)}</span><b class="num">${som(eb[k])}</b></div><div class="ht"><div style="width:${eb[k] / emax * 100}%"></div></div></div>`).join('')}</section>`;
  // Кунлар
  o += `<section class="card"><h2>Кунлар</h2><table><tr><th>Кун</th><th class="r">кг</th><th class="r">Сотув</th><th class="r">Фойда</th></tr>${a.days.map(r => `<tr class="click" data-act="openDay" data-d="${r.d}"><td>${ddm(r.d)} <span class="mut">${WDS[parseD(r.d).getDay()]}</span></td><td class="r num">${kgv(r.cashKg + r.debtKg)}</td><td class="r num">${fmt(r.cash + r.debtS)}</td><td class="r num ${r.profit < 0 ? 'neg' : ''}">${fmt(r.profit)}</td></tr>`).join('')}</table><p class="sm mut">Кунни боссангиз, «Киритиш»да очилади.</p></section>`;
  o += '<button class="btn pri big" data-act="xlsx">Эксел файлга юклаб олиш</button>';
  return o;
};

/* --- Созламалар --- */
V.set = () => {
  let o = '';
  if (backupDue()) o += `<div class="alert amber"><b>Захира нусха олинмаган</b><div class="sm">${S.lastBackup ? 'Охирги захира: ' + dlong(iso(new Date(S.lastBackup))) : 'Ҳали бирорта захира олинмаган'}. Ҳафтада бир марта олинг.</div></div>`;
  o += `<section class="card ctab"><h2>Мижозлар</h2><div class="row hdr" style="grid-template-columns:minmax(0,1fr) 92px 92px"><span>Номи</span><span>1 кг нархи</span><span>Эски қарзи</span></div>`;
  o += S.clients.map(c => { const rec = hasRecords(c.id); return `<div class="cr"><input data-cf="name" data-c="${c.id}" value="${h(c.name)}" aria-label="Мижоз номи"><input inputmode="numeric" data-cf="price" data-c="${c.id}" data-money value="${fmt(c.price)}" aria-label="1 кг нархи"><input inputmode="numeric" data-cf="oldDebt" data-c="${c.id}" data-money value="${fmt(c.oldDebt)}" aria-label="Эски қарзи"></div><div class="cr2"><label><input type="checkbox" data-cf="active" data-c="${c.id}" ${c.active ? 'checked' : ''}> Рўйхатда</label>${rec ? '<span class="sm">Ёзуви бор — ўчирилмайди</span>' : `<button class="btn ghost" data-act="delClient" data-c="${c.id}">Ўчириш</button>`}</div>`; }).join('') || '<p class="mut">Ҳали мижоз йўқ.</p>';
  o += `<button class="btn ghost w" data-act="newClient">+ Янги мижоз</button></section>`;
  o += `<section class="card"><h2>Гўшт</h2><label>Етказиб берувчи (қассоб) номи<input data-s="supplier" value="${h(S.supplier)}"></label><div class="g2"><label>Хом гўшт 1 кг нархи<input inputmode="numeric" data-s="rawPrice" data-money value="${fmt(S.rawPrice)}"></label><label>Чиқим, %<input inputmode="decimal" data-s="yieldPct" value="${kgv(S.yieldPct)}"></label></div><p class="sm mut">Чиқим — 1 кг хом гўштдан неча фоизи сотилади. Масалан, 70% бўлса, 1 кг сотилган гўшт таннархи = хом гўшт нархи ÷ 0,7.</p></section>`;
  o += `<section class="card"><h2>Бошланишида</h2><div class="g2"><label>Омборда, кг<input inputmode="decimal" data-s="startStock" value="${kgv(S.startStock)}"></label><label>Етказиб берувчига эски қарз<input inputmode="numeric" data-s="startSupDebt" data-money value="${fmt(S.startSupDebt)}"></label></div><label>Корхона номи<input data-s="firm" value="${h(S.firm)}"></label></section>`;
  o += '<button class="btn pri big" data-act="saveSet">Сақлаш</button><div style="height:12px"></div>';
  o += `<section class="card"><h2>Телефонга ўрнатиш</h2>${installCard('set')}</section>`;
  o += `<section class="card"><h2>Маълумотлар</h2><p class="sm mut">Ҳамма маълумот фақат шу телефонда сақланади. ${S.lastBackup ? 'Охирги захира: ' + dlong(iso(new Date(S.lastBackup))) + '.' : ''}</p>
  <div class="btns" style="flex-direction:column"><button class="btn pri" data-act="backup">Захира нусха олиш</button><button class="btn" data-act="restore">Захирадан тиклаш</button><button class="btn" data-act="importXls">Эски Эксел файлни юклаш</button><button class="btn" data-act="sample">Намуна билан синаш</button><button class="btn red" data-act="wipe">Ҳаммасини ўчириш</button></div>
  <input type="file" id="fRestore" accept=".json,application/json" hidden></section><div class="ver">Гўшт ҳисоби · ${VER.replace(/\./g, ',')} талқин</div>`;
  return o;
};

/* ===== Киритиш майдонлари ===== */
const FIELD = {
  sk(t) { const day = ensureDay(UI.date); const c = t.dataset.c; const s = day.sales[c] || (day.sales[c] = { kg: 0, price: num(client(c).price) }); s.kg = num(t.value); const pi = $(`[data-f=sp][data-c="${c}"]`); if (pi) s.price = num(pi.value); },
  sp(t) { const day = ensureDay(UI.date); const c = t.dataset.c; const s = day.sales[c] || (day.sales[c] = { kg: 0, price: 0 }); s.price = num(t.value); },
  bk(t) { const b = ensureBuy(UI.date); b.kg = num(t.value); b.price = num($('[data-f=bp]').value); },
  bp(t) { const b = ensureBuy(UI.date); b.price = num(t.value); },
  bpaid(t) { const b = ensureBuy(UI.date); b.paid = num(t.value); b.price = num($('[data-f=bp]').value); },
  en(t) { const day = ensureDay(UI.date); day.exp[+t.dataset.i].n = t.value; },
  ea(t) { const day = ensureDay(UI.date); day.exp[+t.dataset.i].a = num(t.value); },
  note(t) { ensureDay(UI.date).note = t.value; }
};
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.f && FIELD[t.dataset.f]) { FIELD[t.dataset.f](t); save(); refreshKirit(); return; }
  if (t.dataset.s) {
    const k = t.dataset.s; S[k] = ['firm', 'supplier'].includes(k) ? t.value : num(t.value); save();
    if (k === 'firm') $('#firmName').textContent = t.value;
    return;
  }
  if (t.dataset.cf) {
    const c = client(t.dataset.c); if (!c) return; const k = t.dataset.cf;
    c[k] = k === 'active' ? t.checked : k === 'name' ? t.value : num(t.value); save();
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('[data-money]') && t.value.trim()) t.value = fmt(num(t.value));
  if (t.dataset.cf === 'active') { const c = client(t.dataset.c); if (c) { c.active = t.checked; save(); } }
});

/* ===== Тугмалар ===== */
const ACT = {
  tab(b) { UI.tab = b.dataset.t; scrollTo(0, 0); render(); },
  goDebts() { UI.tab = 'debts'; scrollTo(0, 0); render(); },
  dPrev() { UI.date = addDays(UI.date, -1); render(); },
  dNext() { UI.date = addDays(UI.date, 1); render(); },
  dToday() { UI.date = today(); render(); },
  mPrev() { UI.month = prevMon(UI.month); render(); },
  mNext() { UI.month = nextMon(UI.month); render(); },
  openDay(b) { UI.date = b.dataset.d; UI.tab = 'kirit'; scrollTo(0, 0); render(); },
  saveDay() { saveNow(); toast('Сақланди ' + hhmm(Date.now())); render(); },
  saveSet() {
    const errs = [];
    if (!(num(S.yieldPct) > 0 && num(S.yieldPct) <= 100)) errs.push('Чиқим 1 дан 100 гача бўлсин');
    if (!(num(S.rawPrice) > 0)) errs.push('Хом гўшт нархини киритинг');
    S.clients.forEach(c => { if (!c.name.trim()) errs.push('Мижоз номи бўш қолмасин'); });
    if (errs.length) { toast(errs[0]); return; }
    saveNow(); toast('Созламалар сақланди'); render();
  },
  payFull() { const k = num($('[data-f=bk]').value), p = num($('[data-f=bp]').value); if (!k) { toast('Аввал неча кг олганингизни ёзинг'); $('[data-f=bk]').focus(); return; } const el = $('[data-f=bpaid]'); el.value = fmt(k * p); FIELD.bpaid(el); save(); refreshKirit(); },
  addExp(b) { const day = ensureDay(UI.date); day.exp.push({ n: b.dataset.n || '', a: 0 }); save(); render(); const ins = $$('[data-f=' + (b.dataset.n ? 'ea' : 'en') + ']'); const last = ins[ins.length - 1]; if (last) last.focus(); },
  delExp(b) { const day = ensureDay(UI.date); day.exp.splice(+b.dataset.i, 1); save(); render(); },
  newClientDay() { dlgClient(c => { toast(c.name + ' қўшилди'); }); },
  newClient() { dlgClient(c => { toast(c.name + ' қўшилди'); }); },
  delClient(b) { const c = client(b.dataset.c); if (!c) return; if (hasRecords(c.id)) { toast('Ёзуви бор мижозни ўчириб бўлмайди'); return; } S.clients = S.clients.filter(x => x !== c); saveNow(); render(); toast('Ўчирилди'); },
  install() { if (!deferredPrompt) return; deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => { deferredPrompt = null; render(); }); },
  installLater() { S.installHidden = true; saveNow(); render(); },
  debtAdd() { dlgDebt({}); },
  pay(b) { dlgPay(b.dataset.c); },
  remind(b) { dlgRemind(b.dataset.c); },
  stmt(b) { dlgStmt(b.dataset.c); },
  delList(b) { dlgDelList(b.dataset.c); },
  waybill(b) { dlgWaybill(b.dataset.id); },
  supPay() { dlgSup('pay'); },
  supCredit() { dlgSup('credit'); },
  supDel() { dlgSupDel(); },
  xlsx() { exportXlsx(UI.month); },
  backup() { doBackup(); },
  restore() { const f = $('#fRestore'); f.value = ''; f.onchange = () => f.files[0] && dlgRestore(f.files[0]); f.click(); },
  importXls() { dlgImport(); },
  sample() { dlgConfirm('Намуна билан синаш', 'Ҳозирги ҳамма маълумот ўчиб, ўрнига намуна ёзилади. Аввал захира нусха олишни маслаҳат берамиз.', 'Намунани юклаш', () => { loadSample(); toast('Намуна юкланди'); }); },
  wipe() { dlgConfirm('Ҳаммасини ўчириш', 'Ҳамма мижоз, сотув, қарз ва созламалар ўчади. Буни қайтариб бўлмайди.', 'Ҳаммасини ўчириш', () => { const keep = S.lastBackup; S = blank(); S.lastBackup = keep; saveNow(); toast('Ҳаммаси ўчирилди'); }, true); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const f = ACT[b.dataset.act]; if (f) { e.preventDefault(); f(b, e); }
});

/* ===== Ойналар ===== */
function dlgConfirm(title, text, okText, onOk, twoStep) {
  let armed = !twoStep;
  openModal({ title, body: `<p>${h(text)}</p>`, buttons: [
    { t: 'Бекор', cls: 'ghost' },
    { t: okText, cls: 'red', fn: el => { if (!armed) { armed = true; el.textContent = 'Ростданми? Яна босинг'; return false; } onOk(); return true; } }
  ] });
}
function dlgClient(after) {
  openModal({ title: 'Янги мижоз', body: `<label>Номи<input id="ncN" autocomplete="off" placeholder="Масалан: Марғилон дўкони"></label><label>1 кг нархи<input id="ncP" inputmode="numeric" data-money placeholder="170 000"></label>`,
    mount: r => $('#ncN', r).focus(),
    buttons: [{ t: 'Бекор', cls: 'ghost' }, { t: 'Қўшиш', cls: 'pri', fn: (el, r) => {
      const n = $('#ncN', r), p = $('#ncP', r);
      if (!n.value.trim()) return bad(n, 'Мижоз номини ёзинг');
      if (S.clients.some(c => c.name.toLowerCase() === n.value.trim().toLowerCase())) return bad(n, 'Бундай номли мижоз бор');
      if (!(num(p.value) > 0)) return bad(p, '1 кг нархини ёзинг');
      const c = addClient(n.value, p.value); saveNow(); after && after(c); return true;
    } }] });
}
function dueChips() { return `<div class="chips"><button type="button" class="chip" data-due="1">Эртага</button><button type="button" class="chip" data-due="3">3 кундан кейин</button><button type="button" class="chip" data-due="7">1 ҳафтадан кейин</button></div>`; }
function wireDue(r, baseSel) { $$('[data-due]', r).forEach(b => { b.onclick = () => { const base = (baseSel && $(baseSel, r).value) || today(); $('#mDue', r).value = addDays(base, +b.dataset.due); }; }); }

function dlgDebt(pre) {
  const cl = S.clients.filter(c => c.active);
  let kind = 'm';
  const body = `<label>Мижоз<select id="mC">${cl.map(c => `<option value="${c.id}" ${pre.cid === c.id ? 'selected' : ''}>${h(c.name)}</option>`).join('')}<option value="__new" ${cl.length ? '' : 'selected'}>+ Янги мижоз</option></select></label>
  <div id="mNew" class="g2" ${cl.length ? 'hidden' : ''}><label>Янги мижоз номи<input id="mNN" autocomplete="off"></label><label>1 кг нархи<input id="mNP" inputmode="numeric" data-money></label></div>
  <div class="seg"><button type="button" class="on" data-k="m">Гўшт бердим</button><button type="button" data-k="o">Эски қарз</button></div>
  <div id="mM"><label>Сана<input type="date" id="mD" value="${UI.date}"></label><div class="g2"><label>кг<input id="mKg" inputmode="decimal" autocomplete="off" placeholder="0"></label><label>1 кг нархи<input id="mP" inputmode="numeric" data-money></label></div><div class="tot"><span>Жами қарзга</span><b id="mT" class="num">0 сўм</b></div></div>
  <div id="mO" hidden><label>Қарз суммаси<input id="mA" inputmode="numeric" data-money placeholder="0"></label><p class="sm mut">Бу мижознинг бошланғич (эски) қарзига қўшилади, сотувга кирмайди.</p></div>
  <label>Қачон тўлайди<input type="date" id="mDue"></label>${dueChips()}
  <label>Изоҳ<input id="mN" autocomplete="off" placeholder="Масалан: жума куни тўлайман деди"></label>`;
  const doSave = (r, sign) => {
    const sel = $('#mC', r);
    let cid = sel.value;
    if (cid === '__new') {
      const n = $('#mNN', r), p = $('#mNP', r);
      if (!n.value.trim()) return bad(n, 'Янги мижоз номини ёзинг');
      if (S.clients.some(c => c.name.toLowerCase() === n.value.trim().toLowerCase())) return bad(n, 'Бундай номли мижоз бор — рўйхатдан танланг');
      if (!(num(p.value) > 0)) return bad(p, 'Янги мижоз учун 1 кг нархини ёзинг');
    }
    const due = $('#mDue', r).value, note = $('#mN', r).value.trim();
    if (kind === 'm') {
      const d = $('#mD', r), kg = $('#mKg', r), pr = $('#mP', r);
      if (!d.value) return bad(d, 'Санани танланг');
      if (!(num(kg.value) > 0)) return bad(kg, 'Неча кг берганингизни ёзинг');
      if (!(num(pr.value) > 0)) return bad(pr, '1 кг нархини ёзинг');
      if (due && due < d.value) return bad($('#mDue', r), 'Тўлаш куни қарз санасидан олдин бўлмасин');
      if (cid === '__new') cid = addClient($('#mNN', r).value, $('#mNP', r).value).id;
      const e = { id: uid(), cid, d: d.value, k: 'm', kg: num(kg.value), price: num(pr.value), amt: Math.round(num(kg.value) * num(pr.value)), due, note, sig: '', sigAt: 0 };
      S.debts.push(e); saveNow();
      if (sign) { dlgSign(e.id, () => dlgWaybill(e.id)); return false; }
      toast('Қарз ёзилди'); return true;
    }
    const a = $('#mA', r);
    if (!(num(a.value) > 0)) return bad(a, 'Қарз суммасини ёзинг');
    if (cid === '__new') cid = addClient($('#mNN', r).value, $('#mNP', r).value).id;
    const c = client(cid); c.oldDebt = num(c.oldDebt) + num(a.value);
    if (due) c.oldDue = due; if (note) c.oldNote = note;
    saveNow(); toast('Эски қарз қўшилди'); return true;
  };
  openModal({ title: 'Қарзга бердим', body,
    buttons: [{ t: 'Ёзиш', cls: 'pri', fn: (el, r) => doSave(r, false) }, { t: 'Ёзиш ва имзо олиш', cls: 'grn', id: 'bSign', fn: (el, r) => doSave(r, true) }],
    mount: r => {
      const sel = $('#mC', r), pr = $('#mP', r), kg = $('#mKg', r);
      const fillPrice = () => { const c = client(sel.value); pr.value = c ? fmt(c.price) : ($('#mNP', r).value || ''); upd(); };
      const upd = () => { $('#mT', r).textContent = som(num(kg.value) * num(pr.value)); };
      sel.onchange = () => { $('#mNew', r).hidden = sel.value !== '__new'; fillPrice(); };
      $('#mNP', r).oninput = () => { if (sel.value === '__new') { pr.value = $('#mNP', r).value; upd(); } };
      kg.oninput = upd; pr.oninput = upd;
      $$('.seg button', r).forEach(b => { b.onclick = () => { kind = b.dataset.k; $$('.seg button', r).forEach(x => x.classList.toggle('on', x === b)); $('#mM', r).hidden = kind !== 'm'; $('#mO', r).hidden = kind !== 'o'; $('#bSign').hidden = kind !== 'm'; }; });
      wireDue(r, '#mD');
      fillPrice();
    } });
}
function dlgPay(cid) {
  const L = ledger(cid);
  openModal({ title: 'Тўлов: ' + cname(cid), body: `<p>Ҳозирги қарзи: <b>${som(L.total)}</b></p><label>Неча пул берди<input id="pA" inputmode="numeric" data-money placeholder="0"></label><div class="chips"><button type="button" class="chip" id="pFull">Тўлиқ: ${som(Math.max(0, L.total))}</button></div><label>Сана<input type="date" id="pD" value="${today()}"></label><label>Изоҳ<input id="pN" autocomplete="off"></label><p class="sm mut">Тўлов энг эски қарздан бошлаб ёпилади.</p>`,
    mount: r => { $('#pFull', r).onclick = () => { $('#pA', r).value = fmt(Math.max(0, L.total)); }; $('#pA', r).focus(); },
    buttons: [{ t: 'Бекор', cls: 'ghost' }, { t: 'Тўловни ёзиш', cls: 'pri', fn: (el, r) => {
      const a = $('#pA', r), d = $('#pD', r);
      if (!(num(a.value) > 0)) return bad(a, 'Тўлов суммасини ёзинг');
      if (!d.value) return bad(d, 'Санани танланг');
      S.debts.push({ id: uid(), cid, d: d.value, k: 'p', kg: 0, price: 0, amt: Math.round(num(a.value)), due: '', note: $('#pN', r).value.trim(), sig: '', sigAt: 0 });
      saveNow(); toast('Тўлов ёзилди'); return true;
    } }] });
}
function remindText(cid) {
  const L = ledger(cid), due = nextDue(L);
  return `Ассалому алайкум, ${cname(cid)}! ${S.firm || 'Биз'} олдидаги қарзингиз ${som(L.total)}. Тўлаш куни: ${due ? dlong(due) : 'келишилган кун'}. Илтимос, қарзни ўз вақтида тўлаб беринг. Раҳмат!`;
}
function dlgRemind(cid) {
  openModal({ title: 'Эслатма', body: `<p class="sm mut">Матнни нусха олиб, Телеграмга юборинг.</p><textarea id="rT" class="copyarea">${h(remindText(cid))}</textarea>`,
    buttons: [{ t: 'Ёпиш', cls: 'ghost' }, { t: 'Нусха олиш', cls: 'pri', fn: async (el, r) => { await copyText($('#rT', r).value); return false; } }] });
}
function stmtData(cid) {
  const L = ledger(cid);
  const from = prevMon(today().slice(0, 7)) + '-01';
  let start = L.c ? num(L.c.oldDebt) : 0;
  const rows = [];
  L.es.forEach(e => {
    const v = e.k === 'm' ? num(e.amt) : e.k === 'p' ? -num(e.amt) : 0;
    if (e.d < from) start += v; else if (e.k !== 'n') rows.push({ e, v });
  });
  return { L, from, start, rows };
}
function stmtText(cid) {
  const { L, from, start, rows } = stmtData(cid);
  let t = `Ҳисоб-китоб: ${cname(cid)}\n${S.firm}\n${dlong(from)}дан ${dlong(today())}гача\n\nБошидаги қарз: ${som(start)}\n`;
  rows.forEach(({ e, v }) => { t += e.k === 'm' ? `${ddm(e.d)} — гўшт ${kgf(e.kg)} × ${fmt(e.price)} = +${fmt(v)}\n` : `${ddm(e.d)} — тўлов −${fmt(-v)}\n`; });
  t += `\nҚолган қарз: ${som(L.total)}`;
  return t;
}
function dlgStmt(cid) {
  const { L, from, start, rows } = stmtData(cid);
  let run = start;
  const tr = rows.map(({ e, v }) => { run += v; return `<tr ${e.k === 'm' ? `class="click" data-wb="${e.id}"` : ''}><td>${ddm(e.d)}</td><td>${e.k === 'm' ? 'Гўшт ' + kgf(e.kg) + ' × ' + fmt(e.price) + (e.sig ? ' ✓' : '') : 'Тўлов'}</td><td class="r num ${v < 0 ? 'pos' : 'neg'}">${v > 0 ? '+' : '−'}${fmt(Math.abs(v))}</td><td class="r num">${fmt(run)}</td></tr>`; }).join('');
  openModal({ title: 'Ҳисоб-китоб: ' + cname(cid), body: `<p class="sm mut">Охирги 2 ой: ${dlong(from)}дан бугунгача. Гўшт қаторини боссангиз, чек очилади.</p><table class="stmt"><tr><th>Сана</th><th></th><th class="r">Сумма</th><th class="r">Қолди</th></tr><tr><td colspan="3"><b>Бошидаги қарз</b></td><td class="r num"><b>${fmt(start)}</b></td></tr>${tr || '<tr><td colspan="4" class="mut">Бу даврда ёзув йўқ</td></tr>'}<tr><td colspan="3"><b>Қолган қарз</b></td><td class="r num"><b>${fmt(L.total)}</b></td></tr></table>`,
    mount: r => { $$('[data-wb]', r).forEach(x => { x.onclick = () => dlgWaybill(x.dataset.wb); }); },
    buttons: [{ t: 'Ёпиш', cls: 'ghost' }, { t: 'Нусха олиш', cls: 'pri', fn: async () => { await copyText(stmtText(cid)); return false; } }] });
}
function delRow(label, sub, onDel) { return { label, sub, onDel }; }
function dlgDelListGeneric(title, getRows, note) {
  const draw = r => {
    const rows = getRows();
    $('.mbody', r).innerHTML = (note ? `<p class="sm mut">${note}</p>` : '') + '<div class="dl">' + (rows.map((x, i) => `<div class="di"><div><b>${x.label}</b><div class="sm mut">${x.sub}</div></div><button class="btn ghost" data-di="${i}">Ўчириш</button></div>`).join('') || '<p class="mut">Ёзув йўқ.</p>') + '</div>';
    $$('[data-di]', r).forEach(b => {
      b.onclick = () => {
        if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Ростданми?'; b.className = 'btn red'; return; }
        rows[+b.dataset.di].onDel(); saveNow(); toast('Ўчирилди'); draw(r);
      };
    });
  };
  openModal({ title, body: '', buttons: [{ t: 'Ёпиш', cls: 'ghost' }], mount: draw });
}
function dlgDelList(cid) {
  dlgDelListGeneric('Ўчириш: ' + cname(cid), () => S.debts.filter(e => e.cid === cid).sort((a, b) => (b.d + b.id) > (a.d + a.id) ? 1 : -1).map(e =>
    delRow(e.k === 'm' ? `Гўшт қарзга: ${som(e.amt)}` : e.k === 'p' ? `Тўлов: ${som(e.amt)}` : 'Эслатма ёзуви', `${dlong(e.d)}${e.k === 'm' ? ' · ' + kgf(e.kg) + ' × ' + fmt(e.price) : ''}${e.note ? ' · ' + h(e.note) : ''}`, () => { S.debts = S.debts.filter(x => x !== e); })),
  'Энг янгиси тепада. Ўчириш учун икки марта босинг.' + (client(cid) && num(client(cid).oldDebt) ? ` Эски қарз (${som(client(cid).oldDebt)}) «Созламалар»да ўзгартирилади.` : ''));
}
function dlgSupDel() {
  dlgDelListGeneric('Ўчириш: ' + (S.supplier || 'етказиб берувчи'), () => [...S.sup].sort((a, b) => (b.d + b.id) > (a.d + a.id) ? 1 : -1).map(e =>
    delRow(num(e.kg) ? `Гўшт: ${kgf(e.kg)} × ${fmt(e.price)} = ${som(num(e.kg) * num(e.price))}` : `Тўлов: ${som(e.paid)}`, `${dlong(e.d)}${num(e.kg) && num(e.paid) ? ' · тўланди ' + som(e.paid) : ''}${e.src === 'credit' ? ' · қарзга' : ''}${e.note ? ' · ' + h(e.note) : ''}`, () => { S.sup = S.sup.filter(x => x !== e); })),
  'Энг янгиси тепада. Ўчириш учун икки марта босинг.');
}
function dlgSup(kind) {
  const isPay = kind === 'pay';
  openModal({ title: isPay ? 'Етказиб берувчига тўлов' : 'Қарзга гўшт олдим',
    body: `<p>Ҳозирги қарзингиз: <b>${som(supDebtNow())}</b></p>${isPay ? '<label>Неча пул бердингиз<input id="sA" inputmode="numeric" data-money placeholder="0"></label>' : `<div class="g2"><label>кг<input id="sK" inputmode="decimal" placeholder="0"></label><label>1 кг нархи<input id="sP" inputmode="numeric" data-money value="${fmt(S.rawPrice)}"></label></div>`}<label>Сана<input type="date" id="sD" value="${today()}"></label><label>Изоҳ<input id="sN" autocomplete="off"></label>`,
    buttons: [{ t: 'Бекор', cls: 'ghost' }, { t: 'Ёзиш', cls: 'pri', fn: (el, r) => {
      const d = $('#sD', r); if (!d.value) return bad(d, 'Санани танланг');
      const note = $('#sN', r).value.trim();
      if (isPay) { const a = $('#sA', r); if (!(num(a.value) > 0)) return bad(a, 'Тўлов суммасини ёзинг'); S.sup.push({ id: uid(), d: d.value, kg: 0, price: 0, paid: num(a.value), src: 'pay', note }); }
      else { const k = $('#sK', r), p = $('#sP', r); if (!(num(k.value) > 0)) return bad(k, 'Неча кг олганингизни ёзинг'); if (!(num(p.value) > 0)) return bad(p, '1 кг нархини ёзинг'); S.sup.push({ id: uid(), d: d.value, kg: num(k.value), price: num(p.value), paid: 0, src: 'credit', note }); }
      saveNow(); toast('Ёзилди'); return true;
    } }] });
}
function dlgSign(id, after) {
  const e = S.debts.find(x => x.id === id); if (!e) return;
  let drawn = false, ctx, cv;
  openModal({ title: 'Имзо: ' + cname(e.cid), body: `<p class="sm mut">${dshort(e.d)}, ${kgf(e.kg)} гўшт, ${som(e.amt)} қарзга. Мижоз шу ерга бармоғи билан имзо чексин.</p><canvas id="sig" class="sig"></canvas>`,
    mount: r => {
      cv = $('#sig', r);
      const w = Math.min(520, Math.round(cv.getBoundingClientRect().width) || 320);
      cv.width = w; cv.height = 200; ctx = cv.getContext('2d');
      const clear = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.strokeStyle = '#141210'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; drawn = false; };
      clear(); cv._clear = clear;
      let down = false, last = null;
      const pos = ev => { const b = cv.getBoundingClientRect(); return [(ev.clientX - b.left) * cv.width / b.width, (ev.clientY - b.top) * cv.height / b.height]; };
      cv.addEventListener('pointerdown', ev => { down = true; cv.setPointerCapture(ev.pointerId); last = pos(ev); ctx.beginPath(); ctx.arc(last[0], last[1], 1.2, 0, 7); ctx.fillStyle = '#141210'; ctx.fill(); });
      cv.addEventListener('pointermove', ev => { if (!down) return; const p = pos(ev); ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.5) drawn = true; last = p; });
      const up = () => { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    },
    buttons: [{ t: 'Тозалаш', cls: 'ghost', fn: () => { cv._clear(); return false; } }, { t: 'Имзони сақлаш', cls: 'pri', fn: () => {
      if (!drawn) return 'Имзо чекилмаган — мижоз оқ жойга бармоғи билан ёзсин';
      e.sig = cv.toDataURL('image/jpeg', 0.7); e.sigAt = Date.now(); saveNow(); toast('Имзо сақланди');
      if (after) { after(); return false; } return true;
    } }] });
}
function billText(e) {
  const L = ledger(e.cid);
  return `ЮК ХАТИ (ЧЕК)\n${S.firm}\nСана: ${dlong(e.d)}\nМижоз: ${cname(e.cid)}\nГўшт: ${kgf(e.kg)} × ${som(e.price)} = ${som(e.amt)}\nҚарзга: ${som(e.amt)}\nТўлаш куни: ${e.due ? dlong(e.due) : 'белгиланмаган'}${e.note ? '\nИзоҳ: ' + e.note : ''}\nЖами қарзи: ${som(L.total)}\nИмзо: ${e.sig ? 'олинди, ' + dlong(iso(new Date(e.sigAt))) + ' ' + hhmm(e.sigAt) : 'олинмаган'}`;
}
function dlgWaybill(id) {
  const e = S.debts.find(x => x.id === id); if (!e) return;
  const L = ledger(e.cid);
  const br = (a, b) => `<div class="br"><span>${a}</span><b>${b}</b></div>`;
  openModal({ title: 'Юк хати (чек)', body: `<div class="bill"><div style="text-align:center;font-weight:800;font-size:18px">${h(S.firm)}</div><div style="text-align:center" class="sm mut">Юк хати</div>${br('Сана', dlong(e.d))}${br('Мижоз', h(cname(e.cid)))}${br('Гўшт', kgf(e.kg) + ' × ' + som(e.price))}${br('Қарзга', som(e.amt))}${br('Тўлаш куни', e.due ? dlong(e.due) : 'белгиланмаган')}${e.note ? br('Изоҳ', h(e.note)) : ''}${br('Жами қарзи', som(L.total))}${e.sig ? `<img src="${e.sig}" alt="Мижоз имзоси"><div class="sm mut">Имзо: ${dlong(iso(new Date(e.sigAt)))}, ${hhmm(e.sigAt)}</div>` : '<p class="neg sm">Имзо ҳали олинмаган</p>'}</div>`,
    buttons: [{ t: e.sig ? 'Қайта имзо олиш' : 'Имзо олиш', cls: 'grn', fn: () => { dlgSign(id, () => dlgWaybill(id)); return false; } }, { t: 'Нусха олиш', cls: 'pri', fn: async () => { await copyText(billText(e)); return false; } }, { t: 'Ёпиш', cls: 'ghost' }] });
}
function dlgImport() {
  const pm = prevMon(today().slice(0, 7));
  let res = null;
  openModal({ title: 'Эски Эксел файлни юклаш', body: `<p class="sm mut">Эски жадвалдаги кунлик сотув, олинган гўшт ва берилган пул шу ойга ёзилади. Ҳаммаси нақд сотув деб олинади. Шу ойнинг аввалги кунлик ёзувлари алмашади.</p>
    <div class="g2"><label>Ой<select id="iM">${MONC.map((m, i) => `<option value="${pad(i + 1)}" ${pad(i + 1) === pm.slice(5, 7) ? 'selected' : ''}>${m}</option>`).join('')}</select></label><label>Йил<input id="iY" inputmode="numeric" value="${pm.slice(0, 4)}"></label></div>
    <label>Файл<input type="file" id="iF" accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"></label><div id="iRes"></div>`,
    buttons: [{ t: 'Ёпиш', cls: 'ghost' }, { t: 'Юклаш', cls: 'pri', id: 'iGo', fn: async (el, r) => {
      if (res) { UI.tab = 'rep'; return true; }
      const y = $('#iY', r), f = $('#iF', r);
      if (!/^20\d\d$/.test(y.value.trim())) return bad(y, 'Йилни тўғри ёзинг, масалан 2026');
      if (!f.files[0]) return bad(f, 'Эксел файлни танланг');
      if (typeof XLSX === 'undefined') return 'Эксел ўқувчи юкланмади';
      const ym = y.value.trim() + '-' + $('#iM', r).value;
      const wb = XLSX.read(await f.files[0].arrayBuffer(), { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: null });
      try { res = importRows(rows, ym); } catch (err) { return err.message || String(err); }
      UI.month = ym;
      $('#iRes', r).innerHTML = `<div class="alert info"><b>${monLabel(ym)} юкланди ✓</b><ul class="sec-list"><li>${res.days} кун ёзилди</li><li>Сотув: ${kgf(res.kg)}, ${som(res.sum)}</li><li>Олинган гўшт: ${kgf(res.inKg)}, берилган пул: ${som(res.paid)}</li><li>Мижозлар: ${res.clients.map(h).join(', ')}</li></ul>${res.notes.length ? `<b>Изоҳлар (кунга ёзилди, керак бўлса қарз ёки харажат қилиб киритинг):</b><ul class="sec-list">${res.notes.map(n => `<li>${dshort(n.d)}: ${h(n.t)}</li>`).join('')}</ul>` : ''}</div>`;
      el.textContent = 'Ҳисоботни кўриш';
      return false;
    } }] });
}
function doBackup() {
  saveNow();
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
  download('гўшт-ҳисоби-захира-' + today() + '.json', blob);
  S.lastBackup = Date.now(); saveNow(); toast('Захира файли сақланди'); render();
}
function dlgRestore(file) {
  file.text().then(txt => {
    let x; try { x = JSON.parse(txt); } catch (e) { x = null; }
    if (!x || !x.v || !Array.isArray(x.clients)) { openModal({ title: 'Захирадан тиклаш', body: '<p class="neg">Бу файл захира нусха эмас ёки бузилган.</p>', buttons: [{ t: 'Ёпиш', cls: 'ghost' }] }); return; }
    dlgConfirm('Захирадан тиклаш', `Файлда ${x.clients.length} мижоз, ${Object.keys(x.days || {}).length} кун, ${(x.debts || []).length} қарз ёзуви бор. Ҳозирги маълумот ўрнига шу ёзилади.`, 'Тиклаш', () => { S = Object.assign(blank(), x); saveNow(); toast('Тикланди'); });
  });
}
function loadSample() {
  const keep = S.lastBackup; S = blank(); S.lastBackup = keep; S.installHidden = true;
  const a = addClient('Марғилон дўкони', 170000), b = addClient('Макс', 168000), c = addClient('Абдуллажон', 172000);
  const t = today(); let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  S.sup.push({ id: uid(), d: addDays(t, -40), kg: 250, price: 84000, paid: 15000000, src: 'day', note: '' });
  S.sup.push({ id: uid(), d: addDays(t, -14), kg: 200, price: 86000, paid: 20000000, src: 'day', note: '' });
  for (let i = 38; i >= 0; i--) {
    const d = addDays(t, -i); if (parseD(d).getDay() === 0) continue;
    const day = ensureDay(d);
    day.sales[a.id] = { kg: Math.round(3 + rnd() * 5), price: 170000 };
    if (rnd() > 0.3) day.sales[b.id] = { kg: Math.round(2 + rnd() * 4), price: i === 5 ? 110000 : 168000 };
    if (i % 3 === 0) day.exp.push({ n: 'Бензин', a: 60000 });
    if (i % 10 === 0) day.exp.push({ n: 'Свет', a: 150000 });
  }
  S.debts.push({ id: uid(), cid: c.id, d: addDays(t, -12), k: 'm', kg: 6, price: 172000, amt: 1032000, due: addDays(t, -3), note: 'Жума куни тўлайман деди', sig: '', sigAt: 0 });
  S.debts.push({ id: uid(), cid: c.id, d: addDays(t, -5), k: 'p', kg: 0, price: 0, amt: 400000, due: '', note: '', sig: '', sigAt: 0 });
  S.debts.push({ id: uid(), cid: a.id, d: addDays(t, -2), k: 'm', kg: 4, price: 170000, amt: 680000, due: addDays(t, 4), note: '', sig: '', sigAt: 0 });
  S.debts.push({ id: uid(), cid: b.id, d: addDays(t, -1), k: 'm', kg: 3, price: 168000, amt: 504000, due: t, note: '', sig: '', sigAt: 0 });
  saveNow(); UI.date = t; UI.month = t.slice(0, 7);
}

/* ===== Эксел ҳисобот ===== */
function exportXlsx(m) {
  if (typeof XLSX === 'undefined') { toast('Эксел ёзувчи юкланмади'); return; }
  const C = compute(), a = monthAgg(C, m);
  const R = v => Math.round(v), K = v => Math.round(v * 100) / 100;
  const wb = XLSX.utils.book_new();
  const add = (name, aoa, cols) => { const ws = XLSX.utils.aoa_to_sheet(aoa); if (cols) ws['!cols'] = cols.map(w => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, name); };
  add('Ҳисобот', [[S.firm + ' — ' + monLabel(m)], [], ['Кўрсаткич', 'Қиймат'], ['Сотилди, кг', K(a.kg)], ['  нақд, кг', K(a.cashKg)], ['  қарзга, кг', K(a.debtKg)], ['Сотув, сўм', R(a.sales$)], ['Гўшт таннархи, сўм', R(a.cogs)], ['1 кг таннархи, сўм', R(a.kg ? a.cogs / a.kg : 0)], ['Харажатлар, сўм', R(a.exp)], ['Соф фойда, сўм', R(a.profit)], [], ['Пул қаерда?', ''], ['Қўлингизга тушган пул', R(a.cashIn)], ['Дўконлардаги қарз ўзгариши', R(a.dCD)], ['Омбордаги гўшт ўзгариши', R(a.dSV)], ['Етказиб берувчига қарз ўзгариши (айрилади)', R(-a.dSD)], ['= Соф фойда', R(a.profit)], [], ['Ой охирида', ''], ['Дўконлар қарзи', R(a.en.cd)], ['Етказиб берувчига қарз', R(a.en.sup)], ['Омборда, кг', K(a.en.stock)]], [44, 16]);
  add('Кунлар', [['Сана', 'Нақд сотув', 'Қарзга сотув', 'Сотилди, кг', 'Гўшт таннархи', 'Харажат', 'Фойда', 'Гўшт олинди, кг', 'Етказиб берувчига тўланди', 'Қарз тўловлари', 'Изоҳ'], ...a.days.map(r => [r.d, R(r.cash), R(r.debtS), K(r.cashKg + r.debtKg), R(r.cogs), R(r.exp), R(r.profit), K(r.buyKg), R(r.paid), R(r.pay), (S.days[r.d] || {}).note || ''])], [11, 12, 12, 10, 13, 10, 12, 12, 14, 12, 30]);
  add('Сотувлар', [['Сана', 'Мижоз', 'Тури', 'кг', '1 кг нархи', 'Сумма', 'Таннархи', 'Фойда'], ...a.sales.map(s => [s.d, cname(s.cid), s.t === 'n' ? 'Нақд' : 'Қарзга', K(s.kg), R(s.price), R(s.amt), R(s.cost), R(s.amt - s.cost)])], [11, 20, 8, 8, 11, 12, 12, 12]);
  add('Қарз тўловлари', [['Сана', 'Мижоз', 'Сумма', 'Изоҳ'], ...S.debts.filter(e => e.k === 'p' && e.d.startsWith(m)).sort((p, q) => p.d < q.d ? -1 : 1).map(e => [e.d, cname(e.cid), R(e.amt), e.note || ''])], [11, 20, 12, 30]);
  const byC = {}; a.sales.forEach(s => { const x = byC[s.cid] || (byC[s.cid] = [0, 0, 0]); x[0] += s.kg; x[1] += s.amt; x[2] += s.amt - s.cost; });
  add('Мижозлар', [['Мижоз', '1 кг нархи', 'Сотилди, кг', 'Сумма', 'Фойда', 'Ҳозирги қарз'], ...S.clients.map(c => { const x = byC[c.id] || [0, 0, 0]; return [c.name, R(c.price), K(x[0]), R(x[1]), R(x[2]), R(C.cd[c.id] || 0)]; })], [20, 11, 11, 12, 12, 13]);
  const ex = []; a.days.forEach(r => ((S.days[r.d] || {}).exp || []).forEach(x => ex.push([r.d, x.n || '', R(num(x.a))])));
  add('Харажатлар', [['Сана', 'Номи', 'Сумма'], ...ex], [11, 20, 12]);
  add('Гўшт олинди', [['Сана', 'кг', '1 кг нархи', 'Сумма', 'Тўланди', 'Изоҳ'], ...S.sup.filter(e => e.d.startsWith(m)).sort((p, q) => p.d < q.d ? -1 : 1).map(e => [e.d, K(num(e.kg)), R(num(e.price)), R(num(e.kg) * num(e.price)), R(num(e.paid)), e.note || ''])], [11, 8, 11, 13, 13, 30]);
  XLSX.writeFile(wb, 'Ҳисобот-' + m + '.xlsx');
  toast('Эксел файл юклаб олинди');
}

/* ===== Бошлаш ===== */
function boot() {
  $$('.tab').forEach(b => { b.dataset.act = 'tab'; });
  render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.App = { get S() { return S; }, compute, monthAgg, ledger, translit, importRows, UI, render, snap };
boot();
