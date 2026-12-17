import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { findPersonIdsByInstagramHandle } from 'src/logic-functions/utils/find-person-ids-by-instagram-handle.util';
import { getInstagramPersonId } from 'src/logic-functions/utils/get-instagram-person-id.util';

const insertInstagramPerson = async ({
  id,
  firstName,
  lastName,
  handle,
}: {
  id?: string;
  firstName: string;
  lastName: string;
  handle: string;
}): Promise<string> => {
  const { createPerson } = await new CoreApiClient({
    runAs: 'application',
  }).mutation({
    createPerson: {
      __args: {
        data: {
          ...(isDefined(id) ? { id } : {}),
          name: { firstName, lastName },
          instagramProfile: { primaryLinkUrl: handle },
        },
      },
      id: true,
    },
  });

  if (!isDefined(createPerson)) {
    throw new Error(`Could not create the person for ${handle}`);
  }

  return createPerson.id;
};

const isPersonIdTakenError = (error: unknown): boolean =>
  error instanceof Error && error.message.includes('person_pkey');

export const createInstagramPerson = async ({
  firstName,
  lastName,
  handle,
}: {
  firstName: string;
  lastName: string;
  handle: string;
}): Promise<string> => {
  const id = await getInstagramPersonId(handle);

  try {
    const createdPersonId = await insertInstagramPerson({
      id,
      firstName,
      lastName,
      handle,
    });

    console.log(`[instagram] created person ${createdPersonId} for ${handle}`);

    return createdPersonId;
  } catch (error) {
    const [existingPersonId] = await findPersonIdsByInstagramHandle(handle);

    if (isDefined(existingPersonId)) {
      console.log(
        `[instagram] reused person ${existingPersonId} for ${handle} after create failed: ${error instanceof Error ? error.message : String(error)}`,
      );

      return existingPersonId;
    }

    if (!isPersonIdTakenError(error)) {
      throw error;
    }

    const createdPersonId = await insertInstagramPerson({
      firstName,
      lastName,
      handle,
    });

    console.log(
      `[instagram] created person ${createdPersonId} for ${handle} with a new id, ${id} is taken: ${error instanceof Error ? error.message : String(error)}`,
    );

    return createdPersonId;
  }
};
