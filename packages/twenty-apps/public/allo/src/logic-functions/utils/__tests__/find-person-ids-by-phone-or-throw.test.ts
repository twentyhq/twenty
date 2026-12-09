import { isDefined } from 'twenty-sdk/utils';
import { describe, expect, it, vi } from 'vitest';

import { findPersonIdsByPhoneOrThrow } from 'src/logic-functions/utils/find-person-ids-by-phone-or-throw.util';

const buildPeoplePage = ({
  people,
  endCursor,
}: {
  people: object[];
  endCursor?: string;
}) => ({
  people: {
    edges: people.map((node) => ({ node })),
    pageInfo: { hasNextPage: isDefined(endCursor), endCursor },
  },
});

const buildCoreApiClient = (people: object[]) => ({
  query: vi.fn().mockResolvedValue(buildPeoplePage({ people })),
});

const JANE = {
  id: 'jane',
  phones: {
    primaryPhoneCallingCode: '+33',
    primaryPhoneNumber: '612345678',
    additionalPhones: [],
  },
};

describe('findPersonIdsByPhoneOrThrow', () => {
  it('should match a person whose calling code and number add up to the phone number', async () => {
    const coreApiClient = buildCoreApiClient([
      JANE,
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
      findPersonIdsByPhoneOrThrow({
        coreApiClient,
        phoneNumber: '+33 6 12 34 56 78',
      }),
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
      findPersonIdsByPhoneOrThrow({
        coreApiClient,
        phoneNumber: '+33612345678',
      }),
    ).resolves.toEqual(['john']);
  });

  it('should follow the cursor to matches past the first page', async () => {
    const coreApiClient = {
      query: vi
        .fn()
        .mockResolvedValueOnce(
          buildPeoplePage({ people: [], endCursor: 'cursor-1' }),
        )
        .mockResolvedValueOnce(buildPeoplePage({ people: [JANE] })),
    };

    await expect(
      findPersonIdsByPhoneOrThrow({
        coreApiClient,
        phoneNumber: '+33612345678',
      }),
    ).resolves.toEqual(['jane']);
    expect(coreApiClient.query).toHaveBeenCalledTimes(2);
    expect(coreApiClient.query).toHaveBeenLastCalledWith({
      people: expect.objectContaining({
        __args: expect.objectContaining({ after: 'cursor-1' }),
      }),
    });
  });

  it('should not query people for an empty number', async () => {
    const coreApiClient = buildCoreApiClient([]);

    await expect(
      findPersonIdsByPhoneOrThrow({ coreApiClient, phoneNumber: 'anonymous' }),
    ).resolves.toEqual([]);
    expect(coreApiClient.query).not.toHaveBeenCalled();
  });
});
