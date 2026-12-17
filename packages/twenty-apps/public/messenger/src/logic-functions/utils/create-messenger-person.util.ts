import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { findPersonIdsByMessengerHandle } from 'src/logic-functions/utils/find-person-ids-by-messenger-handle.util';
import { getMessengerPersonId } from 'src/logic-functions/utils/get-messenger-person-id.util';

const insertMessengerPerson = async ({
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
          messengerProfile: { primaryLinkUrl: handle },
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

export const createMessengerPerson = async ({
  firstName,
  lastName,
  handle,
}: {
  firstName: string;
  lastName: string;
  handle: string;
}): Promise<string> => {
  const id = await getMessengerPersonId(handle);

  try {
    const createdPersonId = await insertMessengerPerson({
      id,
      firstName,
      lastName,
      handle,
    });

    console.log(`[messenger] created person ${createdPersonId} for ${handle}`);

    return createdPersonId;
  } catch (error) {
    const [existingPersonId] = await findPersonIdsByMessengerHandle(handle);

    if (isDefined(existingPersonId)) {
      console.log(
        `[messenger] reused person ${existingPersonId} for ${handle} after create failed: ${error instanceof Error ? error.message : String(error)}`,
      );

      return existingPersonId;
    }

    if (!isPersonIdTakenError(error)) {
      throw error;
    }

    const createdPersonId = await insertMessengerPerson({
      firstName,
      lastName,
      handle,
    });

    console.log(
      `[messenger] created person ${createdPersonId} for ${handle} with a new id, ${id} is taken: ${error instanceof Error ? error.message : String(error)}`,
    );

    return createdPersonId;
  }
};
