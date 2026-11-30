import { describe, expect, it } from 'vitest';

import {
  COMPANY_METADATA,
  OBJECT_METADATA_ITEMS,
  PERSON_METADATA,
} from '../../../testing/objectMetadataFixtures';
import { mapRecordDetails } from '../mapRecordDetails';

describe('mapRecordDetails', () => {
  it('turns a person into a header, contact actions, fields and links', () => {
    const details = mapRecordDetails({
      objectMetadata: PERSON_METADATA,
      objectMetadataItems: OBJECT_METADATA_ITEMS,
      record: {
        id: 'person-1',
        name: { firstName: 'Charles', lastName: 'Bochet' },
        emails: { primaryEmail: 'charles@twenty.com', additionalEmails: [] },
        phones: {
          primaryPhoneNumber: '611223344',
          primaryPhoneCallingCode: '+33',
        },
        jobTitle: 'CTO',
        tier: 'TIER_1',
        company: { id: 'company-1', name: 'Twenty' },
        guardian: null,
      },
    });

    expect(details.summary).toMatchObject({
      label: 'Charles Bochet',
      objectLabel: 'Person',
    });
    expect(details.emails).toEqual(['charles@twenty.com']);
    expect(details.phones).toEqual(['+33 611223344']);
    expect(details.fields.map(({ label, value }) => [label, value])).toEqual([
      ['Emails', 'charles@twenty.com'],
      ['Phones', '+33 611223344'],
      ['Job Title', 'CTO'],
      ['Tier', 'Tier 1'],
      ['Company', 'Twenty'],
    ]);
    expect(details.fields.at(-1)?.linkedRecord).toMatchObject({
      objectName: 'company',
      id: 'company-1',
    });
  });

  it('lists a company people with its logo, but not its timeline', () => {
    const details = mapRecordDetails({
      objectMetadata: COMPANY_METADATA,
      objectMetadataItems: OBJECT_METADATA_ITEMS,
      record: {
        id: 'company-1',
        createdAt: '2026-11-27T10:00:00.000Z',
        name: 'Twenty',
        domainName: { primaryLinkUrl: 'https://twenty.com' },
        people: {
          edges: [
            {
              node: {
                id: 'person-1',
                name: { firstName: 'Charles', lastName: 'Bochet' },
              },
            },
          ],
        },
        timelineActivities: {
          edges: [{ node: { id: 'b59173e3-03c3-4d97-a29a-540a95a35327' } }],
        },
      },
    });

    expect(details.createdAt).toBe('2026-11-27T10:00:00.000Z');
    expect(details.summary.imageUrl).toBe(
      'https://twenty-icons.com/twenty.com',
    );
    expect(details.relations).toEqual([
      {
        name: 'people',
        label: 'People',
        icon: null,
        records: [
          expect.objectContaining({ id: 'person-1', label: 'Charles Bochet' }),
        ],
      },
    ]);
  });
});

describe('formatAddedDate', () => {
  it('reads like Twenty identifier bar', async () => {
    const { formatAddedDate } = await import('../../formatAddedDate');

    expect(
      formatAddedDate(
        '2026-11-27T10:00:00.000Z',
        new Date('2026-11-29T12:00:00.000Z').getTime(),
      ),
    ).toBe('Added 2 days ago');
  });
});
