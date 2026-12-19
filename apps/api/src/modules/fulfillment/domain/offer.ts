export type Offer = Readonly<{
  id: string;
  requestId: string;
  companyId: string;
  expiresAtMs: number;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'REVOKED';
}>;
export type Decision = 'ACCEPT' | 'DECLINE';
export type OfferResult =
  | { ok: true; offer: Offer }
  | { ok: false; code: 'NOT_FOUND' | 'EXPIRED' | 'NOT_PENDING' | 'ALREADY_AWARDED' };

/** Caller must authorize the company actor and serialize decisions per delivery request. */
export function decideOffer(
  offer: Offer,
  companyId: string,
  decision: Decision,
  nowMs: number,
  awarded: boolean,
): OfferResult {
  if (!Number.isSafeInteger(nowMs)) throw new RangeError('Invalid clock value');
  if (offer.companyId !== companyId) return { ok: false, code: 'NOT_FOUND' };
  if (offer.status === 'EXPIRED') return { ok: false, code: 'EXPIRED' };
  if (offer.status !== 'PENDING') return { ok: false, code: 'NOT_PENDING' };
  if (nowMs >= offer.expiresAtMs) return { ok: false, code: 'EXPIRED' };
  if (awarded) return { ok: false, code: 'ALREADY_AWARDED' };
  return { ok: true, offer: { ...offer, status: decision === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED' } };
}
