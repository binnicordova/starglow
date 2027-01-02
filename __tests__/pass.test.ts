import {
  PASS_AUTO_OFFER_MAX_DISMISSALS,
  PASS_OFFER_MILESTONES,
  PASS_PRODUCT_ID,
  PASS_UNLOCKS,
} from '../src/config/monetization';
import { customRuleLimit, ownsPass, shouldAutoOffer, shouldShowOfferCard, themeFor } from '../src/domain/pass';

const base = {
  passOwned: false,
  stars: 7,
  todayComplete: true,
  lastOfferDay: null,
  today: '2027-01-03',
  milestones: PASS_OFFER_MILESTONES,
};

describe('Starglow Pass', () => {
  it('uses the planned product', () => {
    expect(PASS_PRODUCT_ID).toBe('starglow_pass');
    expect(PASS_UNLOCKS.map((u) => u.title)).toHaveLength(5);
  });

  it('never offers before the first star or to owners', () => {
    expect(shouldAutoOffer({ ...base, stars: 0 })).toBe(false);
    expect(shouldAutoOffer({ ...base, passOwned: true })).toBe(false);
    expect(shouldAutoOffer({ ...base, todayComplete: false })).toBe(false);
  });

  it('offers at most once a day, on milestones only', () => {
    expect(shouldAutoOffer(base)).toBe(true);
    expect(shouldAutoOffer({ ...base, lastOfferDay: '2027-01-03' })).toBe(false);
    expect(shouldAutoOffer({ ...base, stars: 4 })).toBe(false);
    expect(shouldAutoOffer({ ...base, stars: 70 })).toBe(true);
    expect([...PASS_OFFER_MILESTONES]).toEqual([7, 70]);
  });

  it('stops automatic offers after 2 dismissals', () => {
    const capped = { ...base, maxDismissals: PASS_AUTO_OFFER_MAX_DISMISSALS };
    expect(shouldAutoOffer({ ...capped, dismissals: 1 })).toBe(true);
    expect(shouldAutoOffer({ ...capped, dismissals: 2 })).toBe(false);
  });

  it('falls back to the free theme without the Pass', () => {
    expect(themeFor('aurora', false).id).toBe('night');
    expect(themeFor('aurora', true).id).toBe('aurora');
    expect(themeFor('nope', true).id).toBe('night');
  });

  it('lifts the custom habit limit', () => {
    expect(customRuleLimit(false)).toBe(3);
    expect(customRuleLimit(true)).toBe(12);
  });

  it('recognises only completed Pass purchases', () => {
    expect(ownsPass([{ productId: 'starglow_pass', purchaseState: 'purchased' }], PASS_PRODUCT_ID)).toBe(true);
    expect(ownsPass([{ productId: 'starglow_pass', purchaseState: 'pending' }], PASS_PRODUCT_ID)).toBe(false);
    expect(ownsPass([{ productId: 'other', purchaseState: 'purchased' }], PASS_PRODUCT_ID)).toBe(false);
  });

  it('keeps a dismissed offer card hidden for the rest of that day, even after a restart', () => {
    const card = {
      passOwned: false,
      stars: 3,
      eligible: false,
      lastOfferDay: '2027-01-03',
      dismissedDay: null,
      today: '2027-01-03',
    };
    expect(shouldShowOfferCard(card)).toBe(true);
    expect(shouldShowOfferCard({ ...card, dismissedDay: '2027-01-03' })).toBe(false);
    expect(shouldShowOfferCard({ ...card, eligible: true, dismissedDay: '2027-01-03' })).toBe(false);
    expect(shouldShowOfferCard({ ...card, today: '2027-01-04', lastOfferDay: '2027-01-03' })).toBe(false);
    expect(shouldShowOfferCard({ ...card, passOwned: true })).toBe(false);
  });

  it('counts iOS restored transactions as owning the Pass', () => {
    expect(ownsPass([{ productId: 'starglow_pass', purchaseState: 'restored' }], PASS_PRODUCT_ID)).toBe(true);
    expect(ownsPass([{ productId: 'starglow_pass', purchaseState: 'pending' }], PASS_PRODUCT_ID)).toBe(false);
  });
});
