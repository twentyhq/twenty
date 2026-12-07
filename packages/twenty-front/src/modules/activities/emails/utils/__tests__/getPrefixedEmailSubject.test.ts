import { getPrefixedEmailSubject } from '@/activities/emails/utils/getPrefixedEmailSubject';

describe('getPrefixedEmailSubject', () => {
  it('adds the prefix', () => {
    expect(
      getPrefixedEmailSubject({ subject: 'Billing', prefix: 'Fwd: ' }),
    ).toBe('Fwd: Billing');
  });

  it('does not repeat an existing prefix', () => {
    expect(
      getPrefixedEmailSubject({ subject: 'Re: Billing', prefix: 'Re: ' }),
    ).toBe('Re: Billing');
  });
});
