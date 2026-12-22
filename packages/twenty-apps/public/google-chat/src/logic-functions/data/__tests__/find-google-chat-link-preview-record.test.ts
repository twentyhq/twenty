import { describe, expect, it } from 'vitest';

import { createCoreClientFake } from 'src/__tests__/utils/create-core-client-fake';
import { findGoogleChatLinkPreviewRecord } from 'src/logic-functions/data/find-google-chat-link-preview-record';

const COMPANY = { id: '6f1c2a34-5b6d-4e7f-8a9b-0c1d2e3f4a5b', name: 'Acme' };

describe('finding the record of a link to preview', () => {
  const { client } = createCoreClientFake({
    records: { companies: [COMPANY] },
  });

  const find = ({
    objectNameSingular,
    recordId = COMPANY.id,
  }: {
    objectNameSingular: 'company' | 'person';
    recordId?: string;
  }) =>
    findGoogleChatLinkPreviewRecord({
      client,
      recordLink: { objectNameSingular, recordId, url: '' },
    });

  it('reads the record among the records of its object', async () => {
    expect(await find({ objectNameSingular: 'company' })).toEqual(COMPANY);
    expect(await find({ objectNameSingular: 'person' })).toBeUndefined();
  });

  it('finds nothing for an id no record has', async () => {
    expect(
      await find({
        objectNameSingular: 'company',
        recordId: '00000000-0000-4000-8000-000000000000',
      }),
    ).toBeUndefined();
  });
});
