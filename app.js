/* KcalForm website. The calculator follows PlanEngine.swift (starting estimate, before any logged data).
   A rule changed in the app must be changed here too. Nothing is stored or sent. */

// When the app is live, paste its App Store link here. The "coming soon" text becomes a link.
const APP_STORE_URL = '';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
const r5 = x => Math.round(x / 5) * 5, r10 = x => Math.round(x / 10) * 10;

/* ---------- Plan (pure) ---------- */
function plan(p) {
  const { kg, cm } = p, h2 = (cm / 100) ** 2, bmi = kg / h2;
  const bmr = 10 * kg + 6.25 * cm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const base = p.base ?? bmr * p.steps;                                   // everyday expenditure, no training
  // Personal minimum (app 1.87, rule 7.3): BMI < 25 → max(sex floor, BMR); BMI 25–29.9 / ≥ 30 → the minimum leaves
  // room for a deficit of at least 500 / 750 kcal a day (AHA/ACC/TOS 2013): max(sex floor, min(BMR, base − 500 / 750)).
  // The app also keeps a 0.5 BMI step back before leaving a tier (average-weight history); the calculator has one weight.
  const guaranteed = bmi >= 30 ? 750 : bmi >= 25 ? 500 : 0;
  const restMin = r10(Math.max(p.sex === 'male' ? 1500 : 1200, guaranteed ? Math.min(bmr, base - guaranteed) : bmr));
  const burn = t => t === 'strength' ? p.ks : t === 'cardio' ? p.kc : 0;
  const avgEx = p.week.reduce((s, t) => s + burn(t), 0) / 7;
  let delta = 0;
  if (p.goal === 'lose') delta = -clamp(kg * p.rate / 100 * 7700 / 7, 100, 1000);
  if (p.goal === 'gain') delta = Math.min(kg * { b: .5, i: .35, a: .2 }[p.exp] / 100 * 7700 / 7, .2 * base);
  const maxRate = (Math.max(0, base - restMin) + avgEx / 2) * 7 / 7700 / kg * 100;

  const macros = k => {
    const w = bmi >= 30 ? 25 * h2 : kg;
    let g = p.goal === 'lose' ? (p.exp === 'b' ? 1.8 : 2.2) : p.goal === 'maintain' ? (p.week.includes('strength') ? 1.8 : 1.4) : p.exp === 'a' ? 2 : 1.8;
    if (p.kidney) g = .8;
    const P = r5(p.prot ?? g * w), carbs = F => Math.floor((k - P * 4 - F * 9) / 20) * 5;
    let F = r5(k * (p.goal === 'maintain' ? .3 : .25) / 9), C = carbs(F);
    if (C < 0) { F = r5(k * .2 / 9); C = Math.max(0, carbs(F)); }
    while (C > 0 && P * 4 + C * 4 + F * 9 > k + 5) C -= 5;
    return { P, C, F };
  };
  const days = p.week.map(t => {
    const ex = burn(t), k = Math.max(r10(restMin + ex / 2), r10(base + delta + ex));
    return { type: t, k, ...macros(k) };
  });
  let etaDays = null;
  if (p.goal === 'lose' && p.target && p.target < kg) {
    const r = Math.min(p.rate, maxRate) / 100;
    if (r > .0005) { const w = Math.log(p.target / kg) / Math.log(1 - r) * 1.08; if (w < 520) etaDays = Math.ceil(w * 7); }
  }
  return { bmi, bmr, base, restMin, delta, maxRate, avgEx, days, etaDays, capped: p.goal === 'lose' && base + delta < restMin,
           minW: 18.5 * h2, avg: days.reduce((s, d) => s + d.k, 0) / 7 };
}
if (typeof module !== 'undefined') module.exports = { plan };

