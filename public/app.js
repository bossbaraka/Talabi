'use strict';
const $ = id => document.getElementById(id);
const key = 'talabati-demo-v1';
const fresh = () => ({ companies: [{ id: 'sample', name: 'شركة المسار التجريبية', hub: { lat: 31.5, lon: 34.45 }, capacity: 4, available: true }], orders: [], inquiries: [] });
let data;
try { data = JSON.parse(localStorage.getItem(key)) ?? fresh(); } catch { data = fresh(); }
data.audit ??= [];
data.business ??= { name: 'متجري', plan: 'start', status: 'active', offers: [] };
const commercial = globalThis.TalabatiCommercial;
function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
$('workspace-profile').elements.name.value = data.business.name;
$('offer-form').elements.until.min = today();
const money = amount => new Intl.NumberFormat('ar-PS', { style: 'currency', currency: 'ILS' }).format((amount ?? 0) / 100);
function audit(text) { data.audit.unshift({ text, at: Date.now() }); data.audit.length = Math.min(data.audit.length, 100); }
const notify = text => { $('notice').textContent = text; };
function save() {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch { notify('تعذّر الحفظ المحلي؛ ستبقى البيانات حتى إغلاق الصفحة.'); }
  render();
}
function show(view) {
  for (const button of document.querySelectorAll('[data-view]')) {
    const selected = button.dataset.view === view;
    $(button.dataset.view).hidden = !selected;
    button.setAttribute('aria-pressed', selected);
  }
}
for (const button of document.querySelectorAll('[data-view]')) button.onclick = () => { show(button.dataset.view); $('workspace').scrollIntoView(); };
const fields = form => Object.fromEntries(new FormData(form));
const active = id => data.orders.filter(o => o.company === id && ['assigned', 'moving', 'exception'].includes(o.status)).length;
const byId = id => data.companies.find(c => c.id === id);
const name = id => byId(id)?.name ?? 'لا توجد شركة';
const statuses = { queued: 'بانتظار الترشيح', offered: 'أُرسل العرض', accepted: 'قبلت الشركة', assigned: 'عُيّن السائق', moving: 'في الطريق', delivered: 'تم التسليم', unmatched: 'لا توجد شركة مناسبة', cancelled: 'أُلغي الطلب', exception: 'تعذّر التسليم' };
function element(tag, text) { const node = document.createElement(tag); if (text) node.textContent = text; return node; }
function action(parent, text, callback) { const b = element('button', text); b.type = 'button'; b.onclick = callback; parent.append(b); }
async function recommend(o) {
  if (o.status !== 'queued' || pending.has(o.id)) return;
  pending.add(o.id);
  try {
    const companies = data.companies.filter(c => !o.excluded.includes(c.id)).map(c => ({ ...c, activeJobs: active(c.id) }));
    const response = await fetch('/demo/rank', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pickup: o.pickup, dropoff: o.dropoff, companies }) });
    if (!response.ok) throw new Error('Ranking unavailable');
    const ranked = await response.json();
    if (o.status !== 'queued') return;
    [o.company] = ranked;
    o.status = o.company ? 'offered' : 'unmatched';
    o.deadline = o.company ? Date.now() + 120000 : null;
    audit(o.company ? `عرض جديد لشركة ${name(o.company)}` : 'انتهى البحث دون شركة مؤهلة');
    notify(o.company ? `عرض جديد في صندوق ${name(o.company)}` : 'لا توجد شركة متاحة تغطي العنوانين.');
  } catch { notify('حُفظ الطلب محلياً. أعد المحاولة عند عودة الاتصال.'); }
  finally { pending.delete(o.id); save(); }
}
const pending = new Set();
function next(o) { audit(`إعادة ترشيح بعد انتهاء أو رفض عرض ${name(o.company)}`); o.excluded.push(o.company); o.company = null; o.deadline = null; o.status = 'queued'; save(); void recommend(o); }
$('order').onsubmit = event => {
  event.preventDefault(); const f = fields(event.currentTarget);
  if (f.promo.trim() && f.source !== 'store') return notify('قسائم هذه المساحة متاحة لطلبات المتجر فقط.');
  const original = Math.round(Number(f.cod) * 100);
  const quote = commercial.quote({ total: original, code: f.promo, profile: data.business,
    orders: data.orders, today: today() });
  if (quote.error) return notify({ plan: 'الباقة الحالية لا تسمح بتطبيق القسائم.',
    unavailable: 'الرمز غير متاح أو انتهت صلاحيته.', minimum: 'المبلغ لا يكفي لتطبيق الخصم.',
    limit: 'استُنفد عدد استخدامات القسيمة.' }[quote.error]);
  if (quote.code && !window.confirm(`الخصم ${money(quote.discount)}، والتحصيل بعده ${money(quote.payable)}. تأكيد الطلب؟`)) return;
  const o = { id: crypto.randomUUID(), pickup: { lat: +f.plat, lon: +f.plon }, dropoff: { lat: +f.dlat, lon: +f.dlon }, from: [f.pickup, f.pickupDescription], to: [f.dropoff, f.dropoffDescription], source: f.source, codMinor: quote.payable, promotion: quote.code ? { code: quote.code, discount: quote.discount, original } : null, excluded: [], status: 'queued' };
  data.orders.unshift(o); audit('أُنشئ طلب توصيل'); save(); show('orders'); event.currentTarget.reset(); void recommend(o);
};
$('company').onsubmit = event => {
  event.preventDefault(); if (data.companies.length >= 100) { notify('بلغت التجربة الحد الأقصى للشركات.'); return; }
  const f = fields(event.currentTarget); if (!f.name.trim()) return;
  data.companies.push({ id: crypto.randomUUID(), name: f.name.trim(), hub: { lat: +f.lat, lon: +f.lon }, capacity: +f.capacity, available: true });
  audit('أُضيفت شركة إلى الدليل'); save(); event.currentTarget.reset(); notify('أُضيفت الشركة إلى الدليل المحلي.');
};
function diagram(o) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 300 90'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'مخطط محاكاة لمسار السائق، وليس خريطة جغرافية');
  const add = (type, attrs) => { const node = document.createElementNS(svg.namespaceURI, type); for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v); svg.append(node); };
  add('path', { d: 'M25 65 L275 25', stroke: '#67998c', 'stroke-width': 4 });
  for (const [cx, cy] of [[25, 65], [275, 25]]) add('circle', { cx, cy, r: 6, fill: '#317a68' });
  const progress = Math.max(0, Math.min(1, (Date.now() - o.started) / 60000));
  add('circle', { cx: 25 + 250 * progress, cy: 65 - 40 * progress, r: 9, fill: '#d8662d' });
  return svg;
}
function render() {
  $('directory').replaceChildren(); $('list').replaceChildren(); $('inquiries').replaceChildren();
  for (const c of data.companies) {
    const card = element('article'); card.append(element('h3', c.name), element('p', c.available ? 'متاحة لاستقبال الطلبات' : 'غير متاحة'));
    action(card, c.available ? 'إيقاف التوفر' : 'تفعيل التوفر', () => { c.available = !c.available; save(); });
    const form = element('form'); const label = element('label', 'رسالة من المتجر إلى الشركة');
    const input = element('input'); input.required = true; input.maxLength = 240; label.append(input);
    form.append(label, element('button', 'إرسال استفسار تجريبي')); form.onsubmit = e => { e.preventDefault(); if (!input.value.trim()) return; data.inquiries.unshift({ company: c.id, text: input.value.trim() }); save(); notify('ظهر الاستفسار في صندوق الشركة التجريبي.'); }; card.append(form);
    $('directory').append(card);
  }
  for (const inquiry of data.inquiries) $('inquiries').append(element('p', `${name(inquiry.company)}: ${inquiry.text}`));
  if (!data.orders.length) $('list').append(element('p', 'لا توجد طلبات حتى الآن.'));
  for (const o of data.orders) {
    const card = element('article'); card.append(element('h3', `${o.source === 'store' ? 'طلب متجر' : 'طلب عميل'} · ${statuses[o.status]}`), element('p', `${o.from.join('، ')} ← ${o.to.join('، ')}`));
    if (o.company) card.append(element('p', name(o.company)));
    card.append(element('p', `التحصيل عند التسليم: ${money(o.codMinor)}`));
    if (o.promotion) card.append(element('p', `القسيمة ${o.promotion.code} · خصم ${money(o.promotion.discount)}`));
    if (o.driver) card.append(element('p', `السائق: ${o.driver}`));
    if (['queued', 'unmatched', 'offered', 'accepted', 'assigned', 'exception'].includes(o.status)) {
      action(card, 'إلغاء الطلب', () => {
        if (!window.confirm('هل تريد إلغاء طلب التوصيل؟')) return;
        o.status = 'cancelled'; o.deadline = null; delete o.started;
        audit('أُلغي طلب توصيل'); save();
      });
    }
    if (o.status === 'queued' || o.status === 'unmatched') action(card, 'إعادة الترشيح', () => { o.status = 'queued'; void recommend(o); });
    if (o.status === 'offered') {
      action(card, 'قبول العرض باسم الشركة', () => { if (Date.now() >= o.deadline || !byId(o.company)?.available) return next(o); o.status = 'accepted'; audit('قبلت الشركة عرض التوصيل'); save(); });
      action(card, 'رفض العرض وترشيح التالية', () => next(o));
    }
    if (o.status === 'accepted') {
      const form = element('form'); const label = element('label', 'اسم السائق التجريبي');
      const input = element('input'); input.required = true; input.maxLength = 80; label.append(input);
      form.append(label, element('button', 'إسناد الطلب للسائق'));
      form.onsubmit = e => {
        e.preventDefault();
        if (!input.value.trim()) return;
        if (active(o.company) >= byId(o.company).capacity) return notify('سعة الشركة ممتلئة.');
        o.driver = input.value.trim(); o.status = 'assigned'; audit('أُسند الطلب لسائق'); save();
      }; card.append(form);
    }
    if (['assigned', 'exception'].includes(o.status)) action(card, o.status === 'exception' ? 'استئناف الرحلة' : 'بدء الرحلة التجريبية', () => {
      o.status = 'moving'; o.started = Date.now(); audit('بدأت أو استؤنفت رحلة التوصيل'); save();
    });
    if (o.status === 'moving') {
      const track = element('div'); track.dataset.track = o.id; track.append(diagram(o));
      card.append(element('p', 'محاكاة المسار · لا تُجمع بيانات GPS'), track);
      action(card, 'الإبلاغ عن تعذّر التسليم', () => { o.status = 'exception'; delete o.started; audit('توقفت الرحلة بسبب تعذّر التسليم'); save(); });
      action(card, 'تأكيد التسليم', () => {
        if (o.codMinor > 0 && !window.confirm(`هل تم تحصيل ${money(o.codMinor)} من العميل؟`)) return;
        o.status = 'delivered'; delete o.started; audit('تأكد تسليم الطلب'); save();
      });
    }
    $('list').append(card);
  }
  renderOperations();
  renderBusiness();
}
function renderOperations() {
  const delivered = data.orders.filter(o => o.status === 'delivered');
  const open = delivered.filter(o => o.codMinor > 0 && !o.settledAt);
  $('metrics').replaceChildren(); $('settlements').replaceChildren(); $('audit').replaceChildren();
  for (const [title, value] of [['إجمالي الطلبات', data.orders.length], ['الطلبات المسلّمة', delivered.length], ['النقد بانتظار التسوية', money(open.reduce((total, o) => total + o.codMinor, 0))]]) {
    const metric = element('article'); metric.append(element('small', title), element('strong', String(value))); $('metrics').append(metric);
  }
  if (!open.length) $('settlements').append(element('p', 'لا توجد تحصيلات بانتظار التسوية.'));
  for (const o of open) {
    const card = element('article'); card.append(element('p', `${name(o.company)} · ${money(o.codMinor)}`));
    action(card, 'تسجيل التسوية النقدية', () => {
      if (!window.confirm('هل استُلم المبلغ من جهة التوصيل؟')) return;
      o.settledAt = Date.now(); audit(`سُجّلت تسوية نقدية بقيمة ${money(o.codMinor)}`); save();
    }); $('settlements').append(card);
  }
  if (!data.audit.length) $('audit').append(element('p', 'لا يوجد نشاط مسجّل بعد.'));
  const list = element('ol');
  for (const entry of data.audit.slice(0, 20)) list.append(element('li', `${new Date(entry.at).toLocaleString('ar-PS')} — ${entry.text}`));
  $('audit').append(list);
}
$('workspace-profile').onsubmit = event => {
  event.preventDefault(); const value = fields(event.currentTarget).name.trim();
  if (!value) return;
  data.business.name = value; audit('تغيّر اسم مساحة المتجر'); save(); notify('حُفظ اسم المتجر.');
};
$('offer-form').onsubmit = event => {
  event.preventDefault(); const f = fields(event.currentTarget);
  const business = data.business; const code = commercial.normalize(f.code);
  const count = business.offers.filter(o => o.enabled && o.until >= today()).length;
  if (count >= commercial.plans[business.plan].offers) return notify('بلغت الحد الأقصى للعروض النشطة في الباقة.');
  if (!/^[A-Z0-9]{3,16}$/.test(code) || f.until < today()) return notify('تحقق من الرمز وتاريخ الصلاحية.');
  if (business.offers.some(o => o.code === code)) return notify('هذا الرمز مستخدم مسبقاً.');
  business.offers.unshift({ code, percent: +f.percent, min: Math.round(+f.min * 100), until: f.until, limit: +f.limit, enabled: true });
  audit(`أُنشئت قسيمة ${code}`); event.currentTarget.reset(); save(); notify('أُنشئت القسيمة. جرّبها في طلب متجر.');
};
function renderBusiness() {
  const b = data.business;
  const count = b.offers.filter(o => o.enabled && o.until >= today()).length;
  const quota = commercial.plans[b.plan].offers;
  $('business-status').textContent = `${b.name} · باقة ${commercial.plans[b.plan].name} · مفعّلة تجريبياً`;
  $('offer-quota').textContent = `العروض النشطة: ${count} من ${quota}.`;
  $('offer-form').hidden = quota === 0;
  $('plans').replaceChildren(); $('offers').replaceChildren();
  for (const [key, plan] of Object.entries(commercial.plans)) {
    const card = element('article'); card.append(element('strong', plan.name), element('p', `${money(plan.price)} شهرياً (سعر تجريبي)`), element('p', `العروض النشطة: ${plan.offers}`));
    if (b.plan === key) card.append(element('b', 'الباقة الحالية'));
    else action(card, 'اختيار تجريبي', () => {
      if (count > plan.offers) return notify('أوقف بعض العروض النشطة قبل الانتقال إلى هذه الباقة.');
      b.plan = key; audit(`تغيّرت الباقة التجريبية إلى ${plan.name}`); save(); notify('تم تغيير الباقة من دون تحصيل أي مبلغ.');
    });
    $('plans').append(card);
  }
  for (const offer of b.offers) {
    const card = element('article'); const used = data.orders.filter(o => o.promotion?.code === offer.code && o.status !== 'cancelled').length;
    const expired = offer.until < today();
    card.append(element('h3', offer.code), element('p', `خصم ${offer.percent}٪ · الحد الأدنى ${money(offer.min)} · ${used} / ${offer.limit} استخدام`),
      element('p', `${expired ? 'منتهٍ' : offer.enabled ? 'مفعّل' : 'متوقف'} · حتى ${offer.until}`));
    if (!expired) action(card, offer.enabled ? 'إيقاف القسيمة' : 'تفعيل القسيمة', () => {
      if (!offer.enabled && count >= quota) return notify('لا مساحة لقسيمة إضافية في الباقة الحالية.');
      offer.enabled = !offer.enabled; audit(`تغيّرت حالة القسيمة ${offer.code}`); save();
    });
    $('offers').append(card);
  }
}
function resume() { for (const o of data.orders) if (o.status === 'queued') void recommend(o); }
window.addEventListener('online', resume);
setInterval(() => {
  for (const o of data.orders) {
    if (o.status === 'offered' && Date.now() >= o.deadline) next(o);
    if (o.status === 'moving') { const node = document.querySelector(`[data-track="${CSS.escape(o.id)}"]`); if (node) node.replaceChildren(diagram(o)); }
  }
}, 1000);
render(); if (navigator.onLine) resume();
