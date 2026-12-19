(function (root) {
  'use strict';
  const plans = Object.freeze({ start: { name: 'انطلاقة', price: 0, offers: 0 },
    growth: { name: 'نمو', price: 4900, offers: 3 }, pro: { name: 'احتراف', price: 9900, offers: 10 } });
  const normalize = code => String(code ?? '').trim().toUpperCase();
  function quote({ total, code, profile, orders, today }) {
    if (!Number.isSafeInteger(total) || total < 0) throw new RangeError('Invalid amount');
    const key = normalize(code);
    if (!key) return { discount: 0, payable: total };
    if (profile.status !== 'active' || !plans[profile.plan]?.offers) return { error: 'plan' };
    const offer = profile.offers.find(item => item.code === key);
    if (!offer || !offer.enabled || offer.until < today) return { error: 'unavailable' };
    if (total < offer.min) return { error: 'minimum' };
    const uses = orders.filter(order => order.promotion?.code === key && order.status !== 'cancelled').length;
    if (uses >= offer.limit) return { error: 'limit' };
    const discount = Math.floor(total * offer.percent / 100);
    if (!discount) return { error: 'minimum' };
    return { discount, payable: total - discount, code: key };
  }
  const api = { plans, quote, normalize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TalabatiCommercial = api;
})(globalThis);
