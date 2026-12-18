import { CoreApiClient } from 'twenty-client-sdk/core';

export const setPersonTelegramHandle = async ({
  personId,
  handle,
}: {
  personId: string;
  handle: string;
}): Promise<void> => {
  await new CoreApiClient({ runAs: 'application' }).mutation({
    updatePerson: {
      __args: { id: personId, data: { telegramHandle: handle } },
      id: true,
    },
  });
};
