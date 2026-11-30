import { afterEach, describe, expect, it } from 'vitest';

import { getCompanyDomain } from '../../records/getCompanyDomain';
import { getContactAddress } from '../getContactAddress';

const openEmail = (item: Record<string, unknown>) => {
  globalThis.Office = {
    context: {
      mailbox: {
        item: { itemType: 'message', to: [], ...item },
        userProfile: { emailAddress: 'marie@twenty.com' },
      },
    },
    MailboxEnums: { ItemType: { Message: 'message' } },
  } as unknown as typeof Office;
};

const corentin = {
  displayName: 'Corentin Le Garo',
  emailAddress: 'clegaro@invus.com',
};

describe('getContactAddress', () => {
  afterEach(() => {
    globalThis.Office = { context: {} } as unknown as typeof Office;
  });

  it('is the sender of a received email', () => {
    openEmail({ from: corentin });

    expect(getContactAddress()).toEqual(corentin);
  });

  it('is the first recipient of an email the person sent', () => {
    openEmail({
      from: { displayName: 'Marie', emailAddress: 'Marie@twenty.com' },
      to: [corentin],
    });

    expect(getContactAddress()).toEqual(corentin);
  });
});

describe('getCompanyDomain', () => {
  it('skips free email providers', () => {
    expect(getCompanyDomain('clegaro@invus.com')).toBe('invus.com');
    expect(getCompanyDomain('someone@gmail.com')).toBeNull();
  });
});
