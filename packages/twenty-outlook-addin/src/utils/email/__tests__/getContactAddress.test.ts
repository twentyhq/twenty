import { afterEach, describe, expect, it } from 'vitest';

import { getCompanyDomain } from '../../records/getCompanyDomain';
import { getContactAddress } from '../getContactAddress';

const openEmail = (item: Record<string, unknown>) => {
  Object.assign(globalThis, {
    Office: {
      context: {
        mailbox: {
          item: { itemType: 'message', to: [], ...item },
          userProfile: { emailAddress: 'marie@twenty.com' },
        },
      },
      MailboxEnums: { ItemType: { Message: 'message' } },
    },
  });
};

const grace = {
  displayName: 'Grace Hopper',
  emailAddress: 'grace@navy.example',
};

describe('getContactAddress', () => {
  afterEach(() => {
    Object.assign(globalThis, { Office: { context: {} } });
  });

  it('is the sender of a received email', () => {
    openEmail({ from: grace });

    expect(getContactAddress()).toEqual(grace);
  });

  it('is the first recipient of an email the person sent', () => {
    openEmail({
      from: { displayName: 'Marie', emailAddress: 'Marie@twenty.com' },
      to: [grace],
    });

    expect(getContactAddress()).toEqual(grace);
  });
});

describe('getCompanyDomain', () => {
  it('skips free email providers', () => {
    expect(getCompanyDomain('grace@navy.example')).toBe('navy.example');
    expect(getCompanyDomain('someone@gmail.com')).toBeNull();
  });
});
