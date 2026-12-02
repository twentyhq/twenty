import { afterEach, describe, expect, it, vi } from 'vitest';

import { type ComposeDraft } from '../../../types/ComposeDraft';

import { getContactAddress } from '../getContactAddress';

const store = vi.hoisted(() => ({
  draft: null as ComposeDraft | null,
}));

vi.mock('../composeDraftStore', () => ({
  getComposeDraftSnapshot: () => store.draft,
}));

const openDraft = (draft: ComposeDraft | null) => {
  store.draft = draft;
  Object.assign(globalThis, {
    Office: {
      context: {
        mailbox: {
          item: { itemType: 'message', subject: { getAsync: () => {} } },
          userProfile: { emailAddress: 'marie@twenty.com' },
        },
      },
      MailboxEnums: { ItemType: { Message: 'message' } },
    },
  });
};

type OpenEmailFixture = {
  from?: { displayName: string; emailAddress: string };
  to?: { displayName: string; emailAddress: string }[];
};

const openEmail = (item: OpenEmailFixture) => {
  Object.assign(globalThis, {
    Office: {
      context: {
        mailbox: {
          item: { itemType: 'message', subject: 'Intro', to: [], ...item },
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

  it('is the first other recipient of a draft, in To and then in Cc', () => {
    openDraft({
      subject: '',
      to: [{ displayName: 'Marie', emailAddress: 'MARIE@twenty.com' }],
      cc: [grace],
    });

    expect(getContactAddress()).toEqual(grace);
  });

  it('is nobody until the draft has been read', () => {
    openDraft(null);

    expect(getContactAddress()).toBeNull();
  });
});
