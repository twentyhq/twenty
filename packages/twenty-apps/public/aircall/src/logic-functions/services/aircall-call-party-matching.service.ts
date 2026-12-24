import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { buildFullName } from 'src/logic-functions/utils/build-full-name.util';
import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';
import { hasPhoneDigits } from 'src/logic-functions/utils/has-phone-digits.util';

const CALLING_CODE_MAX_DIGITS = 3;
const PEOPLE_PER_PAGE = 200;

const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, '\\$&');

export class AircallCallPartyMatchingService {
  private readonly coreApiClient = new CoreApiClient();

  async findPersonByPhoneOrThrow(
    phoneNumber: string | null,
  ): Promise<MatchedPerson | null> {
    const digits = getPhoneDigits(phoneNumber);

    if (!isNonEmptyString(digits)) {
      return null;
    }

    // Twenty stores the calling code apart from the number, and its length is unknown here
    const storedNumberCandidates = Array.from(
      { length: CALLING_CODE_MAX_DIGITS + 1 },
      (_, callingCodeLength) => digits.slice(callingCodeLength),
    ).filter(isNonEmptyString);

    const { people } = await this.coreApiClient.query({
      people: {
        __args: {
          filter: {
            or: [
              {
                phones: { primaryPhoneNumber: { in: storedNumberCandidates } },
              },
              ...storedNumberCandidates.map((storedNumber) => ({
                phones: { additionalPhones: { like: `%"${storedNumber}"%` } },
              })),
            ],
          },
          first: PEOPLE_PER_PAGE,
        },
        edges: {
          node: {
            id: true,
            name: { firstName: true, lastName: true },
            phones: {
              primaryPhoneNumber: true,
              primaryPhoneCallingCode: true,
              additionalPhones: { number: true, callingCode: true },
            },
          },
        },
      },
    });

    if (!isDefined(people)) {
      throw new AircallCallSyncError({
        message: 'People query returned no connection',
      });
    }

    const person = people.edges
      .map(({ node }) => node)
      .find(({ phones }) => hasPhoneDigits({ phones, digits }));

    if (!isDefined(person)) {
      return null;
    }

    return {
      id: person.id,
      name: buildFullName([person.name?.firstName, person.name?.lastName]),
    };
  }

  async findWorkspaceMemberIdByEmailOrThrow(
    email: string | null,
  ): Promise<string | null> {
    if (!isNonEmptyString(email)) {
      return null;
    }

    const { workspaceMembers } = await this.coreApiClient.query({
      workspaceMembers: {
        __args: {
          filter: { userEmail: { ilike: escapeLikePattern(email.trim()) } },
          first: 1,
        },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(workspaceMembers)) {
      throw new AircallCallSyncError({
        message: 'Workspace members query returned no connection',
      });
    }

    return workspaceMembers.edges[0]?.node.id ?? null;
  }
}