/* ---------- Page ---------- */
if (typeof document !== 'undefined') (() => {
  const LANGS = ['en', 'ro', 'de', 'fr', 'es', 'ru'];
  const en = {}; $$('[data-t]').forEach(e => en[e.dataset.t] = e.textContent);
  en.strip = $('[data-al]').getAttribute('aria-label'); en.alt_today = $('[data-alt]').alt; en.title = document.title;
  let lang = 'en', units = 'm', sel = 0, last = null;
  const week = ['strength', 'rest', 'strength', 'rest', 'strength', 'cardio', 'rest'];

  const tr = (k, ...a) => {
    const i = LANGS.indexOf(lang);
    let s = DYN[k] ? DYN[k][i] : lang === 'en' ? en[k] : STATIC[k][i - 1];
    a.forEach((v, n) => s = s.replace('{' + n + '}', v));
    return s;
  };
  const nf = (x, d = 0) => new Intl.NumberFormat(lang, { maximumFractionDigits: d, useGrouping: 'always' }).format(x);
  const day = (i, w) => new Intl.DateTimeFormat(lang, { weekday: w, timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i)));
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const num = id => { const v = $(id).value.trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; };
  const LB = .45359237, kgOf = v => units === 'm' ? v : v * LB;
  const weightText = kg => units === 'm' ? nf(kg, 1) + ' kg' : nf(kg / LB, 0) + ' lb';
  const radio = n => $(`[name=${n}]:checked`).value;

  function setLang(l, push) {
    lang = LANGS.includes(l) ? l : 'en';
    document.documentElement.lang = lang; $('#lang').value = lang;
    document.title = tr('title');
    $$('[data-t]').forEach(e => e.textContent = tr(e.dataset.t));
    $('[data-al]').setAttribute('aria-label', tr('strip')); $('[data-alt]').alt = tr('alt_today');
    $$('.strip figure').forEach(f => f.querySelector('img').alt = f.querySelector('b').textContent);
    $$('[data-n]').forEach(e => e.textContent = nf(+e.dataset.n, 2) + (['de', 'fr', 'ru', 'es'].includes(lang) ? ' %' : '%'));
    $$('[data-store]').forEach(e => {
      if (!APP_STORE_URL) return;
      if (e.tagName !== 'A') { const a = document.createElement('a'); a.className = e.className; a.dataset.store = ''; a.href = APP_STORE_URL; e.replaceWith(a); e = a; }
      e.textContent = tr('store');
    });
    if (push) { const u = new URL(location); lang === 'en' ? u.searchParams.set('lang', 'en') : u.searchParams.set('lang', lang); history.replaceState(null, '', u); }
    drawDays(); update();
  }

  function drawDays() {
    const box = $('#days');
    if (!box.children.length) week.forEach((_, i) => {
      const b = document.createElement('button'); b.type = 'button';
      b.onclick = () => { const o = ['strength', 'cardio', 'rest']; week[i] = o[(o.indexOf(week[i]) + 1) % 3]; sel = i; drawDays(); update(); };
      box.append(b);
    });
    [...box.children].forEach((b, i) => {
      b.className = week[i]; b.innerHTML = '<b></b><span></span>';
      b.firstChild.textContent = cap(day(i, 'short').replace('.', '')); b.lastChild.textContent = tr(week[i]);
      b.setAttribute('aria-label', `${day(i, 'long')}: ${tr(week[i])}`);
    });
  }

  function problem(p) {
    if (isNaN(p.age) || isNaN(p.cm) || isNaN(p.kg) || isNaN(p.ks) || isNaN(p.kc)) return tr('m_fill');
    if (p.age < 18) return tr('m_adult');
    if (p.age > 100 || p.cm <= 120 || p.cm >= 230 || p.kg <= 35 || p.kg >= 300 || p.ks > 1500 || p.kc > 1500) return tr('m_range');
    if ($('#preg').checked || $('#ed').checked) return tr('m_journal');
    if ($('#dia').checked && !$('#doc').checked) return tr('m_doctor');
    const bmi = p.kg / (p.cm / 100) ** 2;
    if (p.goal === 'lose' && bmi < 18.5) return tr('m_low');
    if (p.goal === 'gain' && bmi >= 30) return tr('m_high');
    if (p.goal === 'gain' && p.week.filter(t => t === 'strength').length < 3) return tr('m_three');
    if (p.goal === 'lose' && $('#target').value.trim()) {
      const min = 18.5 * (p.cm / 100) ** 2;
      if (!(p.target >= min)) return tr('m_target', weightText(Math.ceil(min * 10) / 10));
      if (p.target >= p.kg) return tr('m_target2');
    }
    return null;
  }

  function update() {
    $('#docBox').hidden = !$('#dia').checked;
    const p = { sex: radio('sex'), age: num('#age'), cm: units === 'm' ? num('#cm') : num('#ft') * 30.48 + ($('#inch').value.trim() ? num('#inch') : 0) * 2.54,
      kg: kgOf(num('#weight')), goal: radio('goal'), rate: +radio('rate'), target: kgOf(num('#target')), steps: +$('#steps').value,
      exp: $('#exp').value, week: [...week], ks: num('#ks'), kc: num('#kc'), kidney: $('#kid').checked };
    $('#loseBox').hidden = p.goal !== 'lose';
    const m = problem(p);
    $('#msg').hidden = !m; $('#out').hidden = !!m;
    if (m) { $('#msg').textContent = m; last = null; return; }
    const r = last = plan(p), d = r.days[sel];
    $('#rDay').textContent = `${cap(day(sel, 'long'))}, ${tr(d.type).toLowerCase()}`;
    $('#rK').textContent = nf(d.k);
    $('#mP').textContent = nf(d.P) + ' g'; $('#mC').textContent = nf(d.C) + ' g'; $('#mF').textContent = nf(d.F) + ' g';
    const box = $('#bars'), max = Math.max(...r.days.map(x => x.k));
    if (!box.children.length) week.forEach((_, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<div class="col"><i></i></div><span></span>';
      b.onclick = () => { sel = i; update(); }; box.append(b);
    });
    [...box.children].forEach((b, i) => {
      const x = r.days[i]; b.className = x.type; b.setAttribute('aria-pressed', i === sel);
      b.setAttribute('aria-label', `${day(i, 'long')}: ${nf(x.k)} kcal`);
      b.querySelector('i').style.height = x.k / max * 100 + '%';
      b.querySelector('span').textContent = cap(day(i, 'short').replace('.', ''));
    });
    const rows = [[tr('avg'), nf(r10(r.avg)) + ' kcal'], [tr('bmr'), nf(r.bmr) + ' kcal'], [tr('base'), nf(r.base) + ' kcal']];
    if (p.goal === 'lose') rows.push([tr('deficit'), '−' + nf(-r.delta) + ' kcal']);
    if (p.goal === 'gain') rows.push([tr('surplus'), '+' + nf(r.delta) + ' kcal']);
    rows.push([tr('min'), nf(r.restMin) + ' kcal']);
    if (r.etaDays) rows.push([tr('eta', weightText(p.target)), new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(Date.now() + r.etaDays * 864e5)]);
    $('#kv').replaceChildren(...rows.map(([k, v]) => { const e = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; e.append(a, b); return e; }));
    const notes = [];
    if (r.capped) notes.push(tr('n_cap', nf(Math.min(p.rate, r.maxRate), 2)));
    if (p.kidney) notes.push(tr('n_kid'));
    $('#note').hidden = !notes.length; $('#note').textContent = notes.join(' ');
    $('#copy').textContent = tr('copy');
  }

  $('#copy').onclick = async () => {
    if (!last) return;
    const t = ['KcalForm', ...last.days.map((d, i) => `${cap(day(i, 'long'))} (${tr(d.type).toLowerCase()}): ${nf(d.k)} kcal, ${tr('protein')} ${d.P} g, ${tr('carbs')} ${d.C} g, ${tr('fat')} ${d.F} g`), 'https://kcalform.com'].join('\n');
    let ok = true;
    try { await navigator.clipboard.writeText(t); }
    catch { // older browsers, or the page opened without https
      const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove();
    }
    $('#copy').textContent = tr(ok ? 'copied' : 'copyfail');
  };
  $('#form').addEventListener('submit', e => e.preventDefault());
  $('#form').addEventListener('input', e => {
    if (e.target.name === 'units' && radio('units') !== units) {
      const to = radio('units'), f = to === 'i' ? 1 / LB : LB, put = (id, v) => $(id).value = isNaN(v) ? '' : +v.toFixed(1);
      ['#weight', '#target'].forEach(id => put(id, num(id) * f));
      if (to === 'i') { const t = num('#cm') / 2.54; let ft = Math.floor(t / 12), i = +(t - ft * 12).toFixed(1); if (i >= 12) { ft++; i = 0; } put('#ft', ft); put('#inch', i); }
      else put('#cm', num('#ft') * 30.48 + (num('#inch') || 0) * 2.54);
      units = to; $('.metric').hidden = to === 'i'; $('.imperial').hidden = to === 'm';
      $$('.wu').forEach(e => e.textContent = to === 'i' ? 'lb' : 'kg');
    }
    update();
  });
  $('#lang').onchange = e => setLang(e.target.value, true);
  setLang(new URLSearchParams(location.search).get('lang') || (navigator.languages || ['en']).map(l => l.slice(0, 2)).find(l => LANGS.includes(l)));
})();
