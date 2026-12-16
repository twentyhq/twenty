import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { findPersonIdsByTelegramHandle } from 'src/logic-functions/utils/find-person-ids-by-telegram-handle.util';
import { getTelegramPersonId } from 'src/logic-functions/utils/get-telegram-person-id.util';

const insertTelegramPerson = async ({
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
          telegramHandle: handle,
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

export const createTelegramPerson = async ({
  firstName,
  lastName,
  handle,
}: {
  firstName: string;
  lastName: string;
  handle: string;
}): Promise<string> => {
  const id = await getTelegramPersonId(handle);

  try {
    const createdPersonId = await insertTelegramPerson({
      id,
      firstName,
      lastName,
      handle,
    });

    console.log(`[telegram] created person ${createdPersonId} for ${handle}`);

    return createdPersonId;
  } catch (error) {
    const [existingPersonId] = await findPersonIdsByTelegramHandle(handle);

    if (isDefined(existingPersonId)) {
      console.log(
        `[telegram] reused person ${existingPersonId} for ${handle} after create failed: ${error instanceof Error ? error.message : String(error)}`,
      );

      return existingPersonId;
    }

    if (!isPersonIdTakenError(error)) {
      throw error;
    }

    const createdPersonId = await insertTelegramPerson({
      firstName,
      lastName,
      handle,
    });

    console.log(
      `[telegram] created person ${createdPersonId} for ${handle} with a new id, ${id} is taken: ${error instanceof Error ? error.message : String(error)}`,
    );

    return createdPersonId;
  }
};
