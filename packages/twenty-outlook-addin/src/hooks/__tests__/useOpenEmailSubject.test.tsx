import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type ComposeDraft } from '../../types/ComposeDraft';
import { useOpenEmailSubject } from '../useOpenEmailSubject';

const store = vi.hoisted(() => ({ draft: null as ComposeDraft | null }));

vi.mock('../../utils/email/composeDraftStore', () => ({
  getComposeDraftSnapshot: () => store.draft,
  subscribeToComposeDraft: () => () => {},
}));
vi.mock('../../utils/email/subscribeToItemChanged', () => ({
  subscribeToItemChanged: () => () => {},
}));

const openItem = (subject: unknown) =>
  vi.stubGlobal('Office', {
    context: { mailbox: { item: { itemType: 'message', subject } } },
    MailboxEnums: { ItemType: { Message: 'message' } },
  });

const draftSubject = { getAsync: () => {} };

describe('useOpenEmailSubject', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    store.draft = null;
  });

  it('is the subject of the email being read, or a placeholder when it has none', () => {
    openItem('Renewal');
    expect(renderHook(() => useOpenEmailSubject()).result.current).toBe(
      'Renewal',
    );

    openItem('  ');
    expect(renderHook(() => useOpenEmailSubject()).result.current).toBe(
      '(No subject)',
    );
  });

  it('is the trimmed subject of a draft, or a placeholder when it is empty', () => {
    openItem(draftSubject);
    store.draft = { subject: '  Catch-up  ', to: [], cc: [] };
    expect(renderHook(() => useOpenEmailSubject()).result.current).toBe(
      'Catch-up',
    );

    store.draft = { subject: '', to: [], cc: [] };
    expect(renderHook(() => useOpenEmailSubject()).result.current).toBe(
      'Your draft',
    );
  });

  it('is nothing when no email is open', () => {
    vi.stubGlobal('Office', {
      context: { mailbox: { item: null } },
      MailboxEnums: { ItemType: { Message: 'message' } },
    });

    expect(renderHook(() => useOpenEmailSubject()).result.current).toBeNull();
  });
});
