import { describe, expect, it, vi } from 'vitest';

import { findPersonIdsByPhone } from 'src/logic-functions/utils/find-person-ids-by-phone.util';

const buildCoreApiClient = (people: object[]) => ({
  query: vi.fn().mockResolvedValue({
    people: { edges: people.map((node) => ({ node })) },
  }),
});

describe('findPersonIdsByPhone', () => {
  it('should match a person whose calling code and number add up to the phone number', async () => {
    const coreApiClient = buildCoreApiClient([
      {
        id: 'jane',
        phones: {
          primaryPhoneCallingCode: '+33',
          primaryPhoneNumber: '612345678',
          additionalPhones: [],
        },
      },
      {
        id: 'same-digits-other-country',
        phones: {
          primaryPhoneCallingCode: '+1',
          primaryPhoneNumber: '612345678',
          additionalPhones: [],
        },
      },
    ]);

    await expect(
      findPersonIdsByPhone({ coreApiClient, phoneNumber: '+33 6 12 34 56 78' }),
    ).resolves.toEqual(['jane']);
  });

  it('should match on an additional phone', async () => {
    const coreApiClient = buildCoreApiClient([
      {
        id: 'john',
        phones: {
          primaryPhoneCallingCode: '+44',
          primaryPhoneNumber: '7700900000',
          additionalPhones: [{ callingCode: '+33', number: '612345678' }],
        },
      },
    ]);

    await expect(
      findPersonIdsByPhone({ coreApiClient, phoneNumber: '+33612345678' }),
    ).resolves.toEqual(['john']);
  });

  it('should not query people for an empty number', async () => {
    const coreApiClient = buildCoreApiClient([]);

    await expect(
      findPersonIdsByPhone({ coreApiClient, phoneNumber: 'anonymous' }),
    ).resolves.toEqual([]);
    expect(coreApiClient.query).not.toHaveBeenCalled();
  });
});
