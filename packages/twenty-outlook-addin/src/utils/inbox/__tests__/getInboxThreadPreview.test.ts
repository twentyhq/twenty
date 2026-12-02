import { describe, expect, it } from 'vitest';

import { buildOutlookContextBlock } from '../../email/buildOutlookContextBlock';
import { getInboxThreadPreview } from '../getInboxThreadPreview';

describe('getInboxThreadPreview', () => {
  it('reads record mentions by name on one line', () => {
    expect(
      getInboxThreadPreview(
        'Created [[record:company:d4759253-de06-415b-bca6-ede94a586804:Acme]]\nfor you.',
      ),
    ).toBe('Created Acme for you.');
  });

  it('hides the Outlook context of a message sent from the add-in', () => {
    const block = buildOutlookContextBlock({
      id: 'email-1',
      subject: 'Intro',
      from: null,
      to: [],
      cc: [],
      createdAt: null,
      bodyExcerpt: 'Hello',
      isBodyTruncated: false,
      isDraft: false,
    });

    expect(getInboxThreadPreview(`${block}\n\nSummarize this email.`)).toBe(
      'Summarize this email.',
    );
  });

  it('drops markdown and a mention cut off by the preview length', () => {
    expect(
      getInboxThreadPreview(
        '**Done**: see [[record:company:d4759253-de06-415b-bca6',
      ),
    ).toBe('Done: see');
  });

  it('keeps markdown characters in record names', () => {
    expect(
      getInboxThreadPreview(
        'Created [[record:company:d4759253-de06-415b-bca6-ede94a586804:A*B Corp*]]',
      ),
    ).toBe('Created A*B Corp*');
  });

  it('returns nothing for an empty message', () => {
    expect(getInboxThreadPreview(null)).toBeNull();
    expect(getInboxThreadPreview('   ')).toBeNull();
  });
});
